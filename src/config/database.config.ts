import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import * as path from 'path';

export default registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_DATABASE || 'postgres',
    entities: [path.join(__dirname, '../**/*.entity{.ts,.js}')],
    synchronize: process.env.NODE_ENV !== 'production', // true для разработки
    logging: process.env.NODE_ENV === 'development',
    migrations: [path.join(__dirname, '../database/migrations/*{.ts,.js}')],
    migrationsRun: true,
    retryAttempts: 5,
    retryDelay: 3000,
    // Важно: настройки для Docker
    extra: {
      max: 10,
      connectionTimeoutMillis: 10000,
      // Для Docker сети
      host: process.env.DB_HOST,
    },
  }),
);
