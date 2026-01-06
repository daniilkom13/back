import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from '../../entities/order.entity';
import { Listing } from '../../entities/listing.entity';
import { User } from '../../entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Role } from '../../common/enums/role.enum';
import { ListingStatus } from '../../common/enums/listing-status.enum';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
  ) {}

  async create(createOrderDto: CreateOrderDto, buyer: User): Promise<Order> {
    const { listingId, quantity, notes } = createOrderDto;

    // Находим объявление
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['seller'],
    });

    if (!listing) {
      throw new NotFoundException('Объявление не найдено');
    }

    // Проверяем доступность объявления
    if (listing.status !== ListingStatus.ACTIVE) {
      throw new BadRequestException('Объявление не доступно для покупки');
    }

    // Проверяем наличие на складе
    if (listing.stock < quantity) {
      throw new BadRequestException('Недостаточно товара на складе');
    }

    // Проверяем что покупатель не является продавцом
    if (listing.sellerId === buyer.id) {
      throw new BadRequestException('Нельзя купить собственное объявление');
    }

    // Рассчитываем сумму
    const amount = listing.price * quantity;

    // Создаем заказ
    const order = this.ordersRepository.create({
      buyer,
      seller: listing.seller,
      listing,
      amount,
      quantity,
      notes,
      status: OrderStatus.PENDING,
    });

    // Резервируем товар (уменьшаем stock)
    listing.stock -= quantity;
    if (listing.stock === 0) {
      listing.status = ListingStatus.SOLD; // Используем enum
    }

    // Сохраняем изменения
    await this.listingsRepository.save(listing);
    const savedOrder = await this.ordersRepository.save(order);

    this.logger.log(
      `Создан заказ #${savedOrder.id} на сумму ${amount} от ${buyer.email}`,
    );
    return savedOrder;
  }

  async findAll(
    user: User,
    page: number = 1,
    limit: number = 20,
    status?: OrderStatus,
    type: 'buyer' | 'seller' | 'all' = 'all',
  ): Promise<{
    orders: Order[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.seller', 'seller')
      .leftJoinAndSelect('order.listing', 'listing')
      .leftJoinAndSelect('listing.category', 'category');

    // Фильтрация по типу заказа
    if (type === 'buyer') {
      query.where('order.buyerId = :userId', { userId: user.id });
    } else if (type === 'seller') {
      query.where('order.sellerId = :userId', { userId: user.id });
    } else if (type === 'all') {
      // Для админов показываем все
      if (user.role !== Role.ADMIN && user.role !== Role.MODERATOR) {
        query.where('order.buyerId = :userId OR order.sellerId = :userId', {
          userId: user.id,
        });
      }
    }

    // Фильтрация по статусу
    if (status) {
      query.andWhere('order.status = :status', { status });
    }

    query.orderBy('order.createdAt', 'DESC');

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, user: User): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['buyer', 'seller', 'listing', 'listing.category'],
    });

    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    // Проверка прав доступа
    if (
      order.buyerId !== user.id &&
      order.sellerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException('Доступ к заказу запрещен');
    }

    return order;
  }

  async update(
    id: string,
    updateOrderDto: UpdateOrderDto,
    user: User,
  ): Promise<Order> {
    const order = await this.findById(id, user);

    // Проверка прав доступа (только продавец или админ могут обновлять заказ)
    if (
      order.sellerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException('Недостаточно прав для обновления заказа');
    }

    // Логика изменения статуса
    if (updateOrderDto.status) {
      await this.changeOrderStatus(order, updateOrderDto.status, user);
    }

    if (updateOrderDto.accountData) {
      order.accountData = updateOrderDto.accountData;
      // Автоматически завершаем заказ при предоставлении данных аккаунта
      if (order.status === OrderStatus.PROCESSING) {
        order.status = OrderStatus.COMPLETED;
        order.completedAt = new Date();
      }
    }

    Object.assign(order, updateOrderDto);
    await this.ordersRepository.save(order);

    this.logger.log(`Заказ #${order.id} обновлен`);
    return order;
  }

  private async changeOrderStatus(
    order: Order,
    newStatus: OrderStatus,
    user: User,
  ): Promise<void> {
    const oldStatus = order.status;

    // Валидация переходов статусов
    switch (newStatus) {
      case OrderStatus.PROCESSING:
        if (order.status !== OrderStatus.PENDING) {
          throw new BadRequestException(
            'Нельзя перевести заказ в обработку из текущего статуса',
          );
        }
        break;

      case OrderStatus.COMPLETED:
        if (order.status !== OrderStatus.PROCESSING) {
          throw new BadRequestException(
            'Заказ можно завершить только из статуса обработки',
          );
        }
        order.completedAt = new Date();
        break;

      case OrderStatus.CANCELLED:
        if (
          ![OrderStatus.PENDING, OrderStatus.PROCESSING].includes(order.status)
        ) {
          throw new BadRequestException(
            'Нельзя отменить заказ в текущем статусе',
          );
        }
        order.cancelledAt = new Date();
        // Возвращаем товар на склад
        await this.restoreListingStock(order.listingId, order.quantity);
        break;

      case OrderStatus.REFUNDED:
        if (
          order.status !== OrderStatus.COMPLETED &&
          order.status !== OrderStatus.DISPUTED
        ) {
          throw new BadRequestException(
            'Нельзя вернуть средства для заказа в текущем статусе',
          );
        }
        order.refundedAt = new Date();
        // Возвращаем товар на склад
        await this.restoreListingStock(order.listingId, order.quantity);
        break;

      case OrderStatus.DISPUTED:
        if (
          order.status !== OrderStatus.PROCESSING &&
          order.status !== OrderStatus.COMPLETED
        ) {
          throw new BadRequestException(
            'Нельзя открыть спор для заказа в текущем статусе',
          );
        }
        break;
    }

    order.status = newStatus;
    this.logger.log(
      `Статус заказа #${order.id} изменен: ${oldStatus} -> ${newStatus}`,
    );
  }

  private async restoreListingStock(
    listingId: string,
    quantity: number,
  ): Promise<void> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });
    if (listing) {
      listing.stock += quantity;
      if (listing.status === ListingStatus.SOLD && listing.stock > 0) {
        listing.status = ListingStatus.ACTIVE; // Используем enum
      }
      await this.listingsRepository.save(listing);
    }
  }

  async cancelOrder(id: string, user: User): Promise<Order> {
    const order = await this.findById(id, user);

    // Проверка прав (только покупатель или продавец могут отменить)
    if (order.buyerId !== user.id && order.sellerId !== user.id) {
      throw new ForbiddenException('Недостаточно прав для отмены заказа');
    }

    await this.changeOrderStatus(order, OrderStatus.CANCELLED, user);
    await this.ordersRepository.save(order);

    return order;
  }

  async completeOrder(
    id: string,
    accountData: string,
    user: User,
  ): Promise<Order> {
    const order = await this.findById(id, user);

    if (order.sellerId !== user.id) {
      throw new ForbiddenException('Только продавец может завершить заказ');
    }

    order.accountData = accountData;
    await this.changeOrderStatus(order, OrderStatus.COMPLETED, user);
    await this.ordersRepository.save(order);

    return order;
  }

  async getStats(
    user: User,
    period: 'day' | 'week' | 'month' | 'year' = 'month',
  ) {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 7,
        );
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    const query = this.ordersRepository
      .createQueryBuilder('order')
      .select([
        'COUNT(*) as total_orders',
        'SUM(order.amount) as total_revenue',
        'SUM(CASE WHEN order.status = :completed THEN order.amount ELSE 0 END) as completed_revenue',
        'AVG(order.amount) as average_order_value',
      ])
      .where('order.createdAt >= :startDate', { startDate })
      .setParameter('completed', OrderStatus.COMPLETED);

    // Фильтрация по пользователю если не админ
    if (user.role !== Role.ADMIN && user.role !== Role.MODERATOR) {
      query.andWhere('(order.sellerId = :userId OR order.buyerId = :userId)', {
        userId: user.id,
      });
    }

    const stats = await query.getRawOne();

    // Статистика по статусам
    const statusStats = await this.ordersRepository
      .createQueryBuilder('order')
      .select('order.status, COUNT(*) as count')
      .where('order.createdAt >= :startDate', { startDate })
      .groupBy('order.status')
      .getRawMany();

    return {
      period,
      dateRange: { startDate, endDate: now },
      summary: {
        totalOrders: parseInt(stats.total_orders) || 0,
        totalRevenue: parseFloat(stats.total_revenue) || 0,
        completedRevenue: parseFloat(stats.completed_revenue) || 0,
        averageOrderValue: parseFloat(stats.average_order_value) || 0,
      },
      byStatus: statusStats.reduce((acc, curr) => {
        acc[curr.order_status] = parseInt(curr.count);
        return acc;
      }, {}),
    };
  }

  async getRecentOrders(user: User, limit: number = 10) {
    const query = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.seller', 'seller')
      .leftJoinAndSelect('order.listing', 'listing')
      .orderBy('order.createdAt', 'DESC')
      .take(limit);

    // Фильтрация по пользователю если не админ
    if (user.role !== Role.ADMIN && user.role !== Role.MODERATOR) {
      query.where('order.buyerId = :userId OR order.sellerId = :userId', {
        userId: user.id,
      });
    }

    return query.getMany();
  }

  async searchOrders(
    user: User,
    search: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const query = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.seller', 'seller')
      .leftJoinAndSelect('order.listing', 'listing')
      .leftJoinAndSelect('listing.category', 'category')
      .where(
        '(buyer.username ILIKE :search OR buyer.email ILIKE :search OR seller.username ILIKE :search OR seller.email ILIKE :search OR listing.title ILIKE :search)',
        {
          search: `%${search}%`,
        },
      )
      .orderBy('order.createdAt', 'DESC');

    // Фильтрация по пользователю если не админ
    if (user.role !== Role.ADMIN && user.role !== Role.MODERATOR) {
      query.andWhere('(order.buyerId = :userId OR order.sellerId = :userId)', {
        userId: user.id,
      });
    }

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async deliverAccountData(
    orderId: string,
    deliverDataDto: DeliverAccountDataDto,
    seller: User,
  ) {
    const order = await this.findById(orderId, seller);

    // Проверяем права (только продавец)
    if (order.sellerId !== seller.id) {
      throw new ForbiddenException('Только продавец может передать данные');
    }

    // Проверяем статус заказа
    if (
      order.status !== OrderStatus.PROCESSING &&
      order.status !== OrderStatus.PAID
    ) {
      throw new BadRequestException(
        'Нельзя передать данные для заказа в текущем статусе',
      );
    }

    // Генерируем ключ шифрования для покупателя
    const encryptionKey = this.encryptionService.generateKey();

    // Шифруем чувствительные данные
    const encryptedData = {
      ...deliverDataDto,
      password: this.encryptionService.encrypt(
        deliverDataDto.password,
        encryptionKey.publicKey,
      ),
      twoFactorSecret: deliverDataDto.twoFactorSecret
        ? this.encryptionService.encrypt(
            deliverDataDto.twoFactorSecret,
            encryptionKey.publicKey,
          )
        : null,
      recoveryCodes:
        deliverDataDto.recoveryCodes?.map((code) =>
          this.encryptionService.encrypt(code, encryptionKey.publicKey),
        ) || [],
    };

    // Сохраняем данные аккаунта
    const accountData = await this.accountDataRepository.save({
      orderId: order.id,
      ...encryptedData,
      encryptionKeyId: encryptionKey.id,
      isDelivered: true,
      deliveredAt: new Date(),
    });

    // Обновляем статус заказа
    order.status = OrderStatus.DELIVERING;
    order.deliveringAt = new Date();
    order.autoCompleteDeadline = new Date(Date.now() + 72 * 60 * 60 * 1000); // 3 дня

    await this.ordersRepository.save(order);

    // Сохраняем ключ шифрования (зашифрованный публичным ключом покупателя)
    await this.saveEncryptionKey(encryptionKey, order.buyerId);

    // Отправляем уведомление покупателю
    await this.notificationService.sendNotification(order.buyerId, {
      type: 'ACCOUNT_DATA_DELIVERED',
      title: 'Данные аккаунта готовы',
      message: `Продавец передал данные для заказа #${order.id.slice(0, 8)}`,
      orderId: order.id,
    });

    // Логируем действие
    this.logger.log(`Данные аккаунта переданы для заказа #${order.id}`);

    return accountData;
  }

  async getAccountData(orderId: string, user: User) {
    const order = await this.findById(orderId, user);

    // Проверяем права (только покупатель)
    if (order.buyerId !== user.id) {
      throw new ForbiddenException(
        'Только покупатель может получить данные аккаунта',
      );
    }

    const accountData = await this.accountDataRepository.findOne({
      where: { orderId },
    });

    if (!accountData) {
      throw new NotFoundException('Данные аккаунта еще не переданы');
    }

    // Возвращаем данные без расшифровки
    return accountData;
  }

  async generateDecryptionKey(orderId: string, user: User) {
    const order = await this.findById(orderId, user);

    if (order.buyerId !== user.id) {
      throw new ForbiddenException('Только покупатель может запросить ключ');
    }

    // Получаем сохраненный ключ шифрования
    const encryptionKey = await this.getEncryptionKey(orderId, user.id);

    if (!encryptionKey) {
      throw new NotFoundException('Ключ шифрования не найден');
    }

    // Проверяем срок действия ключа (24 часа)
    if (
      new Date(encryptionKey.createdAt).getTime() + 24 * 60 * 60 * 1000 <
      Date.now()
    ) {
      throw new BadRequestException('Срок действия ключа истек');
    }

    // Возвращаем ключ для расшифровки
    return {
      key: encryptionKey.decryptionKey,
      expiresAt: new Date(
        encryptionKey.createdAt.getTime() + 24 * 60 * 60 * 1000,
      ),
    };
  }

  private async saveEncryptionKey(keyData: any, buyerId: string) {
    // Шифруем ключ публичным ключом покупателя
    const buyerPublicKey = await this.getUserPublicKey(buyerId);
    const encryptedKey = this.encryptionService.encryptWithPublicKey(
      keyData.privateKey,
      buyerPublicKey,
    );

    await this.encryptionKeyRepository.save({
      id: keyData.id,
      orderId: keyData.orderId,
      encryptedKey,
      publicKey: keyData.publicKey,
      buyerId,
      createdAt: new Date(),
    });
  }
}
