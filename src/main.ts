import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression'; // Изменяем импорт

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet());
  app.use(compression()); // Теперь работает

  // app.enableCors({
  //   origin: configService.get<string>('CORS_ORIGIN'),
  //   credentials: true,
  // });

  app.enableCors({
    origin: [
      'http://localhost:3001', // Create React App
      'http://localhost:5173', // Vite по умолчанию
      'http://127.0.0.1:5173', // Альтернативный адрес
      'http://localhost:5174', // Другие возможные порты Vite
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Requested-With',
      'Origin',
    ],
    exposedHeaders: ['Set-Cookie'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // Swagger документация
  const config = new DocumentBuilder()
    .setTitle('AccShop API')
    .setDescription('API для маркетплейса игровых аккаунтов')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Аутентификация и авторизация')
    .addTag('users', 'Пользователи')
    .addTag('categories', 'Категории')
    .addTag('listings', 'Объявления')
    .addTag('orders', 'Заказы')
    .addTag('reviews', 'Отзывы')
    .addTag('messages', 'Сообщения')
    .addTag('file-upload', 'Загрузка файлов')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = configService.get<number>('PORT') || 3000;
  await app.listen(port);

  console.log(`🚀 Приложение запущено на http://localhost:${port}`);
  console.log(`📚 Документация API: http://localhost:${port}/api/docs`);
}

bootstrap();
