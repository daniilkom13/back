import {
  Controller,
  Post,
  Get,
  Delete,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  Param,
  UseGuards,
  Query,
  ParseBoolPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import * as fs from 'fs'; // Добавляем импорт fs
import * as path from 'path'; // Добавляем импорт path
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

import { FileUploadService } from './file-upload.service';
import { UploadFileDto } from './dto/upload-file.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';

@ApiTags('File Upload - Загрузка файлов')
@Controller('file-upload')
export class FileUploadController {
  constructor(private readonly fileUploadService: FileUploadService) {}

  @Post('single')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Загрузить один файл' })
  @ApiBody({ type: UploadFileDto })
  @ApiResponse({ status: 201, description: 'Файл успешно загружен' })
  @ApiResponse({ status: 400, description: 'Неверный формат или размер файла' })
  async uploadSingle(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: User,
    @Query('resize', new DefaultValuePipe(true), ParseBoolPipe) resize: boolean,
  ) {
    const result = await this.fileUploadService.uploadImage(file, resize);
    return {
      ...result,
      uploadedBy: user.id,
      uploadedAt: new Date().toISOString(),
    };
  }

  @Post('multiple')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FilesInterceptor('files', 10)) // Максимум 10 файлов
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Загрузить несколько файлов' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Файлы успешно загружены' })
  @ApiResponse({
    status: 400,
    description: 'Неверный формат или размер файлов',
  })
  async uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: User,
    @Query('resize', new DefaultValuePipe(true), ParseBoolPipe) resize: boolean,
  ) {
    const results = await this.fileUploadService.uploadMultipleImages(
      files,
      resize,
    );
    return {
      files: results,
      total: results.length,
      uploadedBy: user.id,
      uploadedAt: new Date().toISOString(),
    };
  }

  @Delete(':filename')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить файл' })
  @ApiParam({ name: 'filename', description: 'Имя файла' })
  @ApiResponse({ status: 200, description: 'Файл удален' })
  @ApiResponse({ status: 404, description: 'Файл не найден' })
  async deleteFile(
    @Param('filename') filename: string,
    @CurrentUser() user: User,
  ) {
    await this.fileUploadService.deleteFile(filename);
    return {
      message: 'Файл удален',
      filename,
      deletedBy: user.id,
      deletedAt: new Date().toISOString(),
    };
  }

  @Get('info/:filename')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить информацию о файле' })
  @ApiParam({ name: 'filename', description: 'Имя файла' })
  @ApiResponse({ status: 200, description: 'Информация о файле' })
  @ApiResponse({ status: 404, description: 'Файл не найден' })
  async getFileInfo(@Param('filename') filename: string) {
    const fileInfo = this.fileUploadService.getFileInfo(filename);

    if (!fileInfo.exists) {
      return { exists: false };
    }

    const stats = await this.fileUploadService.getImageStats(filename);

    return {
      exists: true,
      filename,
      ...stats,
      paths: {
        original: `/uploads/originals/${filename}`,
        thumbnail: fileInfo.paths.thumbnails
          ? `/uploads/thumbnails/${filename}`
          : null,
        medium: fileInfo.paths.medium ? `/uploads/medium/${filename}` : null,
        large: fileInfo.paths.large ? `/uploads/large/${filename}` : null,
      },
    };
  }

  @Post('compress')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Сжать изображение (только админ)' })
  @ApiBody({ type: UploadFileDto })
  @ApiQuery({
    name: 'quality',
    required: false,
    type: Number,
    description: 'Качество сжатия (1-100)',
  })
  @ApiResponse({ status: 201, description: 'Изображение сжато' })
  async compressImage(
    @UploadedFile() file: Express.Multer.File,
    @Query('quality', new DefaultValuePipe(80)) quality: number,
  ) {
    const compressedBuffer = await this.fileUploadService.compressImage(
      file.buffer,
      quality,
    );

    // Сохраняем сжатое изображение
    const filename = `compressed_${Date.now()}_${file.originalname}`;
    const filePath = path.join('./uploads/compressed', filename);

    await fs.promises.mkdir('./uploads/compressed', { recursive: true });
    await fs.promises.writeFile(filePath, compressedBuffer);

    const originalSize = file.size;
    const compressedSize = compressedBuffer.length;
    const compressionRatio = (
      ((originalSize - compressedSize) / originalSize) *
      100
    ).toFixed(2);

    return {
      message: 'Изображение успешно сжато',
      filename,
      originalSize,
      compressedSize,
      compressionRatio: `${compressionRatio}%`,
      downloadUrl: `/uploads/compressed/${filename}`,
    };
  }

  @Get('storage-usage')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Получить статистику использования хранилища (только админ)',
  })
  async getStorageUsage() {
    const directories = [
      'originals',
      'thumbnails',
      'medium',
      'large',
      'compressed',
    ];
    const stats: any[] = [];
    let totalSize = 0; // Объявляем переменную

    for (const dir of directories) {
      const dirPath = path.join('./uploads', dir);
      if (fs.existsSync(dirPath)) {
        const files = await fs.promises.readdir(dirPath);
        let dirTotalSize = 0;

        for (const file of files) {
          const filePath = path.join(dirPath, file);
          const stat = await fs.promises.stat(filePath);
          dirTotalSize += stat.size;
        }

        stats.push({
          directory: dir,
          fileCount: files.length,
          totalSize: dirTotalSize,
          totalSizeMB: (dirTotalSize / 1024 / 1024).toFixed(2),
        });

        totalSize += dirTotalSize; // Аккумулируем общий размер
      }
    }

    const totalFiles = stats.reduce((acc, curr) => acc + curr.fileCount, 0);

    return {
      directories: stats,
      summary: {
        totalFiles,
        totalSize,
        totalSizeMB: (totalSize / 1024 / 1024).toFixed(2),
        totalSizeGB: (totalSize / 1024 / 1024 / 1024).toFixed(2),
      },
    };
  }
}
