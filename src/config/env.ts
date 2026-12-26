import { plainToInstance } from 'class-transformer';
import {
  IsEmail, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsTimeZone, IsUrl, Matches, Max, Min, MinLength,
  ValidateIf, validateSync,
} from 'class-validator';
import { existsSync } from 'node:fs';
import { PASSWORD_MIN } from '../common/constants/validation.constants.js';

export enum NodeEnv { DEVELOPMENT = 'development', PRODUCTION = 'production', TEST = 'test' }

/** Barcha muhit o'zgaruvchilari va ularning standart qiymatlari. Qiymat xato bo'lsa, server ishga tushmaydi */
export class EnvironmentVariables {
  @IsEnum(NodeEnv) NODE_ENV: NodeEnv = NodeEnv.DEVELOPMENT;
  @IsInt() @Min(1) @Max(65535) PORT: number = 3000;
  @IsString() CORS_ORIGINS: string = '';
  @IsInt() @Min(0) TRUST_PROXY: number = 0;
  @IsUrl({ require_tld: false }) PUBLIC_URL: string = 'http://localhost:3000';
  @IsTimeZone() APP_TIMEZONE: string = 'Asia/Tashkent';

  @IsString() @IsNotEmpty() POSTGRES_HOST: string;
  @IsInt() POSTGRES_PORT: number = 5432;
  @IsString() @IsNotEmpty() POSTGRES_USER: string;
  @IsString() @IsNotEmpty() POSTGRES_PASSWORD: string;
  @IsString() @IsNotEmpty() POSTGRES_DB: string;
  @IsInt() @Min(1) POSTGRES_POOL_SIZE: number = 20;

  @IsString() @IsNotEmpty() REDIS_HOST: string;
  @IsInt() REDIS_PORT: number = 6379;
  @IsOptional() @IsString() REDIS_PASSWORD?: string;
  @IsInt() @Min(0) REDIS_DB: number = 0;

  @IsString() @MinLength(32) JWT_SECRET: string;
  @IsInt() @Min(1) ACCESS_TTL_MIN: number = 15;
  @IsInt() @Min(1) REFRESH_TTL_DAYS: number = 30;
  @IsInt() @Min(1) OTP_TTL_MIN: number = 10;
  @IsInt() @Min(0) OTP_RESEND_SEC: number = 60;
  @IsInt() @Min(1) OTP_MAX_ATTEMPTS: number = 5;

  @IsInt() @Min(1) RATE_LIMIT_WINDOW_SEC: number = 60;
  @IsInt() @Min(1) RATE_LIMIT_USER: number = 300;
  @IsInt() @Min(1) RATE_LIMIT_IP: number = 600;
  @IsInt() @Min(1) RATE_LIMIT_AUTH: number = 10;

  @IsInt() @Min(0) ATTEMPT_GRACE_SEC: number = 5;
  @IsInt() @Min(1) LOW_TIME_WARNING_MIN: number = 5;
  @IsInt() @Min(1) START_REMINDER_MIN: number = 15;
  @IsInt() @Min(1) END_REMINDER_MIN: number = 60;

  @IsInt() @Min(1) UPLOAD_MAX_MB: number = 5;
  @IsString() @IsNotEmpty() UPLOAD_DIR: string = 'uploads';
  @IsInt() @Min(1) EXPORT_MAX_ROWS: number = 10_000;

  @IsOptional() @IsString() SMTP_URL?: string;
  @IsString() MAIL_FROM: string = 'no-reply@example.uz';

  @IsUrl() TELEGRAM_API_URL: string = 'https://api.telegram.org';
  @IsOptional() @IsString() TELEGRAM_BOT_TOKEN?: string;
  @IsOptional() @IsString() TELEGRAM_BOT_USERNAME?: string;
  @IsOptional() @Matches(/^[\w-]{1,256}$/) TELEGRAM_WEBHOOK_SECRET?: string;
  @IsInt() @Min(1) TELEGRAM_LINK_TTL_MIN: number = 15;

  @IsOptional() @IsString() S3_BUCKET?: string;
  @IsString() S3_REGION: string = 'us-east-1';
  @IsOptional() @IsUrl({ require_tld: false }) S3_ENDPOINT?: string;
  @IsOptional() @IsString() S3_ACCESS_KEY?: string;
  @IsOptional() @IsString() S3_SECRET_KEY?: string;
  @ValidateIf((e: EnvironmentVariables) => !!e.S3_BUCKET) @IsUrl({ require_tld: false }) S3_PUBLIC_URL?: string;

  @IsOptional() @IsEmail() ADMIN_EMAIL?: string;
  @IsOptional() @MinLength(PASSWORD_MIN) ADMIN_PASSWORD?: string;
  @IsString() ADMIN_NAME: string = 'Administrator';
}

export function validateEnv(source: NodeJS.ProcessEnv): EnvironmentVariables {
  // Bo'sh qoldirilgan qiymat ("PORT=") kiritilmagan hisoblanadi
  const filled = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const env = plainToInstance(EnvironmentVariables, filled, { enableImplicitConversion: true, exposeDefaultValues: true });
  const errors = validateSync(env, { skipMissingProperties: false });
  if (errors.length) {
    const details = errors.map((e) => `  ${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`).join('\n');
    throw new Error(`.env sozlamalarida xato:\n${details}`);
  }
  return env;
}

if (existsSync('.env')) process.loadEnvFile('.env');
export const env = validateEnv(process.env);
