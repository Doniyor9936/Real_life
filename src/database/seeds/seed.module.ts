import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuditModule } from '../../audit/audit.module.js';
import { configurations } from '../../config/configuration.js';
import { UsersModule } from '../../users/users.module.js';
import { DatabaseModule } from '../database.module.js';
import { AdminSeeder } from './admin.seeder.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: configurations }), DatabaseModule, AuditModule, UsersModule],
  providers: [AdminSeeder],
})
export class SeedModule {}
