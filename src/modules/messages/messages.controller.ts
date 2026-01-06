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

import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';

@ApiTags('Messages - Сообщения')
@ApiBearerAuth()
@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'Получить список диалогов' })
  async getConversations(@CurrentUser() user: User) {
    return this.messagesService.getConversations(user);
  }

  @Get('conversations/:conversationId')
  @ApiOperation({ summary: 'Получить сообщения диалога' })
  @ApiParam({ name: 'conversationId', description: 'ID диалога' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getConversationMessages(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: User,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.messagesService.getConversationMessages(
      conversationId,
      user,
      page,
      limit,
    );
  }

  @Get('conversations/user/:userId')
  @ApiOperation({ summary: 'Получить диалог с конкретным пользователем' })
  @ApiParam({ name: 'userId', description: 'ID пользователя' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getConversationWithUser(
    @Param('userId') userId: string,
    @CurrentUser() user: User,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.messagesService.getConversationWithUser(
      userId,
      user,
      page,
      limit,
    );
  }

  @Get('unread/count')
  @ApiOperation({ summary: 'Получить количество непрочитанных сообщений' })
  async getUnreadCount(@CurrentUser() user: User) {
    const count = await this.messagesService.getUnreadCount(user);
    return { unreadCount: count };
  }

  @Get('conversations/:conversationId/unread')
  @ApiOperation({ summary: 'Получить количество непрочитанных в диалоге' })
  @ApiParam({ name: 'conversationId', description: 'ID диалога' })
  async getConversationUnreadCount(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: User,
  ) {
    const count = await this.messagesService.getConversationUnreadCount(
      conversationId,
      user,
    );
    return { unreadCount: count };
  }

  @Get('search')
  @ApiOperation({ summary: 'Поиск сообщений' })
  @ApiQuery({ name: 'q', required: true, description: 'Поисковый запрос' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async searchMessages(
    @CurrentUser() user: User,
    @Query('q') search: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.messagesService.searchMessages(user, search, page, limit);
  }

  @Post()
  @ApiOperation({ summary: 'Отправить сообщение' })
  @ApiResponse({ status: 201, description: 'Сообщение отправлено' })
  @ApiResponse({ status: 400, description: 'Неверные данные' })
  async create(
    @CurrentUser() user: User,
    @Body() createMessageDto: CreateMessageDto,
  ) {
    return this.messagesService.create(createMessageDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить сообщение по ID' })
  @ApiParam({ name: 'id', description: 'ID сообщения' })
  @ApiResponse({ status: 200, description: 'Информация о сообщении' })
  @ApiResponse({ status: 404, description: 'Сообщение не найден' })
  async getMessage(@Param('id') id: string, @CurrentUser() user: User) {
    return this.messagesService.getMessageById(id, user);
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Пометить сообщение как прочитанное' })
  @ApiParam({ name: 'id', description: 'ID сообщения' })
  async markAsRead(@Param('id') id: string, @CurrentUser() user: User) {
    await this.messagesService.markAsRead([id]);
    return { message: 'Сообщение помечено как прочитанное' };
  }

  @Put('conversations/:conversationId/read')
  @ApiOperation({ summary: 'Пометить все сообщения в диалоге как прочитанные' })
  @ApiParam({ name: 'conversationId', description: 'ID диалога' })
  async markConversationAsRead(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: User,
  ) {
    await this.messagesService.markConversationAsRead(conversationId, user);
    return { message: 'Все сообщения в диалоге помечены как прочитанные' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить сообщение' })
  @ApiParam({ name: 'id', description: 'ID сообщения' })
  async deleteMessage(@Param('id') id: string, @CurrentUser() user: User) {
    await this.messagesService.deleteMessage(id, user);
    return { message: 'Сообщение удалено' };
  }

  @Delete('conversations/:conversationId')
  @ApiOperation({ summary: 'Удалить диалог' })
  @ApiParam({ name: 'conversationId', description: 'ID диалога' })
  async deleteConversation(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: User,
  ) {
    await this.messagesService.deleteConversation(conversationId, user);
    return { message: 'Диалог удален' };
  }

  @Get('online-status/:userIds')
  @ApiOperation({ summary: 'Получить онлайн-статус пользователей' })
  @ApiParam({ name: 'userIds', description: 'ID пользователей через запятую' })
  async getOnlineStatus(@Param('userIds') userIds: string) {
    const ids = userIds.split(',');
    return this.messagesService.getOnlineStatus(ids);
  }

  @Post('system/:userId')
  @ApiOperation({ summary: 'Отправить системное сообщение (для тестирования)' })
  @ApiParam({ name: 'userId', description: 'ID получателя' })
  @ApiQuery({ name: 'content', required: true, description: 'Текст сообщения' })
  async sendSystemMessage(
    @Param('userId') userId: string,
    @Query('content') content: string,
  ) {
    return this.messagesService.sendSystemMessage(userId, content);
  }
}
