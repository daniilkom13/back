import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import {
  ListingStatus,
  DeliveryType,
} from '../common/enums/listing-status.enum';

@Entity('listings')
@Index(['status', 'createdAt'])
@Index(['categoryId', 'status'])
@Index(['sellerId', 'status'])
@Index(['title', 'description'], { fulltext: true })
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @ManyToOne('Category', 'listings')
  @JoinColumn({ name: 'categoryId' })
  category: any;

  @Column()
  categoryId: string;

  @ManyToOne('User', 'listings')
  @JoinColumn({ name: 'sellerId' })
  seller: any;

  @Column()
  sellerId: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  originalPrice: number;

  @Column({
    type: 'enum',
    enum: ListingStatus,
    default: ListingStatus.DRAFT,
  })
  status: ListingStatus;

  @Column({
    type: 'enum',
    enum: DeliveryType,
    default: DeliveryType.MANUAL,
  })
  deliveryType: DeliveryType;

  @Column({ default: 1 })
  stock: number;

  @Column({ default: 0 })
  soldCount: number;

  @Column({ default: 0 })
  views: number;

  @Column({ default: 0 })
  favorites: number;

  @Column('jsonb', { default: {} })
  details: {
    game?: string;
    rank?: string;
    level?: number;
    hours?: number;
    region?: string;
    server?: string;
    skins?: string[];
    items?: string[];
    features?: string[];
  };

  @Column('jsonb', { default: {} })
  media: {
    images: string[];
    videos: string[];
  };

  @Column('jsonb', { default: {} })
  features: {
    isVerified: boolean;
    hasWarranty: boolean;
    warrantyDays: number;
    instantDelivery: boolean;
  };

  @Column({ nullable: true })
  expiresAt: Date;

  @Column({ default: false })
  isFeatured: boolean;

  @Column('decimal', { precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ default: 0 })
  reviewCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
