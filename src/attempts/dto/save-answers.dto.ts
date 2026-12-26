import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { ANSWER_LIMITS } from '../../common/constants/validation.constants.js';
import { AnswerDto } from './answer.dto.js';

export class SaveAnswersDto {
  @IsArray() @ArrayMaxSize(ANSWER_LIMITS.PER_REQUEST) @ValidateNested({ each: true }) @Type(() => AnswerDto)
  answers: AnswerDto[];
}
