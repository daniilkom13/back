import {
  Injectable,
  BadRequestException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp'; // Изменяем импорт sharp
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private readonly uploadPath: string;
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes: string[];

  constructor(private configService: ConfigService) {
    this.uploadPath =
      this.configService.get<string>('fileUpload.uploadPath') || './uploads';
    this.maxFileSize =
      this.configService.get<number>('fileUpload.maxFileSize') || 10485760;
    this.allowedMimeTypes = this.configService.get<string[]>(
      'fileUpload.allowedMimeTypes',
    ) || ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    // Создаем директорию для загрузок если её нет
    this.ensureUploadDirectoryExists();
  }

  private ensureUploadDirectoryExists(): void {
    const directories = [
      this.uploadPath,
      path.join(this.uploadPath, 'originals'),
      path.join(this.uploadPath, 'thumbnails'),
      path.join(this.uploadPath, 'medium'),
      path.join(this.uploadPath, 'large'),
    ];

    directories.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async validateFile(file: Express.Multer.File): Promise<void> {
    // Проверка размера файла
    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `Файл слишком большой. Максимальный размер: ${this.maxFileSize / 1024 / 1024}MB`,
      );
    }

    // Проверка MIME типа
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Неподдерживаемый тип файла. Разрешенные типы: ${this.allowedMimeTypes.join(', ')}`,
      );
    }

    // Дополнительная проверка для изображений
    if (file.mimetype.startsWith('image/')) {
      try {
        await sharp(file.buffer).metadata();
      } catch (error) {
        throw new BadRequestException('Некорректное изображение');
      }
    }
  }

  async uploadImage(
    file: Express.Multer.File,
    resize: boolean = true,
  ): Promise<{
    original: string;
    thumbnail?: string;
    medium?: string;
    large?: string;
    filename: string;
    size: number;
    mimetype: string;
    dimensions?: { width: number; height: number };
  }> {
    try {
      await this.validateFile(file);

      // Генерируем уникальное имя файла
      const fileExt = path.extname(file.originalname);
      const filename = `${uuidv4()}${fileExt}`;

      // Получаем метаданные изображения
      const image = sharp(file.buffer);
      const metadata = await image.metadata();

      // Сохраняем оригинал
      const originalPath = path.join(this.uploadPath, 'originals', filename);
      await fs.promises.writeFile(originalPath, file.buffer);

      const result: any = {
        original: `/uploads/originals/${filename}`,
        filename,
        size: file.size,
        mimetype: file.mimetype,
        dimensions:
          metadata.width && metadata.height
            ? { width: metadata.width, height: metadata.height }
            : undefined,
      };

      // Создаем ресайзнутые версии если нужно
      if (resize && file.mimetype.startsWith('image/')) {
        const sizes = this.configService.get('fileUpload.imageSizes') || {
          thumbnail: { width: 150, height: 150 },
          medium: { width: 400, height: 400 },
          large: { width: 800, height: 800 },
        };

        // Создаем thumbnail
        const thumbnailBuffer = await image
          .resize(sizes.thumbnail.width, sizes.thumbnail.height, {
            fit: 'cover',
          })
          .toBuffer();
        const thumbnailPath = path.join(
          this.uploadPath,
          'thumbnails',
          filename,
        );
        await fs.promises.writeFile(thumbnailPath, thumbnailBuffer);
        result.thumbnail = `/uploads/thumbnails/${filename}`;

        // Создаем medium размер если оригинал больше
        if (metadata.width && metadata.width > sizes.medium.width) {
          const mediumBuffer = await image
            .resize(sizes.medium.width, sizes.medium.height, { fit: 'inside' })
            .toBuffer();
          const mediumPath = path.join(this.uploadPath, 'medium', filename);
          await fs.promises.writeFile(mediumPath, mediumBuffer);
          result.medium = `/uploads/medium/${filename}`;
        }

        // Создаем large размер если оригинал больше
        if (metadata.width && metadata.width > sizes.large.width) {
          const largeBuffer = await image
            .resize(sizes.large.width, sizes.large.height, { fit: 'inside' })
            .toBuffer();
          const largePath = path.join(this.uploadPath, 'large', filename);
          await fs.promises.writeFile(largePath, largeBuffer);
          result.large = `/uploads/large/${filename}`;
        }
      }

      this.logger.log(`Файл загружен: ${filename} (${file.size} bytes)`);
      return result;
    } catch (error) {
      this.logger.error(`Ошибка загрузки файла: ${error.message}`, error.stack);

      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException('Ошибка при загрузке файла');
    }
  }

  async uploadMultipleImages(
    files: Express.Multer.File[],
    resize: boolean = true,
  ): Promise<any[]> {
    const uploadPromises = files.map((file) => this.uploadImage(file, resize));
    return Promise.all(uploadPromises);
  }

  async deleteFile(filename: string): Promise<void> {
    try {
      const directories = ['originals', 'thumbnails', 'medium', 'large'];
      const deletePromises = directories.map((dir) => {
        const filePath = path.join(this.uploadPath, dir, filename);
        if (fs.existsSync(filePath)) {
          return fs.promises.unlink(filePath);
        }
        return Promise.resolve();
      });

      await Promise.all(deletePromises);
      this.logger.log(`Файл удален: ${filename}`);
    } catch (error) {
      this.logger.error(`Ошибка удаления файла ${filename}: ${error.message}`);
      throw new InternalServerErrorException('Ошибка при удалении файла');
    }
  }

  async deleteMultipleFiles(filenames: string[]): Promise<void> {
    const deletePromises = filenames.map((filename) =>
      this.deleteFile(filename),
    );
    await Promise.all(deletePromises);
  }

  getFileInfo(filename: string): {
    exists: boolean;
    paths: Record<string, string>;
    stats?: fs.Stats;
  } {
    const directories = ['originals', 'thumbnails', 'medium', 'large'];
    const paths: Record<string, string> = {};
    let stats: fs.Stats | undefined;

    directories.forEach((dir) => {
      const filePath = path.join(this.uploadPath, dir, filename);
      if (fs.existsSync(filePath)) {
        paths[dir] = filePath;
        if (dir === 'originals') {
          stats = fs.statSync(filePath);
        }
      }
    });

    return {
      exists: Object.keys(paths).length > 0,
      paths,
      stats,
    };
  }

  async compressImage(buffer: Buffer, quality: number = 80): Promise<Buffer> {
    return sharp(buffer)
      .jpeg({ quality })
      .png({ quality: Math.floor((quality / 100) * 9) }) // Конвертируем quality для PNG
      .toBuffer();
  }

  async getImageStats(filename: string): Promise<{
    size: number;
    dimensions?: { width: number; height: number };
    format?: string;
  }> {
    const fileInfo = this.getFileInfo(filename);

    if (!fileInfo.exists || !fileInfo.paths.originals) {
      throw new BadRequestException('Файл не найден');
    }

    const buffer = await fs.promises.readFile(fileInfo.paths.originals);
    const metadata = await sharp(buffer).metadata();

    return {
      size: fileInfo.stats?.size || 0,
      dimensions:
        metadata.width && metadata.height
          ? { width: metadata.width, height: metadata.height }
          : undefined,
      format: metadata.format,
    };
  }
}
