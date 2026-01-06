import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, Like, MoreThanOrEqual } from 'typeorm';
import { Message, MessageType } from '../../entities/message.entity';
import { User } from '../../entities/user.entity';
import { Listing } from '../../entities/listing.entity';
import { Order } from '../../entities/order.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { Role } from '../../common/enums/role.enum';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
  ) {}

  async create(
    createMessageDto: CreateMessageDto,
    sender: User,
  ): Promise<Message> {
    const {
      receiverId,
      content,
      type = MessageType.TEXT,
      listingId,
      orderId,
    } = createMessageDto;

    // Проверяем что отправитель и получатель разные
    if (sender.id === receiverId) {
      throw new BadRequestException('Нельзя отправить сообщение самому себе');
    }

    // Проверяем существование получателя
    const receiver = await this.usersRepository.findOne({
      where: { id: receiverId },
    });
    if (!receiver) {
      throw new NotFoundException('Получатель не найден');
    }

    // Проверяем существование объявления если указано
    if (listingId) {
      const listing = await this.listingsRepository.findOne({
        where: { id: listingId },
      });
      if (!listing) {
        throw new NotFoundException('Объявление не найдено');
      }
    }

    // Проверяем существование заказа если указано
    if (orderId) {
      const order = await this.ordersRepository.findOne({
        where: { id: orderId },
        relations: ['buyer', 'seller'],
      });
      if (!order) {
        throw new NotFoundException('Заказ не найдено');
      }
      // Проверяем что отправитель имеет отношение к заказу
      if (order.buyerId !== sender.id && order.sellerId !== sender.id) {
        throw new ForbiddenException(
          'Вы не можете отправлять сообщения по этому заказу',
        );
      }
    }

    // Генерируем ID диалога (отсортированные ID для уникальности)
    const conversationId = this.generateConversationId(sender.id, receiverId);

    // Создаем сообщение
    const message = this.messagesRepository.create({
      sender,
      receiver,
      conversationId,
      type,
      content,
      listingId,
      orderId,
    });

    const savedMessage = await this.messagesRepository.save(message);

    this.logger.log(
      `Сообщение отправлено от ${sender.username} к ${receiver.username}`,
    );
    return savedMessage;
  }

  async getConversations(user: User): Promise<any[]> {
    // Находим все диалоги пользователя
    const conversations = await this.messagesRepository
      .createQueryBuilder('message')
      .select('message.conversationId')
      .where('message.senderId = :userId OR message.receiverId = :userId', {
        userId: user.id,
      })
      .andWhere(
        '(message.senderId = :userId AND message.isDeletedForSender = false) OR (message.receiverId = :userId AND message.isDeletedForReceiver = false)',
        { userId: user.id },
      )
      .groupBy('message.conversationId')
      .getRawMany();

    const conversationIds = conversations.map((c) => c.message_conversationId);

    if (conversationIds.length === 0) {
      return [];
    }

    // Для каждого диалога получаем последнее сообщение и информацию о собеседнике
    const conversationDetails = await Promise.all(
      conversationIds.map(async (conversationId) => {
        // Получаем последнее сообщение в диалоге
        const lastMessage = await this.messagesRepository.findOne({
          where: { conversationId },
          relations: ['sender', 'receiver'],
          order: { createdAt: 'DESC' },
        });

        // Определяем собеседника
        const interlocutorId =
          lastMessage.senderId === user.id
            ? lastMessage.receiverId
            : lastMessage.senderId;

        const interlocutor = await this.usersRepository.findOne({
          where: { id: interlocutorId },
          select: ['id', 'username', 'email', 'profile'],
        });

        // Подсчитываем непрочитанные сообщения
        const unreadCount = await this.messagesRepository.count({
          where: {
            conversationId,
            receiverId: user.id,
            read: false,
            isDeletedForReceiver: false,
          },
        });

        return {
          conversationId,
          interlocutor,
          lastMessage: {
            id: lastMessage.id,
            content: lastMessage.content,
            type: lastMessage.type,
            createdAt: lastMessage.createdAt,
            senderId: lastMessage.senderId,
          },
          unreadCount,
          updatedAt: lastMessage.createdAt,
        };
      }),
    );

    // Сортируем по дате последнего сообщения
    return conversationDetails.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  async getConversationMessages(
    conversationId: string,
    user: User,
    page: number = 1,
    limit: number = 50,
  ): Promise<{
    messages: Message[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    // Проверяем что пользователь участник диалога
    const conversation = await this.messagesRepository.findOne({
      where: { conversationId },
      select: ['senderId', 'receiverId'],
    });

    if (!conversation) {
      throw new NotFoundException('Диалог не найден');
    }

    if (
      conversation.senderId !== user.id &&
      conversation.receiverId !== user.id
    ) {
      throw new ForbiddenException('Доступ к диалогу запрещен');
    }

    const query = this.messagesRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.receiver', 'receiver')
      .where('message.conversationId = :conversationId', { conversationId })
      .andWhere(
        '(message.senderId = :userId AND message.isDeletedForSender = false) OR (message.receiverId = :userId AND message.isDeletedForReceiver = false)',
        { userId: user.id },
      )
      .orderBy('message.createdAt', 'DESC');

    const [messages, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Помечаем полученные сообщения как прочитанные
    const unreadMessages = messages.filter(
      (m) => m.receiverId === user.id && !m.read,
    );

    if (unreadMessages.length > 0) {
      await this.markAsRead(unreadMessages.map((m) => m.id));
    }

    return {
      messages: messages.reverse(), // Возвращаем в хронологическом порядке
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getConversationWithUser(
    otherUserId: string,
    user: User,
    page: number = 1,
    limit: number = 50,
  ) {
    const conversationId = this.generateConversationId(user.id, otherUserId);

    // Проверяем существование собеседника
    const otherUser = await this.usersRepository.findOne({
      where: { id: otherUserId },
      select: ['id', 'username', 'email', 'profile'],
    });

    if (!otherUser) {
      throw new NotFoundException('Пользователь не найден');
    }

    const messages = await this.getConversationMessages(
      conversationId,
      user,
      page,
      limit,
    );

    return {
      interlocutor: otherUser,
      conversationId,
      ...messages,
    };
  }

  async markAsRead(messageIds: string[]): Promise<void> {
    await this.messagesRepository
      .createQueryBuilder()
      .update(Message)
      .set({
        read: true,
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('id IN (:...ids)', { ids: messageIds })
      .execute();
  }

  async markConversationAsRead(
    conversationId: string,
    user: User,
  ): Promise<void> {
    await this.messagesRepository
      .createQueryBuilder()
      .update(Message)
      .set({
        read: true,
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('conversationId = :conversationId', { conversationId })
      .andWhere('receiverId = :userId', { userId: user.id })
      .andWhere('read = false')
      .execute();
  }

  async deleteMessage(messageId: string, user: User): Promise<void> {
    const message = await this.messagesRepository.findOne({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Сообщение не найдено');
    }

    // Проверяем права доступа
    if (message.senderId !== user.id && message.receiverId !== user.id) {
      throw new ForbiddenException('Недостаточно прав для удаления сообщения');
    }

    // Помечаем сообщение как удаленное для отправителя или получателя
    if (message.senderId === user.id) {
      message.isDeletedForSender = true;
    } else {
      message.isDeletedForReceiver = true;
    }

    // Если сообщение удалено для обоих участников, удаляем полностью
    if (message.isDeletedForSender && message.isDeletedForReceiver) {
      await this.messagesRepository.remove(message);
    } else {
      await this.messagesRepository.save(message);
    }

    this.logger.log(
      `Сообщение #${messageId} удалено для пользователя ${user.username}`,
    );
  }

  async deleteConversation(conversationId: string, user: User): Promise<void> {
    // Помечаем все сообщения в диалоге как удаленные для пользователя
    await this.messagesRepository
      .createQueryBuilder()
      .update(Message)
      .set({
        isDeletedForSender: () =>
          'CASE WHEN senderId = :userId THEN true ELSE isDeletedForSender END',
        isDeletedForReceiver: () =>
          'CASE WHEN receiverId = :userId THEN true ELSE isDeletedForReceiver END',
      })
      .where('conversationId = :conversationId', { conversationId })
      .andWhere('(senderId = :userId OR receiverId = :userId)', {
        userId: user.id,
      })
      .setParameter('userId', user.id)
      .execute();

    // Удаляем сообщения, которые были удалены для обоих участников
    await this.messagesRepository
      .createQueryBuilder()
      .delete()
      .from(Message)
      .where('conversationId = :conversationId', { conversationId })
      .andWhere('isDeletedForSender = true AND isDeletedForReceiver = true')
      .execute();

    this.logger.log(
      `Диалог #${conversationId} удален для пользователя ${user.username}`,
    );
  }

  async searchMessages(
    user: User,
    search: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const query = this.messagesRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.receiver', 'receiver')
      .where('(message.content ILIKE :search)', { search: `%${search}%` })
      .andWhere(
        '(message.senderId = :userId AND message.isDeletedForSender = false) OR (message.receiverId = :userId AND message.isDeletedForReceiver = false)',
        { userId: user.id },
      )
      .orderBy('message.createdAt', 'DESC');

    const [messages, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      messages,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUnreadCount(user: User): Promise<number> {
    return this.messagesRepository.count({
      where: {
        receiverId: user.id,
        read: false,
        isDeletedForReceiver: false,
      },
    });
  }

  async getConversationUnreadCount(
    conversationId: string,
    user: User,
  ): Promise<number> {
    return this.messagesRepository.count({
      where: {
        conversationId,
        receiverId: user.id,
        read: false,
        isDeletedForReceiver: false,
      },
    });
  }

  async sendSystemMessage(
    receiverId: string,
    content: string,
    metadata?: Record<string, any>,
  ): Promise<Message> {
    // Находим системного пользователя (или создаем виртуального)
    const systemUser = await this.usersRepository.findOne({
      where: { username: 'system' },
    });

    if (!systemUser) {
      throw new Error('Системный пользователь не найден');
    }

    const receiver = await this.usersRepository.findOne({
      where: { id: receiverId },
    });

    if (!receiver) {
      throw new NotFoundException('Получатель не найден');
    }

    const conversationId = this.generateConversationId(
      systemUser.id,
      receiverId,
    );

    const message = this.messagesRepository.create({
      sender: systemUser,
      receiver,
      conversationId,
      type: MessageType.SYSTEM,
      content,
      metadata,
    });

    return this.messagesRepository.save(message);
  }

  async notifyAboutOrderUpdate(
    order: Order,
    updateType: string,
  ): Promise<void> {
    const buyerMessage = `Статус вашего заказа #${order.id} изменен на: ${updateType}`;
    const sellerMessage = `Статус заказа #${order.id} изменен на: ${updateType}`;

    await Promise.all([
      this.sendSystemMessage(order.buyerId, buyerMessage, {
        orderId: order.id,
      }),
      this.sendSystemMessage(order.sellerId, sellerMessage, {
        orderId: order.id,
      }),
    ]);
  }

  private generateConversationId(userId1: string, userId2: string): string {
    // Сортируем ID для создания уникального идентификатора диалога
    const ids = [userId1, userId2].sort();
    return `${ids[0]}_${ids[1]}`;
  }

  async getMessageById(messageId: string, user: User): Promise<Message> {
    const message = await this.messagesRepository.findOne({
      where: { id: messageId },
      relations: ['sender', 'receiver'],
    });

    if (!message) {
      throw new NotFoundException('Сообщение не найдено');
    }

    // Проверяем права доступа
    if (message.senderId !== user.id && message.receiverId !== user.id) {
      throw new ForbiddenException('Доступ к сообщению запрещен');
    }

    return message;
  }

  async getOnlineStatus(userIds: string[]): Promise<Record<string, boolean>> {
    // Здесь можно реализовать проверку онлайн-статуса через WebSocket
    // Пока возвращаем заглушку
    const status: Record<string, boolean> = {};

    for (const userId of userIds) {
      // Проверяем был ли пользователь активен в последние 5 минут
      const user = await this.usersRepository.findOne({
        where: { id: userId },
        select: ['lastLogin'],
      });

      if (user && user.lastLogin) {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        status[userId] = user.lastLogin > fiveMinutesAgo;
      } else {
        status[userId] = false;
      }
    }

    return status;
  }
}
