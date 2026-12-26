import { registerAs } from '@nestjs/config';
import { DAY_MS, MINUTE_MS, SECOND_MS } from '../common/constants/app.constants.js';
import { env, NodeEnv } from './env.js';

const trimSlash = (url = '') => url.replace(/\/+$/, '');

export const appConfig = registerAs('app', () => ({
  production: env.NODE_ENV === NodeEnv.PRODUCTION,
  port: env.PORT,
  corsOrigins: env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  trustProxy: env.TRUST_PROXY,
  publicUrl: trimSlash(env.PUBLIC_URL),
  timezone: env.APP_TIMEZONE,
}));

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  username: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
  poolSize: env.POSTGRES_POOL_SIZE,
}));

export const redisConfig = registerAs('redis', () => ({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
  db: env.REDIS_DB,
}));

export const authConfig = registerAs('auth', () => ({
  jwtSecret: env.JWT_SECRET,
  accessTtlSec: env.ACCESS_TTL_MIN * 60,
  refreshTtlMs: env.REFRESH_TTL_DAYS * DAY_MS,
  otpTtlMin: env.OTP_TTL_MIN,
  otpResendSec: env.OTP_RESEND_SEC,
  otpMaxAttempts: env.OTP_MAX_ATTEMPTS,
}));

export const rateLimitConfig = registerAs('rateLimit', () => ({
  windowMs: env.RATE_LIMIT_WINDOW_SEC * SECOND_MS,
  perUser: env.RATE_LIMIT_USER,
  perIp: env.RATE_LIMIT_IP,
  auth: env.RATE_LIMIT_AUTH,
}));

export const testingConfig = registerAs('testing', () => ({
  graceMs: env.ATTEMPT_GRACE_SEC * SECOND_MS,
  lowTimeWarningMs: env.LOW_TIME_WARNING_MIN * MINUTE_MS,
  startReminderMin: env.START_REMINDER_MIN,
  endReminderMin: env.END_REMINDER_MIN,
}));

export const storageConfig = registerAs('storage', () => ({
  maxBytes: env.UPLOAD_MAX_MB * 1024 * 1024,
  localDir: env.UPLOAD_DIR,
  s3: env.S3_BUCKET
    ? {
        bucket: env.S3_BUCKET,
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT,
        accessKey: env.S3_ACCESS_KEY,
        secretKey: env.S3_SECRET_KEY,
        publicUrl: trimSlash(env.S3_PUBLIC_URL),
      }
    : null,
}));

export const reportsConfig = registerAs('reports', () => ({ exportMaxRows: env.EXPORT_MAX_ROWS }));

export const mailConfig = registerAs('mail', () => ({ smtpUrl: env.SMTP_URL, from: env.MAIL_FROM }));

export const telegramConfig = registerAs('telegram', () => ({
  apiUrl: trimSlash(env.TELEGRAM_API_URL),
  token: env.TELEGRAM_BOT_TOKEN,
  username: env.TELEGRAM_BOT_USERNAME,
  webhookSecret: env.TELEGRAM_WEBHOOK_SECRET ?? '',
  linkTtlMin: env.TELEGRAM_LINK_TTL_MIN,
}));

export const adminConfig = registerAs('admin', () => ({
  email: env.ADMIN_EMAIL,
  password: env.ADMIN_PASSWORD,
  fullName: env.ADMIN_NAME,
}));

export const configurations = [
  appConfig, databaseConfig, redisConfig, authConfig, rateLimitConfig, testingConfig, storageConfig, reportsConfig,
  mailConfig, telegramConfig, adminConfig,
];
