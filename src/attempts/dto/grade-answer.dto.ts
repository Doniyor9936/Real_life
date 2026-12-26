import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ANSWER_LIMITS } from '../../common/constants/validation.constants.js';

export class GradeAnswerDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  points: number;

  @IsOptional() @IsString() @MaxLength(ANSWER_LIMITS.COMMENT)
  comment?: string | null;
}
