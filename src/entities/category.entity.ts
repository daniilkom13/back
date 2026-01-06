import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ unique: true })
  @Index()
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ nullable: true })
  icon: string;

  @Column({ default: '#667eea' })
  color: string;

  @Column({ type: 'text', nullable: true })
  gradient: string;

  @Column({ default: 0 })
  listingCount: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  totalSales: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  sortOrder: number;

  @Column('jsonb', { default: {} })
  rules: {
    requiresVerification: boolean;
    minAccountAge: number;
    allowedGames: string[];
  };

  @OneToMany('Listing', 'category')
  listings: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
