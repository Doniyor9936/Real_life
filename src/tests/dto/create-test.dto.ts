import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import { TEST_LIMITS } from '../../common/constants/validation.constants.js';
import { OptionalNotNull, Trim } from '../../common/decorators/transform.decorators.js';
import { ReleasePolicy } from '../../common/enums/index.js';

export class CreateTestDto {
  @Trim() @IsString() @Length(1, TEST_LIMITS.TITLE)
  title: string;

  @OptionalNotNull() @IsString() @MaxLength(TEST_LIMITS.DESCRIPTION)
  description?: string;

  @IsUUID()
  subjectId: string;

  @IsOptional() @IsUUID()
  topicId?: string | null;

  @IsOptional() @Type(() => Date) @IsDate()
  startsAt?: Date | null;

  @IsOptional() @Type(() => Date) @IsDate()
  endsAt?: Date | null;

  @IsInt() @Min(1) @Max(TEST_LIMITS.DURATION_MIN)
  durationMinutes: number;

  @OptionalNotNull() @IsInt() @Min(1) @Max(TEST_LIMITS.ATTEMPTS)
  maxAttempts?: number;

  @OptionalNotNull() @IsInt() @Min(0) @Max(100)
  passPercent?: number;

  @OptionalNotNull() @IsBoolean()
  shuffleQuestions?: boolean;

  @OptionalNotNull() @IsBoolean()
  shuffleOptions?: boolean;

  /** Shuncha qoidabuzarlikdan keyin test avtomatik yakunlanadi. null — faqat qayd etiladi */
  @IsOptional() @IsInt() @Min(1) @Max(TEST_LIMITS.VIOLATIONS)
  maxViolations?: number | null;

  /** Ball qachon ko'rinadi */
  @OptionalNotNull() @IsEnum(ReleasePolicy)
  scorePolicy?: ReleasePolicy;

  /** To'g'ri javoblar qachon ochiladi */
  @OptionalNotNull() @IsEnum(ReleasePolicy)
  answersPolicy?: ReleasePolicy;

  /** Yechimlar qachon ochiladi */
  @OptionalNotNull() @IsEnum(ReleasePolicy)
  solutionsPolicy?: ReleasePolicy;
}
