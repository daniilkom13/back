import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
// import { LocalStrategy } from './strategies/local.strategy';
import { User } from '../../entities/user.entity';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([User]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        // Получаем значение из конфига и гарантируем что это число
        let expiresIn = configService.get<string | number>(
          'JWT_EXPIRES_IN',
          900,
        );

        // Если это строка, пробуем преобразовать в число
        if (typeof expiresIn === 'string') {
          expiresIn = parseInt(expiresIn, 10);
          // Если преобразование не удалось, используем значение по умолчанию
          if (isNaN(expiresIn)) {
            expiresIn = 900;
          }
        }

        return {
          secret: configService.get<string>('JWT_SECRET'),
          signOptions: {
            expiresIn, // Теперь точно число
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
