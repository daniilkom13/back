import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsNumber,
  Min,
  IsEnum,
  IsArray,
  IsString,
} from 'class-validator';
import { ListingStatus } from '../../../common/enums/listing-status.enum';
import { Transform } from 'class-transformer';

export class FilterListingDto {
  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, example: 20 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  limit?: number = 20;

  @ApiProperty({ required: false, example: 'CS2' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    required: false,
    example: '550f8b0a-5c1a-4f9d-8c8a-7c6d5b4a3e2f',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({
    required: false,
    example: '550f8b0a-5c1a-4f9d-8c8a-7c6d5b4a3e2f',
  })
  @IsOptional()
  @IsString()
  sellerId?: string;

  @ApiProperty({
    required: false,
    enum: ListingStatus,
    example: ListingStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(ListingStatus)
  status?: ListingStatus;

  @ApiProperty({ required: false, example: 100 })
  @IsOptional()
  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  minPrice?: number;

  @ApiProperty({ required: false, example: 10000 })
  @IsOptional()
  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  maxPrice?: number;

  @ApiProperty({ required: false, example: ['Steam', 'Epic Games'] })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? [value] : value))
  @IsArray()
  games?: string[];

  @ApiProperty({ required: false, example: ['Europe', 'North America'] })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? [value] : value))
  @IsArray()
  regions?: string[];

  @ApiProperty({ required: false, example: 'price_asc' })
  @IsOptional()
  @IsString()
  sortBy?: 'created_desc' | 'price_asc' | 'price_desc' | 'popular' =
    'created_desc';

  @ApiProperty({ required: false, example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  onlyVerified?: boolean;

  @ApiProperty({ required: false, example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  onlyFeatured?: boolean;
}
