import { IsString, Length } from 'class-validator';
import { PASSWORD_MAX, PASSWORD_MIN } from '../../common/constants/validation.constants.js';
import { VerifyCodeDto } from './verify-code.dto.js';

export class ResetPasswordDto extends VerifyCodeDto {
  @IsString() @Length(PASSWORD_MIN, PASSWORD_MAX)
  password: string;
}
