import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsNumber,
  IsOptional,
  IsEnum,
  IsArray,
  Min,
  Max,
  IsUUID,
} from 'class-validator';
import { DeliveryType } from '../../../common/enums/listing-status.enum';

export class CreateListingDto {
  @ApiProperty({
    example: 'Аккаунт Steam CS2 Global Elite',
    description: 'Название объявления',
  })
  @IsString()
  @IsNotEmpty({ message: 'Название обязательно' })
  @MinLength(5, { message: 'Название должно содержать минимум 5 символов' })
  @MaxLength(100, { message: 'Название не должно превышать 100 символов' })
  title: string;

  @ApiProperty({
    example:
      'Аккаунт с рангом Global Elite, 1000+ часов, все операции подтверждены',
    description: 'Описание объявления',
  })
  @IsString()
  @IsNotEmpty({ message: 'Описание обязательно' })
  @MinLength(20, { message: 'Описание должно содержать минимум 20 символов' })
  @MaxLength(5000, { message: 'Описание не должно превышать 5000 символов' })
  description: string;

  @ApiProperty({
    example: '550f8b0a-5c1a-4f9d-8c8a-7c6d5b4a3e2f',
    description: 'ID категории',
  })
  @IsUUID()
  @IsNotEmpty({ message: 'Категория обязательна' })
  categoryId: string;

  @ApiProperty({ example: 5000, description: 'Цена' })
  @IsNumber()
  @Min(1, { message: 'Цена должна быть не менее 1' })
  @Max(1000000, { message: 'Цена не должна превышать 1 000 000' })
  price: number;

  @ApiProperty({
    required: false,
    example: 6000,
    description: 'Оригинальная цена (для отображения скидки)',
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  originalPrice?: number;

  @ApiProperty({
    enum: DeliveryType,
    example: DeliveryType.MANUAL,
    description: 'Тип доставки',
  })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiProperty({ example: 1, description: 'Количество товара в наличии' })
  @IsNumber()
  @Min(1, { message: 'Количество должно быть не менее 1' })
  stock: number;

  @ApiProperty({
    required: false,
    description: 'Детали аккаунта',
    example: {
      game: 'CS2',
      rank: 'Global Elite',
      level: 40,
      hours: 1000,
      region: 'Europe',
      server: 'EU West',
      skins: ['Dragon Lore', 'Fire Serpent'],
      items: ['Karambit', 'M9 Bayonet'],
    },
  })
  @IsOptional()
  details?: {
    game?: string;
    rank?: string;
    level?: number;
    hours?: number;
    region?: string;
    server?: string;
    skins?: string[];
    items?: string[];
  };

  @ApiProperty({
    required: false,
    description: 'Медиа файлы',
    example: {
      images: ['image1.jpg', 'image2.jpg'],
      videos: [],
    },
  })
  @IsOptional()
  media?: {
    images?: string[];
    videos?: string[];
  };

  @ApiProperty({
    required: false,
    description: 'Особенности',
    example: {
      isVerified: true,
      hasWarranty: true,
      warrantyDays: 30,
      instantDelivery: false,
    },
  })
  @IsOptional()
  features?: {
    isVerified?: boolean;
    hasWarranty?: boolean;
    warrantyDays?: number;
    instantDelivery?: boolean;
  };

  @ApiProperty({
    description: 'Тип доставки данных',
    enum: ['after_payment', 'immediate'],
    default: 'after_payment',
  })
  @IsEnum(['after_payment', 'immediate'])
  deliveryType: 'after_payment' | 'immediate' = 'after_payment';

  @ApiProperty({
    description: 'Зашифрованные данные аккаунта (для immediate delivery)',
    required: false,
  })
  @IsString()
  @IsOptional()
  @IsJSON()
  accountData?: string;

  @ApiProperty({
    description: 'Требовать верификацию покупателя',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  requireBuyerVerification?: boolean = false;
}
