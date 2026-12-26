import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AttemptsModule } from './attempts/attempts.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { RateLimitModule } from './common/rate-limit/rate-limit.module.js';
import { configurations, redisConfig } from './config/configuration.js';
import { DatabaseModule } from './database/database.module.js';
import { FilesModule } from './files/files.module.js';
import { GroupsModule } from './groups/groups.module.js';
import { HealthModule } from './health/health.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { SubjectsModule } from './subjects/subjects.module.js';
import { TelegramModule } from './telegram/telegram.module.js';
import { TestsModule } from './tests/tests.module.js';
import { TokensModule } from './tokens/tokens.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: configurations }),
    DatabaseModule,
    BullModule.forRootAsync({
      inject: [redisConfig.KEY],
      useFactory: (config: ConfigType<typeof redisConfig>) => ({ connection: { ...config, maxRetriesPerRequest: null } }),
    }),
    ScheduleModule.forRoot(),
    RateLimitModule,
    AuditModule,
    NotificationsModule,
    TokensModule,
    AuthModule,
    UsersModule,
    GroupsModule,
    SubjectsModule,
    TestsModule,
    AttemptsModule,
    ReportsModule,
    FilesModule,
    TelegramModule,
    HealthModule,
  ],
  providers: [
    // Tartib muhim: avval foydalanuvchi aniqlanadi, keyin roli, so'ng so'rovlar soni
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: DatabaseExceptionFilter },
  ],
})
export class AppModule {}
