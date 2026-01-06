import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../../entities/review.entity';
import { Order, OrderStatus } from '../../entities/order.entity';
import { User } from '../../entities/user.entity';
import { Listing } from '../../entities/listing.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Role } from '../../common/enums/role.enum';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    @InjectRepository(Review)
    private reviewsRepository: Repository<Review>,
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(
    createReviewDto: CreateReviewDto,
    reviewer: User,
  ): Promise<Review> {
    const { orderId, rating, comment, tags } = createReviewDto;

    // Находим заказ
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: ['buyer', 'seller', 'listing'],
    });

    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    // Проверяем что пользователь имеет отношение к заказу
    if (order.buyerId !== reviewer.id && order.sellerId !== reviewer.id) {
      throw new ForbiddenException(
        'Вы не можете оставить отзыв к этому заказу',
      );
    }

    // Проверяем что заказ завершен
    if (order.status !== OrderStatus.COMPLETED) {
      throw new BadRequestException(
        'Отзыв можно оставить только к завершенному заказу',
      );
    }

    // Проверяем что отзыв еще не оставлен
    const existingReview = await this.reviewsRepository.findOne({
      where: { orderId, reviewerId: reviewer.id },
    });

    if (existingReview) {
      throw new BadRequestException('Вы уже оставили отзыв к этому заказу');
    }

    // Определяем кто оставляет отзыв и кому
    const isBuyerReview = order.buyerId === reviewer.id;
    const reviewee = isBuyerReview ? order.seller : order.buyer;

    // Создаем отзыв
    const review = this.reviewsRepository.create({
      reviewer,
      reviewee,
      order,
      listing: order.listing,
      rating,
      comment,
      tags,
      isVerified: true, // Отзыв от реальной покупки
    });

    const savedReview = await this.reviewsRepository.save(review);

    // Обновляем статистику пользователя и объявления
    await this.updateUserStats(reviewee.id);
    if (order.listing) {
      await this.updateListingStats(order.listingId);
    }

    this.logger.log(`Создан отзыв #${savedReview.id} от ${reviewer.username}`);
    return savedReview;
  }

  async findAll(
    page: number = 1,
    limit: number = 20,
    revieweeId?: string,
    listingId?: string,
    minRating?: number,
    onlyVerified: boolean = false,
  ): Promise<{
    reviews: Review[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query = this.reviewsRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.reviewer', 'reviewer')
      .leftJoinAndSelect('review.reviewee', 'reviewee')
      .leftJoinAndSelect('review.listing', 'listing')
      .where('review.isActive = :active', { active: true });

    if (revieweeId) {
      query.andWhere('review.revieweeId = :revieweeId', { revieweeId });
    }

    if (listingId) {
      query.andWhere('review.listingId = :listingId', { listingId });
    }

    if (minRating) {
      query.andWhere('review.rating >= :minRating', { minRating });
    }

    if (onlyVerified) {
      query.andWhere('review.isVerified = :verified', { verified: true });
    }

    query.orderBy('review.createdAt', 'DESC');

    const [reviews, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      reviews,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<Review> {
    const review = await this.reviewsRepository.findOne({
      where: { id },
      relations: ['reviewer', 'reviewee', 'listing', 'order'],
    });

    if (!review) {
      throw new NotFoundException('Отзыв не найден');
    }

    return review;
  }

  async update(
    id: string,
    updateReviewDto: UpdateReviewDto,
    user: User,
  ): Promise<Review> {
    const review = await this.findById(id);

    // Проверка прав доступа
    if (
      review.reviewerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException(
        'Недостаточно прав для редактирования отзыва',
      );
    }

    // Если изменяется рейтинг, обновляем статистику
    const oldRating = review.rating;
    const newRating = updateReviewDto.rating;

    Object.assign(review, updateReviewDto);
    review.isEdited = true;
    review.editedAt = new Date();

    const updatedReview = await this.reviewsRepository.save(review);

    // Обновляем статистику если изменился рейтинг
    if (newRating && newRating !== oldRating) {
      await this.updateUserStats(review.revieweeId);
      if (review.listingId) {
        await this.updateListingStats(review.listingId);
      }
    }

    this.logger.log(`Отзыв #${review.id} обновлен`);
    return updatedReview;
  }

  async delete(id: string, user: User): Promise<void> {
    const review = await this.findById(id);

    // Проверка прав доступа
    if (
      review.reviewerId !== user.id &&
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR
    ) {
      throw new ForbiddenException('Недостаточно прав для удаления отзыва');
    }

    // Вместо удаления помечаем как неактивный
    review.isActive = false;
    await this.reviewsRepository.save(review);

    // Обновляем статистику
    await this.updateUserStats(review.revieweeId);
    if (review.listingId) {
      await this.updateListingStats(review.listingId);
    }

    this.logger.log(`Отзыв #${review.id} удален`);
  }

  async markHelpful(id: string, user: User): Promise<{ helpfulCount: number }> {
    const review = await this.findById(id);

    // Здесь можно добавить логику проверки, не голосовал ли уже пользователь
    // Для простоты просто увеличиваем счетчик

    review.helpfulCount += 1;
    await this.reviewsRepository.save(review);

    return { helpfulCount: review.helpfulCount };
  }

  async report(id: string, user: User, reason: string): Promise<void> {
    const review = await this.findById(id);

    // Проверяем что пользователь не является автором отзыва
    if (review.reviewerId === user.id) {
      throw new BadRequestException(
        'Вы не можете жаловаться на собственный отзыв',
      );
    }

    // Здесь можно добавить логику проверки, не жаловался ли уже пользователь
    review.reportCount += 1;

    // Если много жалоб, автоматически скрываем отзыв
    if (review.reportCount >= 5) {
      review.isActive = false;
    }

    await this.reviewsRepository.save(review);

    // Здесь можно добавить отправку уведомления админу

    this.logger.log(
      `Отзыв #${review.id} получил жалобу от ${user.username}: ${reason}`,
    );
  }

  async getUserReviews(
    userId: string,
    type: 'given' | 'received' = 'received',
  ) {
    const query = this.reviewsRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.reviewer', 'reviewer')
      .leftJoinAndSelect('review.reviewee', 'reviewee')
      .leftJoinAndSelect('review.listing', 'listing')
      .where('review.isActive = :active', { active: true });

    if (type === 'given') {
      query.andWhere('review.reviewerId = :userId', { userId });
    } else {
      query.andWhere('review.revieweeId = :userId', { userId });
    }

    query.orderBy('review.createdAt', 'DESC');

    return query.getMany();
  }

  async getUserStats(userId: string) {
    const reviews = await this.reviewsRepository.find({
      where: { revieweeId: userId, isActive: true },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

    // Подсчет отзывов по рейтингу
    const ratingDistribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };

    reviews.forEach((review) => {
      ratingDistribution[review.rating as keyof typeof ratingDistribution] += 1;
    });

    // Подсчет полезных отзывов
    const helpfulReviews = reviews.filter((r) => r.helpfulCount > 0).length;

    return {
      totalReviews,
      averageRating: parseFloat(averageRating.toFixed(2)),
      ratingDistribution,
      helpfulReviews,
      percentagePositive:
        totalReviews > 0
          ? parseFloat(
              (
                ((ratingDistribution[5] + ratingDistribution[4]) /
                  totalReviews) *
                100
              ).toFixed(1),
            )
          : 0,
    };
  }

  async getListingReviews(listingId: string) {
    const reviews = await this.reviewsRepository.find({
      where: { listingId, isActive: true },
      relations: ['reviewer', 'reviewee'],
      order: { createdAt: 'DESC' },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

    return {
      reviews,
      summary: {
        totalReviews,
        averageRating: parseFloat(averageRating.toFixed(2)),
      },
    };
  }

  async getRecentReviews(limit: number = 10) {
    return this.reviewsRepository.find({
      where: { isActive: true },
      relations: ['reviewer', 'reviewee', 'listing'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async searchReviews(search: string, page: number = 1, limit: number = 20) {
    const query = this.reviewsRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.reviewer', 'reviewer')
      .leftJoinAndSelect('review.reviewee', 'reviewee')
      .leftJoinAndSelect('review.listing', 'listing')
      .where('review.isActive = :active', { active: true })
      .andWhere(
        '(review.comment ILIKE :search OR reviewer.username ILIKE :search OR reviewee.username ILIKE :search OR listing.title ILIKE :search)',
        {
          search: `%${search}%`,
        },
      )
      .orderBy('review.createdAt', 'DESC');

    const [reviews, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async updateUserStats(userId: string): Promise<void> {
    const reviews = await this.reviewsRepository.find({
      where: { revieweeId: userId, isActive: true },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

    const positiveReviews = reviews.filter((r) => r.rating >= 4).length;

    await this.usersRepository.update(userId, {
      stats: {
        rating: parseFloat(averageRating.toFixed(2)),
        totalReviews,
        positiveReviews,
      },
    });
  }

  private async updateListingStats(listingId: string): Promise<void> {
    const reviews = await this.reviewsRepository.find({
      where: { listingId, isActive: true },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

    await this.listingsRepository.update(listingId, {
      rating: parseFloat(averageRating.toFixed(2)),
      reviewCount: totalReviews,
    });
  }

  async toggleReviewStatus(id: string, adminUser: User): Promise<Review> {
    if (adminUser.role !== Role.ADMIN && adminUser.role !== Role.MODERATOR) {
      throw new ForbiddenException(
        'Недостаточно прав для изменения статуса отзыва',
      );
    }

    const review = await this.findById(id);
    review.isActive = !review.isActive;
    await this.reviewsRepository.save(review);

    // Обновляем статистику
    await this.updateUserStats(review.revieweeId);
    if (review.listingId) {
      await this.updateListingStats(review.listingId);
    }

    this.logger.log(
      `Статус отзыва #${review.id} изменен на ${review.isActive ? 'активный' : 'неактивный'}`,
    );
    return review;
  }
}
