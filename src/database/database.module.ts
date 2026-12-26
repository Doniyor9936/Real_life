import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from '../config/configuration.js';
import { buildTypeOrmOptions } from './typeorm.options.js';

@Module({
  imports: [TypeOrmModule.forRootAsync({ inject: [databaseConfig.KEY], useFactory: buildTypeOrmOptions })],
})
export class DatabaseModule {}
