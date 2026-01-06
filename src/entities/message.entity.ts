import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  SYSTEM = 'system',
}

@Entity('messages')
@Index(['senderId', 'receiverId'])
@Index(['conversationId', 'createdAt'])
@Index(['read', 'createdAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('User', 'sentMessages')
  @JoinColumn({ name: 'senderId' })
  sender: any;

  @Column()
  senderId: string;

  @ManyToOne('User', 'receivedMessages')
  @JoinColumn({ name: 'receiverId' })
  receiver: any;

  @Column()
  receiverId: string;

  @Column({ nullable: true })
  conversationId: string; // Идентификатор диалога senderId_receiverId (отсортированные)

  @Column({
    type: 'enum',
    enum: MessageType,
    default: MessageType.TEXT,
  })
  type: MessageType;

  @Column({ type: 'text' })
  content: string;

  @Column({ default: false })
  read: boolean;

  @Column({ nullable: true })
  readAt: Date;

  @Column({ nullable: true })
  listingId: string;

  @Column({ nullable: true })
  orderId: string;

  @Column({ default: false })
  isDeletedForSender: boolean;

  @Column({ default: false })
  isDeletedForReceiver: boolean;

  @Column('jsonb', { default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
