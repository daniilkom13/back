import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, Like } from 'typeorm';
import { Listing } from '../../entities/listing.entity';
import { User } from '../../entities/user.entity';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { FilterListingDto } from './dto/filter-listing.dto';
import {
  ListingStatus,
  DeliveryType,
} from '../../common/enums/listing-status.enum';
import { Role } from '../../common/enums/role.enum';

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
  ) {}

  async findAll(filters: FilterListingDto) {
    const {
      page = 1,
      limit = 20,
      search,
      categoryId,
      sellerId,
      status = ListingStatus.ACTIVE,
      minPrice,
      maxPrice,
      games,
      regions,
      sortBy = 'created_desc',
      onlyVerified = false,
      onlyFeatured = false,
    } = filters;

    const query = this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.seller', 'seller')
      .leftJoinAndSelect('listing.category', 'category');

    // Базовые фильтры
    query.where('listing.status = :status', { status });

    if (search) {
      query.andWhere(
        '(listing.title ILIKE :search OR listing.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (categoryId) {
      query.andWhere('listing.categoryId = :categoryId', { categoryId });
    }

    if (sellerId) {
      query.andWhere('listing.sellerId = :sellerId', { sellerId });
    }

    if (minPrice !== undefined) {
      query.andWhere('listing.price >= :minPrice', { minPrice });
    }

    if (maxPrice !== undefined) {
      query.andWhere('listing.price <= :maxPrice', { maxPrice });
    }

    if (onlyVerified) {
      query.andWhere("listing.features->>'isVerified' = 'true'");
    }

    if (onlyFeatured) {
      query.andWhere('listing.isFeatured = :featured', { featured: true });
    }

    // Фильтры по деталям
    if (games && games.length > 0) {
      query.andWhere("listing.details->>'game' IN (:...games)", { games });
    }

    if (regions && regions.length > 0) {
      query.andWhere("listing.details->>'region' IN (:...regions)", {
        regions,
      });
    }

    // Сортировка
    switch (sortBy) {
      case 'price_asc':
        query.orderBy('listing.price', 'ASC');
        break;
      case 'price_desc':
        query.orderBy('listing.price', 'DESC');
        break;
      case 'popular':
        query
          .orderBy('listing.views', 'DESC')
          .addOrderBy('listing.favorites', 'DESC');
        break;
      default: // created_desc
        query.orderBy('listing.createdAt', 'DESC');
    }

    const [listings, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      listings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters,
    };
  }

  async findById(
    id: string,
    incrementViews: boolean = false,
  ): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({
      where: { id },
      relations: ['seller', 'category'],
    });

    if (!listing) {
      throw new NotFoundException('Объявление не найдено');
    }

    if (incrementViews) {
      listing.views += 1;
      await this.listingsRepository.save(listing);
    }

    return listing;
  }

  async create(
    createListingDto: CreateListingDto,
    seller: User,
  ): Promise<Listing> {
    const listing = this.listingsRepository.create({
      ...createListingDto,
      seller,
      status: ListingStatus.DRAFT,
      features: {
        isVerified: false,
        hasWarranty: false,
        warrantyDays: 0,
        instantDelivery: false,
        ...createListingDto.features,
      },
      media: {
        images: [],
        videos: [],
        ...createListingDto.media,
      },
    });

    // Если immediate delivery, сохраняем зашифрованные данные
    if (
      createListingDto.deliveryType === 'immediate' &&
      createListingDto.accountData
    ) {
      // Валидируем данные аккаунта
      const accountData = JSON.parse(createListingDto.accountData);

      if (!accountData.login || !accountData.encryptedPassword) {
        throw new BadRequestException('Некорректные данные аккаунта');
      }

      // Сохраняем метаданные шифрования
      listing.metadata = {
        ...listing.metadata,
        deliveryType: 'immediate',
        encryption: accountData.encryptionMetadata,
        securitySettings: accountData.securitySettings,
        hasAccountData: true,
      };
    }

    const savedListing = await this.listingsRepository.save(listing);

    // Логируем создание
    this.logger.log(
      `Создано объявление #${savedListing.id} с типом доставки: ${createListingDto.deliveryType}`,
    );

    return savedListing;
  }

  // Новый метод: создание заказа с immediate delivery
  async purchaseWithImmediateDelivery(orderId: string, buyer: User) {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: ['listing'],
    });

    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    // Проверяем, что у объявления есть предзаполненные данные
    if (!order.listing.metadata?.hasAccountData) {
      throw new BadRequestException(
        'У этого объявления нет предзаполненных данных',
      );
    }

    // Проверяем оплату
    if (order.status !== OrderStatus.PAID) {
      throw new BadRequestException('Заказ еще не оплачен');
    }

    // Автоматически передаем данные
    const accountData = await this.getListingAccountData(order.listingId);

    if (!accountData) {
      throw new NotFoundException('Данные аккаунта не найдены');
    }

    // Создаем запись AccountData
    const deliveredData = await this.accountDataRepository.save({
      orderId: order.id,
      ...accountData,
      isDelivered: true,
      deliveredAt: new Date(),
      autoCompleteDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 часа
    });

    // Обновляем статус заказа
    order.status = OrderStatus.DELIVERING;
    order.deliveringAt = new Date();
    await this.ordersRepository.save(order);

    // Отправляем уведомление покупателю
    await this.notificationService.sendNotification(buyer.id, {
      type: 'IMMEDIATE_DELIVERY_COMPLETE',
      title: 'Данные аккаунта готовы',
      message: `Данные для заказа #${order.id.slice(0, 8)} автоматически переданы`,
      orderId: order.id,
    });

    return {
      order,
      accountData: deliveredData,
      message: 'Данные аккаунта автоматически переданы покупателю',
    };
  }

  // Метод для получения данных аккаунта из объявления
  private async getListingAccountData(listingId: string): Promise<any> {
    // Здесь должна быть логика получения и расшифровки данных
    // из защищенного хранилища
    return null;
  }

  async update(
    id: string,
    updateListingDto: UpdateListingDto,
    user: User,
  ): Promise<Listing> {
    const listing = await this.findById(id);

    // Проверка прав доступа
    if (
      listing.sellerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException(
        'Недостаточно прав для редактирования объявления',
      );
    }

    // Если статус меняется на ACTIVE, проверяем наличие обязательных полей
    if (updateListingDto.status === ListingStatus.ACTIVE) {
      if (!listing.media?.images || listing.media.images.length === 0) {
        throw new BadRequestException(
          'Для активации объявления необходимо загрузить хотя бы одно изображение',
        );
      }
    }

    Object.assign(listing, updateListingDto);
    await this.listingsRepository.save(listing);

    this.logger.log(`Объявление ${listing.id} обновлено`);
    return listing;
  }

  async delete(id: string, user: User): Promise<void> {
    const listing = await this.findById(id);

    // Проверка прав доступа
    if (
      listing.sellerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException('Недостаточно прав для удаления объявления');
    }

    // Вместо удаления меняем статус
    listing.status = ListingStatus.DELETED;
    await this.listingsRepository.save(listing);

    this.logger.log(`Объявление ${listing.id} удалено`);
  }

  async toggleFeatured(id: string, user: User): Promise<Listing> {
    if (user.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Недостаточно прав для изменения статуса featured',
      );
    }

    const listing = await this.findById(id);
    listing.isFeatured = !listing.isFeatured;
    await this.listingsRepository.save(listing);

    this.logger.log(`Объявление ${listing.id} featured: ${listing.isFeatured}`);
    return listing;
  }

  async incrementSoldCount(id: string, quantity: number = 1): Promise<void> {
    await this.listingsRepository.increment({ id }, 'soldCount', quantity);
  }

  async decrementStock(id: string, quantity: number = 1): Promise<void> {
    await this.listingsRepository.decrement({ id }, 'stock', quantity);
  }

  async toggleFavorite(
    listingId: string,
    userId: string,
  ): Promise<{ added: boolean; favorites: number }> {
    const listing = await this.findById(listingId);

    // В реальном приложении здесь была бы логика добавления в избранное пользователя
    // Для простоты просто увеличиваем/уменьшаем счетчик

    // Симуляция проверки, добавлено ли уже в избранное
    const isFavorite = Math.random() > 0.5; // Заглушка

    if (isFavorite) {
      listing.favorites = Math.max(0, listing.favorites - 1);
    } else {
      listing.favorites += 1;
    }

    await this.listingsRepository.save(listing);

    return {
      added: !isFavorite,
      favorites: listing.favorites,
    };
  }

  async getSellerListings(
    sellerId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const [listings, total] = await this.listingsRepository.findAndCount({
      where: { sellerId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['category'],
    });

    return {
      listings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSimilarListings(listingId: string, limit: number = 4) {
    const listing = await this.findById(listingId);

    return this.listingsRepository
      .createQueryBuilder('listing')
      .where('listing.categoryId = :categoryId', {
        categoryId: listing.categoryId,
      })
      .andWhere('listing.id != :listingId', { listingId })
      .andWhere('listing.status = :status', { status: ListingStatus.ACTIVE })
      .orderBy('RANDOM()')
      .limit(limit)
      .getMany();
  }

  async getStats() {
    const total = await this.listingsRepository.count({
      where: { status: ListingStatus.ACTIVE },
    });

    const totalSold = await this.listingsRepository
      .createQueryBuilder('listing')
      .select('SUM(listing.soldCount)', 'totalSold')
      .where('listing.status = :status', { status: ListingStatus.ACTIVE })
      .getRawOne();

    const totalValue = await this.listingsRepository
      .createQueryBuilder('listing')
      .select('SUM(listing.price * listing.soldCount)', 'totalValue')
      .where('listing.status = :status', { status: ListingStatus.ACTIVE })
      .getRawOne();

    return {
      total,
      totalSold: parseInt(totalSold.totalSold) || 0,
      totalValue: parseFloat(totalValue.totalValue) || 0,
    };
  }

  async searchAutocomplete(query: string, limit: number = 5) {
    return this.listingsRepository
      .createQueryBuilder('listing')
      .select(['listing.id', 'listing.title', 'listing.price'])
      .where('listing.title ILIKE :query', { query: `%${query}%` })
      .andWhere('listing.status = :status', { status: ListingStatus.ACTIVE })
      .orderBy('listing.views', 'DESC')
      .limit(limit)
      .getMany();
  }
}
