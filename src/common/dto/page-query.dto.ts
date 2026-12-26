import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX } from '../constants/validation.constants.js';
import { OptionalNotNull } from '../decorators/transform.decorators.js';

export class PageQueryDto {
  @OptionalNotNull() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @OptionalNotNull() @Type(() => Number) @IsInt() @Min(1) @Max(PAGE_SIZE_MAX)
  limit: number = PAGE_SIZE_DEFAULT;
}

export const toSkipTake = ({ page, limit }: PageQueryDto) => ({ skip: (page - 1) * limit, take: limit });
