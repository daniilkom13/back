import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MessagesService } from '../messages.service';
import { WsJwtGuard } from '../guards/ws-jwt.guard';

@WebSocketGateway({
  namespace: '/messages',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
    credentials: true,
  },
})
export class MessagesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagesGateway.name);
  private readonly onlineUsers = new Map<string, string>(); // userId -> socketId

  constructor(
    private jwtService: JwtService,
    private messagesService: MessagesService,
  ) {}

  async handleConnection(socket: Socket) {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        socket.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub;

      this.onlineUsers.set(userId, socket.id);
      socket.join(`user_${userId}`);
      socket.join(`conversations_${userId}`);

      // Уведомляем друзей о онлайн статусе
      this.broadcastOnlineStatus(userId, true);

      // Отправляем пользователю список его онлайн контактов
      const onlineContacts = this.getOnlineContacts(userId);
      socket.emit('online_contacts', onlineContacts);

      this.logger.log(`User ${userId} connected to messages`);
    } catch (error) {
      socket.disconnect();
      this.logger.error('WebSocket connection error:', error.message);
    }
  }

  handleDisconnect(socket: Socket) {
    // Находим пользователя по socket.id
    let disconnectedUserId: string | null = null;

    for (const [userId, socketId] of this.onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUserId = userId;
        this.onlineUsers.delete(userId);
        break;
      }
    }

    if (disconnectedUserId) {
      // Уведомляем друзей о оффлайн статусе
      this.broadcastOnlineStatus(disconnectedUserId, false);
      this.logger.log(`User ${disconnectedUserId} disconnected from messages`);
    }
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      receiverId: string;
      content: string;
      type?: string;
      listingId?: string;
      orderId?: string;
    },
  ) {
    try {
      const token = client.handshake.auth.token;
      const jwtPayload = await this.jwtService.verifyAsync(token);
      const senderId = jwtPayload.sub;

      // Создаем сообщение через service
      const message = await this.messagesService.create(
        {
          receiverId: payload.receiverId,
          content: payload.content,
          type: payload.type as any,
          listingId: payload.listingId,
          orderId: payload.orderId,
        },
        { id: senderId } as any,
      );

      // Отправляем сообщение отправителю (подтверждение)
      client.emit('message_sent', message);

      // Отправляем сообщение получателю если он онлайн
      const receiverSocketId = this.onlineUsers.get(payload.receiverId);
      if (receiverSocketId) {
        this.server.to(receiverSocketId).emit('new_message', message);
      }

      // Уведомляем о новом сообщении в диалоге
      const conversationId = this.generateConversationId(
        senderId,
        payload.receiverId,
      );
      this.server
        .to(`conversation_${conversationId}`)
        .emit('conversation_updated', {
          conversationId,
          message,
        });

      return { success: true, message };
    } catch (error) {
      client.emit('error', { message: error.message });
      this.logger.error('Error sending message:', error.message);
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    try {
      const token = client.handshake.auth.token;
      const jwtPayload = await this.jwtService.verifyAsync(token);
      const userId = jwtPayload.sub;

      // Проверяем что пользователь участник диалога
      const [user1Id, user2Id] = payload.conversationId.split('_');
      if (userId !== user1Id && userId !== user2Id) {
        throw new Error('Access denied');
      }

      client.join(`conversation_${payload.conversationId}`);
      client.emit('joined_conversation', {
        conversationId: payload.conversationId,
      });

      return { success: true };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('leave_conversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    client.leave(`conversation_${payload.conversationId}`);
    client.emit('left_conversation', {
      conversationId: payload.conversationId,
    });
    return { success: true };
  }

  @SubscribeMessage('mark_as_read')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { messageIds: string[]; conversationId: string },
  ) {
    try {
      const token = client.handshake.auth.token;
      const jwtPayload = await this.jwtService.verifyAsync(token);
      const userId = jwtPayload.sub;

      await this.messagesService.markAsRead(payload.messageIds);

      // Уведомляем собеседника что сообщения прочитаны
      const [user1Id, user2Id] = payload.conversationId.split('_');
      const otherUserId = userId === user1Id ? user2Id : user1Id;

      const otherUserSocketId = this.onlineUsers.get(otherUserId);
      if (otherUserSocketId) {
        this.server.to(otherUserSocketId).emit('messages_read', {
          conversationId: payload.conversationId,
          messageIds: payload.messageIds,
          readBy: userId,
        });
      }

      return { success: true };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('typing')
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string; isTyping: boolean },
  ) {
    try {
      const token = client.handshake.auth.token;
      const jwtPayload = await this.jwtService.verifyAsync(token);
      const userId = jwtPayload.sub;

      const [user1Id, user2Id] = payload.conversationId.split('_');
      const otherUserId = userId === user1Id ? user2Id : user1Id;

      const otherUserSocketId = this.onlineUsers.get(otherUserId);
      if (otherUserSocketId) {
        this.server.to(otherUserSocketId).emit('user_typing', {
          conversationId: payload.conversationId,
          userId,
          isTyping: payload.isTyping,
        });
      }

      return { success: true };
    } catch (error) {
      this.logger.error('Error handling typing:', error.message);
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('get_online_status')
  async handleGetOnlineStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userIds: string[] },
  ) {
    try {
      const status: Record<string, boolean> = {};

      for (const userId of payload.userIds) {
        status[userId] = this.onlineUsers.has(userId);
      }

      client.emit('online_status', status);
      return { success: true, status };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  private broadcastOnlineStatus(userId: string, isOnline: boolean) {
    // Находим всех пользователей которые имеют диалоги с этим пользователем
    // В реальном приложении здесь нужно получать список контактов пользователя

    // Отправляем статус всем подключенным пользователям (упрощенный вариант)
    this.server.emit('user_status_changed', { userId, isOnline });
  }

  private getOnlineContacts(userId: string): string[] {
    // В реальном приложении здесь нужно получать список контактов пользователя
    // и фильтровать онлайн пользователей

    const onlineContacts: string[] = [];
    for (const [contactId, socketId] of this.onlineUsers.entries()) {
      if (contactId !== userId) {
        onlineContacts.push(contactId);
      }
    }

    return onlineContacts;
  }

  private generateConversationId(userId1: string, userId2: string): string {
    const ids = [userId1, userId2].sort();
    return `${ids[0]}_${ids[1]}`;
  }

  // Метод для отправки уведомлений через WebSocket
  sendNotification(userId: string, notification: any) {
    const socketId = this.onlineUsers.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('notification', notification);
    }
  }

  // Метод для отправки обновления заказа
  sendOrderUpdate(orderId: string, update: any) {
    this.server.emit(`order_${orderId}_update`, update);
  }
}
