import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUrl, Length, Max, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { QUESTION_LIMITS, URL_OPTIONS } from '../../common/constants/validation.constants.js';
import { OptionalNotNull, Trim } from '../../common/decorators/transform.decorators.js';
import { QuestionType } from '../../common/enums/index.js';
import { OptionDto } from './option.dto.js';

export class CreateQuestionDto {
  @IsEnum(QuestionType)
  type: QuestionType;

  /** Formulalar LaTeX ko'rinishida yoziladi: $x^2$ */
  @Trim() @IsString() @Length(1, QUESTION_LIMITS.TEXT)
  text: string;

  @IsOptional() @IsUrl(URL_OPTIONS)
  imageUrl?: string | null;

  @OptionalNotNull() @IsNumber({ maxDecimalPlaces: 2 }) @Min(QUESTION_LIMITS.POINTS_MIN) @Max(QUESTION_LIMITS.POINTS_MAX)
  points?: number;

  @OptionalNotNull() @IsArray() @ArrayMaxSize(QUESTION_LIMITS.OPTIONS_MAX) @ValidateNested({ each: true }) @Type(() => OptionDto)
  options?: OptionDto[];

  /** Ochiq savolning qabul qilinadigan javoblari. Bo'sh bo'lsa, qo'lda baholanadi */
  @OptionalNotNull() @IsArray() @ArrayMaxSize(QUESTION_LIMITS.ACCEPTED_ANSWERS)
  @IsString({ each: true }) @IsNotEmpty({ each: true }) @MaxLength(QUESTION_LIMITS.ACCEPTED_ANSWER_TEXT, { each: true })
  acceptedAnswers?: string[];

  @IsOptional() @IsString() @MaxLength(QUESTION_LIMITS.SOLUTION)
  solutionText?: string | null;

  @IsOptional() @IsUrl(URL_OPTIONS)
  solutionImageUrl?: string | null;

  @IsOptional() @IsUrl(URL_OPTIONS)
  solutionVideoUrl?: string | null;
}
