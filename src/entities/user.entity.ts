import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/enums/role.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  username: string;

  @Column({ unique: true })
  @Index()
  email: string;

  @Column()
  @Exclude()
  password: string;

  @Column({
    type: 'enum',
    enum: Role,
    default: Role.USER,
  })
  role: Role;

  // Профиль пользователя
  @Column('jsonb', { default: {} })
  profile: {
    avatar?: string;
    bio?: string;
    phone?: string;
    country?: string;
    city?: string;
    fullName?: string;
  };

  @Column('jsonb', { default: {} })
  stats: {
    rating: number;
    totalSales: number;
    totalPurchases: number;
    positiveReviews: number;
    totalReviews: number;
  };

  @Column('jsonb', { default: {} })
  verification: {
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    isIdentityVerified: boolean;
    twoFactorEnabled: boolean;
  };

  @Column('jsonb', { default: {} })
  wallet: {
    balance: number;
    totalSpent: number;
    totalEarned: number;
  };

  @Column('simple-array', { nullable: true })
  favoriteListings: string[];

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  lastLogin: Date;

  @Column({ nullable: true })
  @Exclude()
  refreshToken: string;

  @OneToMany('Listing', 'seller')
  listings: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany('Order', 'buyer')
  purchases: any;

  @OneToMany('Order', 'seller')
  sales: any;

  @OneToMany('Review', 'reviewer')
  givenReviews: any;

  @OneToMany('Review', 'reviewee')
  receivedReviews: any;

  @OneToMany('Message', 'sender')
  sentMessages: any;

  @OneToMany('Message', 'receiver')
  receivedMessages: any;

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password) {
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
      this.password = await bcrypt.hash(this.password, saltRounds);
    }
  }

  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }
}
