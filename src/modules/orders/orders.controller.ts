import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  ParseEnumPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';

import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { Role } from '../../common/enums/role.enum';
import { OrderStatus } from '../../entities/order.entity';

@ApiTags('Orders - Заказы')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Получить список заказов' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiQuery({ name: 'type', required: false, enum: ['buyer', 'seller', 'all'] })
  async findAll(
    @CurrentUser() user: User,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('status') status?: OrderStatus,
    @Query('type') type?: 'buyer' | 'seller' | 'all',
  ) {
    return this.ordersService.findAll(user, page, limit, status, type);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Получить статистику заказов' })
  @ApiQuery({
    name: 'period',
    required: false,
    enum: ['day', 'week', 'month', 'year'],
  })
  async getStats(
    @CurrentUser() user: User,
    @Query('period', new DefaultValuePipe('month'))
    period: 'day' | 'week' | 'month' | 'year',
  ) {
    return this.ordersService.getStats(user, period);
  }

  @Get('recent')
  @ApiOperation({ summary: 'Получить последние заказы' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRecentOrders(
    @CurrentUser() user: User,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.ordersService.getRecentOrders(user, limit);
  }

  @Get('search')
  @ApiOperation({ summary: 'Поиск заказов' })
  @ApiQuery({ name: 'q', required: true, description: 'Поисковый запрос' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async searchOrders(
    @CurrentUser() user: User,
    @Query('q') search: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.ordersService.searchOrders(user, search, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить заказ по ID' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  @ApiResponse({ status: 200, description: 'Информация о заказе' })
  @ApiResponse({ status: 404, description: 'Заказ не найден' })
  async findById(@Param('id') id: string, @CurrentUser() user: User) {
    return this.ordersService.findById(id, user);
  }

  @Post()
  @ApiOperation({ summary: 'Создать новый заказ' })
  @ApiResponse({ status: 201, description: 'Заказ создан' })
  @ApiResponse({ status: 400, description: 'Неверные данные' })
  async create(
    @CurrentUser() user: User,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(createOrderDto, user);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Обновить заказ' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  @ApiResponse({ status: 200, description: 'Заказ обновлен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, updateOrderDto, user);
  }

  @Put(':id/cancel')
  @ApiOperation({ summary: 'Отменить заказ' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  @ApiResponse({ status: 200, description: 'Заказ отменен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async cancelOrder(@Param('id') id: string, @CurrentUser() user: User) {
    return this.ordersService.cancelOrder(id, user);
  }

  @Put(':id/complete')
  @ApiOperation({ summary: 'Завершить заказ (предоставить данные аккаунта)' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  @ApiQuery({
    name: 'accountData',
    required: true,
    description: 'Данные аккаунта',
  })
  @ApiResponse({ status: 200, description: 'Заказ завершен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async completeOrder(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('accountData') accountData: string,
  ) {
    return this.ordersService.completeOrder(id, accountData, user);
  }

  @Get('admin/summary')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MODERATOR)
  @ApiOperation({
    summary: 'Получить сводку по заказам (только админы/модераторы)',
  })
  async getAdminSummary(
    @CurrentUser() user: User,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    // Реализация сводки для админов
    return {
      message: 'Admin summary endpoint',
      user: user.role,
      dateRange: { startDate, endDate },
    };
  }

  @Put(':id/deliver')
  @ApiOperation({ summary: 'Передать данные аккаунта покупателю' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  async deliverAccountData(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() deliverDataDto: DeliverAccountDataDto,
  ) {
    return this.ordersService.deliverAccountData(id, deliverDataDto, user);
  }

  @Get(':id/account-data')
  @ApiOperation({ summary: 'Получить данные аккаунта (зашифрованные)' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  async getAccountData(@Param('id') id: string, @CurrentUser() user: User) {
    return this.ordersService.getAccountData(id, user);
  }

  @Post(':id/decrypt-key')
  @ApiOperation({ summary: 'Запросить ключ для расшифровки данных' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  async requestDecryptionKey(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    return this.ordersService.generateDecryptionKey(id, user);
  }

  @Put(':id/account-data/view')
  @ApiOperation({ summary: 'Отметить данные как просмотренные' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  async markAsViewed(@Param('id') id: string, @CurrentUser() user: User) {
    return this.ordersService.markAccountDataAsViewed(id, user);
  }

  @Post(':id/account-data/log')
  @ApiOperation({ summary: 'Записать действие с данными аккаунта' })
  @ApiParam({ name: 'id', description: 'ID заказа' })
  async logAccess(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() logDto: LogAccessDto,
  ) {
    return this.ordersService.logAccess(id, logDto, user);
  }
}
