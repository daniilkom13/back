import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  IsNumber,
  IsBoolean,
} from 'class-validator';

export class UpdateCategoryDto {
  @ApiProperty({ required: false, example: 'Steam Accounts' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name?: string;

  @ApiProperty({ required: false, example: 'steam-accounts-updated' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  @Matches(/^[a-z0-9-]+$/)
  slug?: string;

  @ApiProperty({
    required: false,
    example: 'Обновленное описание Steam аккаунтов',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ required: false, example: 'fab fa-steam-square' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiProperty({ required: false, example: '#4a6ee0' })
  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  color?: string;

  @ApiProperty({
    required: false,
    example: 'linear-gradient(135deg, #4a6ee0 0%, #8a4dbf 100%)',
  })
  @IsOptional()
  @IsString()
  gradient?: string;

  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiProperty({ required: false, example: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    required: false,
    example: {
      requiresVerification: false,
      minAccountAge: 15,
      allowedGames: ['CS2', 'Dota 2'],
    },
  })
  @IsOptional()
  rules?: {
    requiresVerification?: boolean;
    minAccountAge?: number;
    allowedGames?: string[];
  };
}
