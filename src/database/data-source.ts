import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseConfig } from '../config/configuration.js';
import { buildTypeOrmOptions } from './typeorm.options.js';

/** Faqat TypeORM CLI (migratsiyalar) uchun */
export default new DataSource(buildTypeOrmOptions(databaseConfig()));
