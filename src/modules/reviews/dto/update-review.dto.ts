import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class UpdateReviewDto {
  @ApiProperty({ required: false, example: 4 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiProperty({ required: false, example: 'Обновленный отзыв...' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiProperty({ required: false, example: ['Хорошая поддержка'] })
  @IsOptional()
  @IsString({ each: true })
  tags?: string[];
}
