import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { ANSWER_LIMITS } from '../../common/constants/validation.constants.js';
import { OptionalNotNull } from '../../common/decorators/transform.decorators.js';
import { AnswerDto } from './answer.dto.js';

export class SubmitAttemptDto {
  /** Hali saqlanmagan javoblar */
  @OptionalNotNull() @IsArray() @ArrayMaxSize(ANSWER_LIMITS.PER_REQUEST) @ValidateNested({ each: true }) @Type(() => AnswerDto)
  answers?: AnswerDto[];
}
