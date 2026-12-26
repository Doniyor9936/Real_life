import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** Tokensiz ochiq yo'l */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
