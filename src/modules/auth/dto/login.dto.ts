import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'user@example.com или john_doe',
    description: 'Email или имя пользователя',
  })
  @IsString({ message: 'Email или имя пользователя обязательны' })
  email: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Пароль',
  })
  @IsString({ message: 'Пароль обязателен' })
  @MinLength(8, { message: 'Пароль должен содержать минимум 8 символов' })
  password: string;
}
