import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FileUploadInterceptor implements NestInterceptor {
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes: string[];

  constructor(private configService: ConfigService) {
    this.maxFileSize =
      this.configService.get<number>('fileUpload.maxFileSize') || 10485760;
    this.allowedMimeTypes = this.configService.get<string[]>(
      'fileUpload.allowedMimeTypes',
    ) || ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    if (request.file) {
      this.validateSingleFile(request.file);
    } else if (request.files) {
      let files: Express.Multer.File[] = [];

      if (Array.isArray(request.files)) {
        files = request.files;
      } else {
        // Если files - это объект с полями, собираем все файлы в один массив
        files = Object.values(request.files).flat() as Express.Multer.File[];
      }

      files.forEach((file) => this.validateSingleFile(file));
    }

    return next.handle();
  }

  private validateSingleFile(file: Express.Multer.File): void {
    // Проверка размера файла
    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `Файл "${file.originalname}" слишком большой. Максимальный размер: ${this.maxFileSize / 1024 / 1024}MB`,
      );
    }

    // Проверка MIME типа
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Неподдерживаемый тип файла "${file.originalname}". Разрешенные типы: ${this.allowedMimeTypes.join(', ')}`,
      );
    }
  }
}
