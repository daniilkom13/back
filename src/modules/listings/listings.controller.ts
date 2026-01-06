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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';

import { ListingsService } from './listings.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { FilterListingDto } from './dto/filter-listing.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { Role } from '../../common/enums/role.enum';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Listings - Объявления')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Получить список объявлений с фильтрацией' })
  async findAll(@Query() filters: FilterListingDto) {
    return this.listingsService.findAll(filters);
  }

  @Get('search/autocomplete')
  @Public()
  @ApiOperation({ summary: 'Автодополнение при поиске объявлений' })
  @ApiQuery({ name: 'q', required: true, description: 'Поисковый запрос' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Лимит результатов',
  })
  async searchAutocomplete(
    @Query('q') query: string,
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
  ) {
    return this.listingsService.searchAutocomplete(query, limit);
  }

  @Get('stats')
  @Public()
  @ApiOperation({ summary: 'Статистика объявлений' })
  @ApiResponse({ status: 200, description: 'Статистика' })
  async getStats() {
    return this.listingsService.getStats();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Получить объявление по ID' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Информация об объявлении' })
  @ApiResponse({ status: 404, description: 'Объявление не найдено' })
  async findById(@Param('id') id: string) {
    return this.listingsService.findById(id, true); // incrementViews = true
  }

  @Get(':id/similar')
  @Public()
  @ApiOperation({ summary: 'Получить похожие объявления' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Количество похожих объявлений',
  })
  @ApiResponse({ status: 200, description: 'Похожие объявления' })
  async getSimilarListings(
    @Param('id') id: string,
    @Query('limit', new DefaultValuePipe(4), ParseIntPipe) limit: number,
  ) {
    return this.listingsService.getSimilarListings(id, limit);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать новое объявление' })
  @ApiResponse({ status: 201, description: 'Объявление создано' })
  @ApiResponse({ status: 400, description: 'Неверные данные' })
  async create(
    @CurrentUser() user: User,
    @Body() createListingDto: CreateListingDto,
  ) {
    return this.listingsService.create(createListingDto, user);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить объявление' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Объявление обновлено' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateListingDto: UpdateListingDto,
  ) {
    return this.listingsService.update(id, updateListingDto, user);
  }

  @Put(':id/toggle-featured')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Изменить статус featured (только админ)' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Статус изменен' })
  async toggleFeatured(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.toggleFeatured(id, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить объявление' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Объявление удалено' })
  async delete(@Param('id') id: string, @CurrentUser() user: User) {
    await this.listingsService.delete(id, user);
    return { message: 'Объявление удалено' };
  }

  @Post(':id/favorite')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Добавить/убрать из избранного' })
  @ApiParam({ name: 'id', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Статус избранного изменен' })
  async toggleFavorite(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.toggleFavorite(id, user.id);
  }

  @Get('seller/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить объявления текущего продавца' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMyListings(
    @CurrentUser() user: User,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.listingsService.getSellerListings(user.id, page, limit);
  }

  @Get('seller/:sellerId')
  @Public()
  @ApiOperation({ summary: 'Получить объявления продавца' })
  @ApiParam({ name: 'sellerId', description: 'ID продавца' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSellerListings(
    @Param('sellerId') sellerId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.listingsService.getSellerListings(sellerId, page, limit);
  }
}
