import { IsBoolean, IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';
import { QUESTION_LIMITS, URL_OPTIONS } from '../../common/constants/validation.constants.js';
import { OptionalNotNull } from '../../common/decorators/transform.decorators.js';

export class OptionDto {
  /** Tahrirlashda mavjud variant ID'si */
  @OptionalNotNull() @IsUUID()
  id?: string;

  @IsString() @MaxLength(QUESTION_LIMITS.OPTION_TEXT)
  text: string;

  @IsOptional() @IsUrl(URL_OPTIONS)
  imageUrl?: string | null;

  @IsBoolean()
  isCorrect: boolean;
}
