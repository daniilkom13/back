import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsOptional,
  IsUrl,
  IsArray,
  Matches,
  IsNumber,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Steam', description: 'Название категории' })
  @IsString()
  @IsNotEmpty({ message: 'Название категории обязательно' })
  @MinLength(2, {
    message: 'Название категории должно содержать минимум 2 символа',
  })
  @MaxLength(50, {
    message: 'Название категории не должно превышать 50 символов',
  })
  name: string;

  @ApiProperty({ example: 'steam-accounts', description: 'URL-слаг категории' })
  @IsString()
  @IsNotEmpty({ message: 'Слаг категории обязателен' })
  @MinLength(2, { message: 'Слаг должен содержать минимум 2 символа' })
  @MaxLength(50, { message: 'Слаг не должен превышать 50 символов' })
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Слаг может содержать только строчные буквы, цифры и дефисы',
  })
  slug: string;

  @ApiProperty({
    required: false,
    example: 'Аккаунты Steam с играми и скинами',
    description: 'Описание категории',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Описание не должно превышать 500 символов' })
  description?: string;

  @ApiProperty({
    required: false,
    example: 'fab fa-steam',
    description: 'Иконка FontAwesome',
  })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiProperty({
    required: false,
    example: '#667eea',
    description: 'Цвет категории в HEX формате',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'Неверный формат цвета',
  })
  color?: string;

  @ApiProperty({
    required: false,
    example: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    description: 'CSS градиент для фона',
  })
  @IsOptional()
  @IsString()
  gradient?: string;

  @ApiProperty({
    required: false,
    example: 0,
    description: 'Порядок сортировки',
  })
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiProperty({
    required: false,
    description: 'Правила для категории',
    example: {
      requiresVerification: true,
      minAccountAge: 30,
      allowedGames: ['CS2', 'Dota 2', 'PUBG'],
    },
  })
  @IsOptional()
  rules?: {
    requiresVerification?: boolean;
    minAccountAge?: number;
    allowedGames?: string[];
  };
}
