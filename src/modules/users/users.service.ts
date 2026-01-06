import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../../entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { Role } from '../../common/enums/role.enum';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findAll(
    page: number = 1,
    limit: number = 10,
    search?: string,
    role?: Role,
  ): Promise<{
    users: User[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query = this.usersRepository.createQueryBuilder('user');

    if (search) {
      query.where('(user.username ILIKE :search OR user.email ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    if (role) {
      query.andWhere('user.role = :role', { role });
    }

    const [users, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('user.createdAt', 'DESC')
      .getManyAndCount();

    return {
      users,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    return user;
  }

  async findByUsername(username: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { username },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    return user;
  }

  async findByEmail(email: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    return user;
  }

  async update(
    userId: string,
    updateUserDto: UpdateUserDto,
    currentUser: User,
  ): Promise<User> {
    const user = await this.findById(userId);

    // Проверка прав доступа
    if (currentUser.id !== user.id && currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Недостаточно прав для редактирования профиля',
      );
    }

    // Проверка уникальности username и email
    if (updateUserDto.username && updateUserDto.username !== user.username) {
      const existingUser = await this.usersRepository.findOne({
        where: { username: updateUserDto.username },
      });
      if (existingUser) {
        throw new BadRequestException('Имя пользователя уже занято');
      }
    }

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.usersRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (existingUser) {
        throw new BadRequestException('Email уже занят');
      }
    }

    // Обновляем профиль
    if (
      updateUserDto.avatar ||
      updateUserDto.bio ||
      updateUserDto.country ||
      updateUserDto.city
    ) {
      user.profile = {
        ...user.profile,
        avatar: updateUserDto.avatar ?? user.profile.avatar,
        bio: updateUserDto.bio ?? user.profile.bio,
        country: updateUserDto.country ?? user.profile.country,
        city: updateUserDto.city ?? user.profile.city,
      };
    }

    // Обновляем основные поля
    if (updateUserDto.username) user.username = updateUserDto.username;
    if (updateUserDto.email) user.email = updateUserDto.email;

    await this.usersRepository.save(user);

    this.logger.log(`Пользователь ${user.email} обновлен`);
    return user;
  }

  async updateStats(
    userId: string,
    statsData: Partial<User['stats']>,
  ): Promise<User> {
    const user = await this.findById(userId);

    user.stats = { ...user.stats, ...statsData };
    await this.usersRepository.save(user);

    return user;
  }

  async addToFavorites(userId: string, listingId: string): Promise<User> {
    const user = await this.findById(userId);

    if (!user.favoriteListings) {
      user.favoriteListings = [];
    }

    if (!user.favoriteListings.includes(listingId)) {
      user.favoriteListings.push(listingId);
    }

    await this.usersRepository.save(user);
    return user;
  }

  async removeFromFavorites(userId: string, listingId: string): Promise<User> {
    const user = await this.findById(userId);

    if (user.favoriteListings) {
      user.favoriteListings = user.favoriteListings.filter(
        (id) => id !== listingId,
      );
    }

    await this.usersRepository.save(user);
    return user;
  }

  async getFavorites(userId: string): Promise<string[]> {
    const user = await this.findById(userId);
    return user.favoriteListings || [];
  }

  async changeRole(userId: string, role: Role, adminUser: User): Promise<User> {
    if (adminUser.role !== Role.ADMIN) {
      throw new ForbiddenException('Недостаточно прав для изменения роли');
    }

    const user = await this.findById(userId);
    user.role = role;
    await this.usersRepository.save(user);

    this.logger.log(`Роль пользователя ${user.email} изменена на ${role}`);
    return user;
  }

  async toggleActive(userId: string, adminUser: User): Promise<User> {
    if (adminUser.role !== Role.ADMIN) {
      throw new ForbiddenException(
        'Недостаточно прав для блокировки пользователя',
      );
    }

    const user = await this.findById(userId);
    user.isActive = !user.isActive;
    await this.usersRepository.save(user);

    this.logger.log(
      `Пользователь ${user.email} ${user.isActive ? 'разблокирован' : 'заблокирован'}`,
    );
    return user;
  }

  async delete(userId: string, currentUser: User): Promise<void> {
    const user = await this.findById(userId);

    // Проверка прав доступа
    if (currentUser.id !== user.id && currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('Недостаточно прав для удаления профиля');
    }

    // Для безопасности, помечаем как неактивного вместо удаления
    user.isActive = false;
    user.email = `deleted_${Date.now()}_${user.email}`;
    user.username = `deleted_${Date.now()}_${user.username}`;
    await this.usersRepository.save(user);

    this.logger.log(`Пользователь ${userId} деактивирован`);
  }

  async searchUsers(query: string, limit: number = 10): Promise<User[]> {
    return this.usersRepository
      .createQueryBuilder('user')
      .where('user.username ILIKE :query', { query: `%${query}%` })
      .orWhere('user.email ILIKE :query', { query: `%${query}%` })
      .andWhere('user.isActive = true')
      .take(limit)
      .getMany();
  }

  async getUserStats(userId: string) {
    const user = await this.findById(userId);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      profile: user.profile,
      stats: user.stats,
      wallet: user.wallet,
      verification: user.verification,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    };
  }
}
