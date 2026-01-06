import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'ID заказа',
  })
  @IsUUID()
  @IsNotEmpty({ message: 'ID заказа обязательно' })
  orderId: string;

  @ApiProperty({
    example: 5,
    description: 'Рейтинг (1-5)',
    minimum: 1,
    maximum: 5,
  })
  @IsNumber()
  @Min(1, { message: 'Рейтинг должен быть не менее 1' })
  @Max(5, { message: 'Рейтинг должен быть не более 5' })
  rating: number;

  @ApiProperty({
    example: 'Отличный продавец, все быстро и качественно!',
    description: 'Текст отзыва',
  })
  @IsString()
  @IsNotEmpty({ message: 'Текст отзыва обязателен' })
  comment: string;

  @ApiProperty({
    required: false,
    example: ['Быстрая доставка', 'Качественный товар'],
  })
  @IsOptional()
  @IsString({ each: true })
  tags?: string[];
}
