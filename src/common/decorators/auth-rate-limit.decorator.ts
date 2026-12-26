import { SetMetadata } from '@nestjs/common';

export const AUTH_RATE_LIMIT_KEY = 'authRateLimit';
/** Login va kod kiritish yo'llari uchun qattiqroq cheklov */
export const AuthRateLimit = () => SetMetadata(AUTH_RATE_LIMIT_KEY, true);
