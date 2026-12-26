import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ValidateIf } from 'class-validator';
import { normalizePhone } from '../utils/string.util.js';

const mapString = (fn: (value: string) => string) => Transform(({ value }) => (typeof value === 'string' ? fn(value) : value));

export const Trim = () => mapString((value) => value.trim());
export const LowerCase = () => mapString((value) => value.trim().toLowerCase());
/** +998 90 123-45-67 -> +998901234567 */
export const NormalizePhone = () => mapString(normalizePhone);
/** Maydonni yubormaslik mumkin, lekin null yuborib bo'lmaydi */
export const OptionalNotNull = () => applyDecorators(ApiPropertyOptional(), ValidateIf((_, value) => value !== undefined));
