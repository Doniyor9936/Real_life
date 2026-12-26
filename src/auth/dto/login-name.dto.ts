import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { EMAIL_MAX } from '../../common/constants/validation.constants.js';
import { Trim } from '../../common/decorators/transform.decorators.js';

export class LoginNameDto {
  /** Email yoki telefon */
  @Trim() @IsString() @IsNotEmpty() @MaxLength(EMAIL_MAX)
  login: string;
}
