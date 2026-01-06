import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from '../../entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
  ) {}

  async findAll(
    page: number = 1,
    limit: number = 20,
    activeOnly: boolean = true,
  ): Promise<{
    categories: Category[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query = this.categoriesRepository.createQueryBuilder('category');

    if (activeOnly) {
      query.where('category.isActive = :active', { active: true });
    }

    const [categories, total] = await query
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('category.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      categories,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<Category> {
    const category = await this.categoriesRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    return category;
  }

  async findBySlug(slug: string): Promise<Category> {
    const category = await this.categoriesRepository.findOne({
      where: { slug },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    return category;
  }

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    // Проверяем уникальность имени и слага
    const existingByName = await this.categoriesRepository.findOne({
      where: { name: createCategoryDto.name },
    });

    if (existingByName) {
      throw new ConflictException('Категория с таким именем уже существует');
    }

    const existingBySlug = await this.categoriesRepository.findOne({
      where: { slug: createCategoryDto.slug },
    });

    if (existingBySlug) {
      throw new ConflictException('Категория с таким слагом уже существует');
    }

    const category = this.categoriesRepository.create(createCategoryDto);
    await this.categoriesRepository.save(category);

    this.logger.log(`Создана категория: ${category.name}`);
    return category;
  }

  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    const category = await this.findById(id);

    // Проверяем уникальность если меняется имя или слаг
    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      const existing = await this.categoriesRepository.findOne({
        where: { name: updateCategoryDto.name },
      });
      if (existing) {
        throw new ConflictException('Категория с таким именем уже существует');
      }
    }

    if (updateCategoryDto.slug && updateCategoryDto.slug !== category.slug) {
      const existing = await this.categoriesRepository.findOne({
        where: { slug: updateCategoryDto.slug },
      });
      if (existing) {
        throw new ConflictException('Категория с таким слагом уже существует');
      }
    }

    Object.assign(category, updateCategoryDto);
    await this.categoriesRepository.save(category);

    this.logger.log(`Обновлена категория: ${category.name}`);
    return category;
  }

  async toggleActive(id: string): Promise<Category> {
    const category = await this.findById(id);
    category.isActive = !category.isActive;
    await this.categoriesRepository.save(category);

    this.logger.log(
      `Категория ${category.name} ${category.isActive ? 'активирована' : 'деактивирована'}`,
    );
    return category;
  }

  async delete(id: string): Promise<void> {
    const category = await this.findById(id);
    await this.categoriesRepository.remove(category);
    this.logger.log(`Удалена категория: ${category.name}`);
  }

  async getPopularCategories(limit: number = 6): Promise<Category[]> {
    return this.categoriesRepository
      .createQueryBuilder('category')
      .where('category.isActive = :active', { active: true })
      .orderBy('category.listingCount', 'DESC')
      .addOrderBy('category.totalSales', 'DESC')
      .take(limit)
      .getMany();
  }
}
