import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  ParseBoolPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';

import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { Role } from '../../common/enums/role.enum';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Reviews - Отзывы и рейтинги')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Получить список отзывов' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'revieweeId',
    required: false,
    description: 'ID пользователя, которому оставлен отзыв',
  })
  @ApiQuery({
    name: 'listingId',
    required: false,
    description: 'ID объявления',
  })
  @ApiQuery({
    name: 'minRating',
    required: false,
    type: Number,
    description: 'Минимальный рейтинг',
  })
  @ApiQuery({
    name: 'onlyVerified',
    required: false,
    type: Boolean,
    description: 'Только проверенные отзывы',
  })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('revieweeId') revieweeId?: string,
    @Query('listingId') listingId?: string,
    @Query('minRating') minRating?: number,
    @Query('onlyVerified', new DefaultValuePipe(false), ParseBoolPipe)
    onlyVerified?: boolean,
  ) {
    return this.reviewsService.findAll(
      page,
      limit,
      revieweeId,
      listingId,
      minRating,
      onlyVerified,
    );
  }

  @Get('recent')
  @Public()
  @ApiOperation({ summary: 'Получить последние отзывы' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRecentReviews(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.reviewsService.getRecentReviews(limit);
  }

  @Get('search')
  @Public()
  @ApiOperation({ summary: 'Поиск отзывов' })
  @ApiQuery({ name: 'q', required: true, description: 'Поисковый запрос' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async searchReviews(
    @Query('q') search: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.reviewsService.searchReviews(search, page, limit);
  }

  @Get('user/:userId')
  @Public()
  @ApiOperation({ summary: 'Получить отзывы пользователя' })
  @ApiParam({ name: 'userId', description: 'ID пользователя' })
  @ApiQuery({ name: 'type', required: false, enum: ['given', 'received'] })
  async getUserReviews(
    @Param('userId') userId: string,
    @Query('type') type?: 'given' | 'received',
  ) {
    return this.reviewsService.getUserReviews(userId, type);
  }

  @Get('user/:userId/stats')
  @Public()
  @ApiOperation({ summary: 'Получить статистику отзывов пользователя' })
  @ApiParam({ name: 'userId', description: 'ID пользователя' })
  async getUserStats(@Param('userId') userId: string) {
    return this.reviewsService.getUserStats(userId);
  }

  @Get('listing/:listingId')
  @Public()
  @ApiOperation({ summary: 'Получить отзывы к объявлению' })
  @ApiParam({ name: 'listingId', description: 'ID объявления' })
  async getListingReviews(@Param('listingId') listingId: string) {
    return this.reviewsService.getListingReviews(listingId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Получить отзыв по ID' })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiResponse({ status: 200, description: 'Информация об отзыве' })
  @ApiResponse({ status: 404, description: 'Отзыв не найден' })
  async findById(@Param('id') id: string) {
    return this.reviewsService.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать новый отзыв' })
  @ApiResponse({ status: 201, description: 'Отзыв создан' })
  @ApiResponse({ status: 400, description: 'Неверные данные' })
  async create(
    @CurrentUser() user: User,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    return this.reviewsService.create(createReviewDto, user);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить отзыв' })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiResponse({ status: 200, description: 'Отзыв обновлен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateReviewDto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, updateReviewDto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить отзыв' })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiResponse({ status: 200, description: 'Отзыв удален' })
  async delete(@Param('id') id: string, @CurrentUser() user: User) {
    await this.reviewsService.delete(id, user);
    return { message: 'Отзыв удален' };
  }

  @Post(':id/helpful')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Отметить отзыв как полезный' })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiResponse({ status: 200, description: 'Счетчик полезности обновлен' })
  async markHelpful(@Param('id') id: string, @CurrentUser() user: User) {
    return this.reviewsService.markHelpful(id, user);
  }

  @Post(':id/report')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Пожаловаться на отзыв' })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiQuery({ name: 'reason', required: true, description: 'Причина жалобы' })
  @ApiResponse({ status: 200, description: 'Жалоба отправлена' })
  async report(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('reason') reason: string,
  ) {
    await this.reviewsService.report(id, user, reason);
    return { message: 'Жалоба отправлена' };
  }

  @Put(':id/toggle-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Изменить статус отзыва (только админы/модераторы)',
  })
  @ApiParam({ name: 'id', description: 'ID отзыва' })
  @ApiResponse({ status: 200, description: 'Статус изменен' })
  async toggleReviewStatus(@Param('id') id: string, @CurrentUser() user: User) {
    return this.reviewsService.toggleReviewStatus(id, user);
  }

  @Get('me/given')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить оставленные мной отзывы' })
  async getMyGivenReviews(@CurrentUser() user: User) {
    return this.reviewsService.getUserReviews(user.id, 'given');
  }

  @Get('me/received')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить полученные мной отзывы' })
  async getMyReceivedReviews(@CurrentUser() user: User) {
    return this.reviewsService.getUserReviews(user.id, 'received');
  }

  @Get('me/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить мою статистику отзывов' })
  async getMyStats(@CurrentUser() user: User) {
    return this.reviewsService.getUserStats(user.id);
  }
}
