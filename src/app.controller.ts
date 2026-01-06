import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './modules/auth/decorators/public.decorator';

@ApiTags('App - Главная')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Проверка работоспособности API' })
  @ApiResponse({
    status: 200,
    description: 'API работает корректно',
    schema: {
      example: {
        message: 'AccHub API работает! 🚀',
        timestamp: '2024-01-15T10:30:00.000Z',
        documentation: '/api/docs',
        status: 'operational',
      },
    },
  })
  getHello() {
    return {
      message: 'AccHub API работает! 🚀',
      timestamp: new Date().toISOString(),
      documentation: '/api/docs',
      status: 'operational',
    };
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Проверка здоровья приложения' })
  @ApiResponse({
    status: 200,
    description: 'Приложение здорово',
    schema: {
      example: {
        status: 'ok',
        timestamp: '2024-01-15T10:30:00.000Z',
        uptime: 12345.67,
      },
    },
  })
  healthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
