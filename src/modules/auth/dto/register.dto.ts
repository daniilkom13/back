import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email пользователя',
  })
  @IsEmail({}, { message: 'Неверный формат email' })
  email: string;

  @ApiProperty({
    example: 'john_doe',
    description: 'Имя пользователя (3-30 символов, только буквы, цифры, ._-)',
  })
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
  username: string;

  @ApiProperty({
    example: 'Password123!',
    description:
      'Пароль (минимум 8 символов, заглавная, строчная, цифра, спецсимвол)',
  })
  @IsString()
  @MinLength(8, { message: 'Пароль должен содержать минимум 8 символов' })
  @MaxLength(50, { message: 'Пароль не должен превышать 50 символов' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Пароль должен содержать хотя бы одну заглавную букву, одну строчную букву, одну цифру и один специальный символ',
  })
  password: string;
}
