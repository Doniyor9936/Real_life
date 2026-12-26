import { Matches } from 'class-validator';
import { OTP_REGEX } from '../../common/constants/validation.constants.js';
import { LoginNameDto } from './login-name.dto.js';

export class VerifyCodeDto extends LoginNameDto {
  @Matches(OTP_REGEX)
  code: string;
}
