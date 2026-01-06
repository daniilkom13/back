import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { User } from '../../entities/user.entity';
import { Tokens, JwtPayload } from './interfaces/tokens.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<Tokens> {
    this.logger.log(`Регистрация нового пользователя: ${registerDto.email}`);

    const existingUser = await this.usersRepository.findOne({
      where: [{ email: registerDto.email }, { username: registerDto.username }],
    });

    if (existingUser) {
      this.logger.warn(
        `Попытка регистрации существующего пользователя: ${registerDto.email}`,
      );
      throw new ConflictException(
        'Пользователь с таким email или именем уже существует',
      );
    }

    const user = this.usersRepository.create(registerDto);
    await this.usersRepository.save(user);

    this.logger.log(`Пользователь ${user.email} успешно зарегистрирован`);

    const tokens = await this.generateTokens(user);

    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async login(loginDto: LoginDto): Promise<Tokens> {
    this.logger.log(`Попытка входа: ${loginDto.email}`);

    const user = await this.usersRepository.findOne({
      where: [{ email: loginDto.email }, { username: loginDto.email }],
    });

    if (!user) {
      this.logger.warn(`Пользователь не найден: ${loginDto.email}`);
      throw new UnauthorizedException('Неверные учетные данные');
    }

    const isPasswordValid = await user.validatePassword(loginDto.password);
    if (!isPasswordValid) {
      this.logger.warn(`Неверный пароль для пользователя: ${user.email}`);
      throw new UnauthorizedException('Неверные учетные данные');
    }

    if (!user.isActive) {
      this.logger.warn(
        `Попытка входа в заблокированный аккаунт: ${user.email}`,
      );
      throw new UnauthorizedException('Аккаунт заблокирован');
    }

    user.lastLogin = new Date();
    await this.usersRepository.save(user);

    this.logger.log(`Успешный вход пользователя: ${user.email}`);

    const tokens = await this.generateTokens(user);

    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await this.usersRepository.update(userId, { refreshToken: null } as any);
    this.logger.log(`Пользователь ${userId} вышел из системы`);
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto): Promise<Tokens> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(
        refreshTokenDto.refreshToken,
        {
          secret:
            this.configService.get<string>('JWT_REFRESH_SECRET') ||
            'default-refresh-secret',
        },
      );

      const user = await this.usersRepository.findOne({
        where: { id: payload.sub },
      });

      if (!user || user.refreshToken !== refreshTokenDto.refreshToken) {
        throw new UnauthorizedException('Недействительный refresh токен');
      }

      const tokens = await this.generateTokens(user);
      await this.updateRefreshToken(user.id, tokens.refreshToken);

      this.logger.log(`Токены обновлены для пользователя: ${user.email}`);

      return tokens;
    } catch (error) {
      this.logger.error('Ошибка обновления токенов:', error.message);
      throw new UnauthorizedException('Недействительный refresh токен');
    }
  }

  async validateUser(userId: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { id: userId },
    });
  }

  async findUserByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new BadRequestException('Пользователь не найден');
    }

    const isValid = await user.validatePassword(oldPassword);
    if (!isValid) {
      throw new UnauthorizedException('Неверный текущий пароль');
    }

    user.password = newPassword;
    await this.usersRepository.save(user);

    this.logger.log(`Пароль изменен для пользователя: ${user.email}`);
  }

  async verifyEmail(userId: string): Promise<void> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new BadRequestException('Пользователь не найден');
    }

    user.verification = {
      ...user.verification,
      isEmailVerified: true,
    };

    await this.usersRepository.save(user);

    this.logger.log(`Email верифицирован для пользователя: ${user.email}`);
  }

  private async generateTokens(user: User): Promise<Tokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret:
          this.configService.get<string>('JWT_REFRESH_SECRET') ||
          'default-refresh-secret',
        expiresIn: this.parseJwtExpiresIn(
          this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
        ),
      }),
    ]);

    const expiresIn = this.parseJwtExpiresIn(
      this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
    );

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  private async updateRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    await this.usersRepository.update(userId, { refreshToken } as any);
  }

  private parseJwtExpiresIn(expiresIn: string): number {
    const unit = expiresIn.slice(-1);
    const value = parseInt(expiresIn.slice(0, -1), 10);

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 60 * 60 * 24;
      default:
        return 15 * 60;
    }
  }
}
