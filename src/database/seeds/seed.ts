import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AdminSeeder } from './admin.seeder.js';
import { SeedModule } from './seed.module.js';

const app = await NestFactory.createApplicationContext(SeedModule, { logger: ['error', 'warn', 'log'] });
try {
  await app.get(AdminSeeder).run();
} finally {
  await app.close();
}
