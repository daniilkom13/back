import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
  IsUrl,
} from 'class-validator';

export class UpdateUserDto {
  @ApiProperty({ required: false, example: 'newuser@example.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Неверный формат email' })
  email?: string;

  @ApiProperty({ required: false, example: 'new_username' })
  @IsOptional()
  @IsString()
  @MinLength(3, {
    message: 'Имя пользователя должно содержать минимум 3 символа',
  })
  @MaxLength(30, {
    message: 'Имя пользователя не должно превышать 30 символов',
  })
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message:
      'Имя пользователя может содержать только буквы, цифры, точку, подчеркивание и дефис',
  })
  username?: string;

  @ApiProperty({ required: false, example: 'https://example.com/avatar.jpg' })
  @IsOptional()
  @IsUrl({}, { message: 'Неверный URL аватара' })
  avatar?: string;

  @ApiProperty({
    required: false,
    example: 'Краткая информация о пользователе',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiProperty({ required: false, example: 'Россия' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiProperty({ required: false, example: 'Москва' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;
}
