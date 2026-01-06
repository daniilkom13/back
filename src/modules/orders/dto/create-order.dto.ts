import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  IsOptional,
} from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'ID объявления',
  })
  @IsUUID()
  @IsNotEmpty({ message: 'ID объявления обязательно' })
  listingId: string;

  @ApiProperty({ example: 1, description: 'Количество товара' })
  @IsNumber()
  @Min(1, { message: 'Количество должно быть не менее 1' })
  quantity: number = 1;

  @ApiProperty({
    required: false,
    example: 'Дополнительные пожелания к покупке',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
