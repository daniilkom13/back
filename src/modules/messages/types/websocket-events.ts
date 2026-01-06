export interface WebSocketEvents {
  // Клиент -> Сервер
  send_message: {
    receiverId: string;
    content: string;
    type?: string;
    listingId?: string;
    orderId?: string;
  };

  join_conversation: {
    conversationId: string;
  };

  leave_conversation: {
    conversationId: string;
  };

  mark_as_read: {
    messageIds: string[];
    conversationId: string;
  };

  typing: {
    conversationId: string;
    isTyping: boolean;
  };

  get_online_status: {
    userIds: string[];
  };

  // Сервер -> Клиент
  new_message: {
    id: string;
    senderId: string;
    receiverId: string;
    content: string;
    type: string;
    createdAt: Date;
  };

  message_sent: {
    id: string;
    content: string;
    createdAt: Date;
  };

  messages_read: {
    conversationId: string;
    messageIds: string[];
    readBy: string;
  };

  user_typing: {
    conversationId: string;
    userId: string;
    isTyping: boolean;
  };

  user_status_changed: {
    userId: string;
    isOnline: boolean;
  };

  online_contacts: string[];

  online_status: Record<string, boolean>;

  conversation_updated: {
    conversationId: string;
    message: any;
  };

  joined_conversation: {
    conversationId: string;
  };

  left_conversation: {
    conversationId: string;
  };

  notification: {
    type: string;
    title: string;
    message: string;
    data?: any;
  };

  error: {
    message: string;
  };
}
