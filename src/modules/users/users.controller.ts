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

import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { Role } from '../../common/enums/role.enum';

@ApiTags('Users - Пользователи')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MODERATOR)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Получить список пользователей (только админы/модераторы)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Номер страницы',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Количество на странице',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Поиск по имени или email',
  })
  @ApiQuery({
    name: 'role',
    required: false,
    enum: Role,
    description: 'Фильтр по роли',
  })
  @ApiResponse({ status: 200, description: 'Список пользователей' })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('role') role?: Role,
  ) {
    return this.usersService.findAll(page, limit, search, role);
  }

  @Get('me')
  @ApiOperation({ summary: 'Получить информацию о текущем пользователе' })
  @ApiResponse({ status: 200, description: 'Информация о пользователе' })
  async getProfile(@CurrentUser() user: User) {
    return this.usersService.getUserStats(user.id);
  }

  @Get('search')
  @ApiOperation({ summary: 'Поиск пользователей' })
  @ApiQuery({ name: 'q', required: true, description: 'Поисковый запрос' })
  @ApiResponse({ status: 200, description: 'Результаты поиска' })
  async searchUsers(@Query('q') query: string) {
    return this.usersService.searchUsers(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить пользователя по ID' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiResponse({ status: 200, description: 'Информация о пользователе' })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  async findById(@Param('id') id: string) {
    return this.usersService.getUserStats(id);
  }

  @Get('username/:username')
  @ApiOperation({ summary: 'Получить пользователя по имени пользователя' })
  @ApiParam({ name: 'username', description: 'Имя пользователя' })
  @ApiResponse({ status: 200, description: 'Информация о пользователе' })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  async findByUsername(@Param('username') username: string) {
    return this.usersService.findByUsername(username);
  }

  @Put('me')
  @ApiOperation({ summary: 'Обновить профиль текущего пользователя' })
  @ApiResponse({ status: 200, description: 'Профиль обновлен' })
  @ApiResponse({ status: 400, description: 'Неверные данные' })
  async updateProfile(
    @CurrentUser() user: User,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(user.id, updateUserDto, user);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Обновить пользователя (только админ)' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiResponse({ status: 200, description: 'Пользователь обновлен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.update(id, updateUserDto, currentUser);
  }

  @Put(':id/role/:role')
  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Изменить роль пользователя (только админ)' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiParam({ name: 'role', enum: Role, description: 'Новая роль' })
  @ApiResponse({ status: 200, description: 'Роль изменена' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async changeRole(
    @Param('id') id: string,
    @Param('role') role: Role,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.changeRole(id, role, currentUser);
  }

  @Put(':id/toggle-active')
  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Заблокировать/разблокировать пользователя (только админ)',
  })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiResponse({ status: 200, description: 'Статус изменен' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async toggleActive(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.toggleActive(id, currentUser);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить пользователя' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiResponse({ status: 200, description: 'Пользователь удален' })
  @ApiResponse({ status: 403, description: 'Доступ запрещен' })
  async delete(@Param('id') id: string, @CurrentUser() currentUser: User) {
    await this.usersService.delete(id, currentUser);
    return { message: 'Пользователь удален' };
  }

  @Post('favorites/:listingId')
  @ApiOperation({ summary: 'Добавить объявление в избранное' })
  @ApiParam({ name: 'listingId', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Добавлено в избранное' })
  async addToFavorites(
    @CurrentUser() user: User,
    @Param('listingId') listingId: string,
  ) {
    return this.usersService.addToFavorites(user.id, listingId);
  }

  @Delete('favorites/:listingId')
  @ApiOperation({ summary: 'Удалить объявление из избранного' })
  @ApiParam({ name: 'listingId', description: 'ID объявления' })
  @ApiResponse({ status: 200, description: 'Удалено из избранного' })
  async removeFromFavorites(
    @CurrentUser() user: User,
    @Param('listingId') listingId: string,
  ) {
    return this.usersService.removeFromFavorites(user.id, listingId);
  }

  @Get('me/favorites')
  @ApiOperation({
    summary: 'Получить избранные объявления текущего пользователя',
  })
  @ApiResponse({ status: 200, description: 'Список избранных объявлений' })
  async getFavorites(@CurrentUser() user: User) {
    return this.usersService.getFavorites(user.id);
  }
}
