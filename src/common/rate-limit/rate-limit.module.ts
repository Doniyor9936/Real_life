import { ExecutionContext, Module } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { rateLimitConfig } from '../../config/configuration.js';
import { MESSAGES } from '../constants/messages.constants.js';
import { AUTH_RATE_LIMIT_KEY } from '../decorators/auth-rate-limit.decorator.js';

const currentUser = (context: ExecutionContext) => context.switchToHttp().getRequest().user;
/** Markazda o'quvchilar bitta IP ortida o'tiradi, shu sabab cheklov IP emas, hisob bo'yicha */
const accountTracker = (request: Record<string, any>) => {
  const body = request.body ?? {};
  const account = body.login ?? body.email ?? body.phone ?? body.refreshToken ?? '';
  return request.user?.id ?? `${request.ip}:${String(account).toLowerCase()}`;
};
const isAuthRoute = (context: ExecutionContext) => !!Reflect.getMetadata(AUTH_RATE_LIMIT_KEY, context.getClass());

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [rateLimitConfig.KEY],
      useFactory: (config: ConfigType<typeof rateLimitConfig>) => ({
        errorMessage: MESSAGES.TOO_MANY_REQUESTS,
        throttlers: [
          { name: 'account', ttl: config.windowMs, limit: config.perUser, getTracker: accountTracker },
          { name: 'ip', ttl: config.windowMs, limit: config.perIp, skipIf: (context) => !!currentUser(context) },
          { name: 'auth', ttl: config.windowMs, limit: config.auth, getTracker: accountTracker, skipIf: (context) => !isAuthRoute(context) },
        ],
      }),
    }),
  ],
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
