import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  IsNumber,
  IsEnum,
  IsArray,
  Min,
  Max,
  IsUUID,
} from 'class-validator';
import {
  ListingStatus,
  DeliveryType,
} from '../../../common/enums/listing-status.enum';

export class UpdateListingDto {
  @ApiProperty({
    required: false,
    example: 'Обновленное название аккаунта CS2',
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(100)
  title?: string;

  @ApiProperty({ required: false, example: 'Обновленное описание аккаунта...' })
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(5000)
  description?: string;

  @ApiProperty({
    required: false,
    example: '550f8b0a-5c1a-4f9d-8c8a-7c6d5b4a3e2f',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ required: false, example: 4500 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  price?: number;

  @ApiProperty({ required: false, example: 5000 })
  @IsOptional()
  @IsNumber()
  originalPrice?: number;

  @ApiProperty({ required: false, enum: DeliveryType })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType;

  @ApiProperty({ required: false, enum: ListingStatus })
  @IsOptional()
  @IsEnum(ListingStatus)
  status?: ListingStatus;

  @ApiProperty({ required: false, example: 2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiProperty({ required: false })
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

  @ApiProperty({ required: false })
  @IsOptional()
  media?: {
    images?: string[];
    videos?: string[];
  };

  @ApiProperty({ required: false })
  @IsOptional()
  features?: {
    isVerified?: boolean;
    hasWarranty?: boolean;
    warrantyDays?: number;
    instantDelivery?: boolean;
  };

  @ApiProperty({ required: false, example: true })
  @IsOptional()
  isFeatured?: boolean;
}
