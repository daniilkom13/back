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

export enum OrderStatus {
  PENDING = 'pending', // Ожидание оплаты
  PROCESSING = 'processing', // В обработке
  COMPLETED = 'completed', // Завершен
  CANCELLED = 'cancelled', // Отменен
  REFUNDED = 'refunded', // Возврат средств
  DISPUTED = 'disputed', // Спор
}

@Entity('orders')
@Index(['buyerId', 'status'])
@Index(['sellerId', 'status'])
@Index(['listingId', 'status'])
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('User', 'purchases')
  @JoinColumn({ name: 'buyerId' })
  buyer: any;

  @Column()
  buyerId: string;

  @ManyToOne('User', 'sales')
  @JoinColumn({ name: 'sellerId' })
  seller: any;

  @Column()
  sellerId: string;

  @ManyToOne('Listing', 'orders')
  @JoinColumn({ name: 'listingId' })
  listing: any;

  @Column()
  listingId: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: number;

  @Column({ default: 1 })
  quantity: number;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @Column({ nullable: true, type: 'text' })
  accountData: string; // Данные аккаунта после продажи

  @Column({ nullable: true, type: 'text' })
  notes: string; // Примечания покупателя

  @Column({ nullable: true })
  completedAt: Date;

  @Column({ nullable: true })
  cancelledAt: Date;

  @Column({ nullable: true })
  refundedAt: Date;

  @Column('jsonb', { default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
