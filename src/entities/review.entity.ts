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

@Entity('reviews')
@Index(['reviewerId', 'revieweeId'])
@Index(['orderId'])
@Index(['listingId'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('User', 'givenReviews')
  @JoinColumn({ name: 'reviewerId' })
  reviewer: any;

  @Column()
  reviewerId: string;

  @ManyToOne('User', 'receivedReviews')
  @JoinColumn({ name: 'revieweeId' })
  reviewee: any;

  @Column()
  revieweeId: string;

  @ManyToOne('Listing', 'reviews', { nullable: true })
  @JoinColumn({ name: 'listingId' })
  listing: any;

  @Column({ nullable: true })
  listingId: string;

  @ManyToOne('Order', 'id', { nullable: true })
  @JoinColumn({ name: 'orderId' })
  order: any;

  @Column({ nullable: true })
  orderId: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'text' })
  comment: string;

  @Column('simple-array', { nullable: true })
  tags: string[];

  @Column({ default: false })
  isVerified: boolean; // Отзыв от реальной покупки

  @Column({ default: false })
  isEdited: boolean;

  @Column({ nullable: true })
  editedAt: Date;

  @Column({ default: 0 })
  helpfulCount: number;

  @Column({ default: 0 })
  reportCount: number;

  @Column({ default: true })
  isActive: boolean;

  @Column('jsonb', { default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
