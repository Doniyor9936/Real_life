import { ConfigType } from '@nestjs/config';
import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { databaseConfig } from '../config/configuration.js';

const root = join(import.meta.dirname, '..');

export const buildTypeOrmOptions = (config: ConfigType<typeof databaseConfig>): DataSourceOptions => ({
  type: 'postgres',
  url:config.url,
  host: config.host,
  port: config.port,
  username: config.username,
  password: config.password,
  database: config.database,
  poolSize: config.poolSize,
  entities: [join(root, '**/*.entity.js')],
  migrations: [join(root, 'database/migrations/*.js')],
  synchronize: false,
  uuidExtension: 'pgcrypto',
});
