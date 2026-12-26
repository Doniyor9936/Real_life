import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ANSWER_LIMITS, QUESTION_LIMITS } from '../../common/constants/validation.constants.js';
import { OptionalNotNull } from '../../common/decorators/transform.decorators.js';

export class AnswerDto {
  @IsUUID()
  questionId: string;

  @OptionalNotNull() @IsArray() @ArrayMaxSize(QUESTION_LIMITS.OPTIONS_MAX) @IsUUID(undefined, { each: true })
  optionIds?: string[];

  /** Ochiq savol javobi */
  @IsOptional() @IsString() @MaxLength(ANSWER_LIMITS.TEXT)
  text?: string | null;
}
