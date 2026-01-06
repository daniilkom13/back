// account-data.entity.ts
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from './order.entity';

@Entity('account_data')
export class AccountData {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderId: string;

  @OneToOne(() => Order, (order) => order.accountData)
  @JoinColumn({ name: 'orderId' })
  order: Order;

  // Основные данные
  @Column({ nullable: true })
  login: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  // Зашифрованные данные (используют ключ покупателя)
  @Column({ type: 'text', nullable: true })
  encryptedPassword: string;

  @Column({ type: 'text', nullable: true })
  encryptedTwoFactorSecret: string;

  @Column({ type: 'jsonb', nullable: true })
  encryptedRecoveryCodes: string[];

  // Дополнительная информация
  @Column({ type: 'text', nullable: true })
  additionalInfo: string; // Инструкции, заметки

  @Column({ type: 'text', nullable: true })
  changePasswordInstructions: string; // Как сменить пароль

  // Статус и аудит
  @Column({ default: false })
  isDelivered: boolean;

  @Column({ nullable: true })
  deliveredAt: Date;

  @Column({ default: false })
  isViewed: boolean;

  @Column({ nullable: true })
  viewedAt: Date;

  @Column({ default: false })
  isPasswordChanged: boolean;

  @Column({ nullable: true })
  passwordChangedAt: Date;

  // Безопасность
  @Column({ nullable: true })
  encryptionKeyId: string; // ID ключа шифрования

  @Column({ default: 0 })
  accessAttempts: number;

  @Column({ nullable: true })
  lastAccessAt: Date;

  @Column('jsonb', { default: {} })
  accessLog: Array<{
    timestamp: Date;
    action: 'view' | 'copy' | 'download';
    ip?: string;
    userAgent?: string;
  }>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
