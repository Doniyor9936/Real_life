import { IsEmail, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';
import { MESSAGES } from '../../common/constants/messages.constants.js';
import {
  EMAIL_MAX, FULL_NAME_MAX, FULL_NAME_MIN, PASSWORD_MAX, PASSWORD_MIN, PHONE_REGEX,
} from '../../common/constants/validation.constants.js';
import { LowerCase, NormalizePhone, OptionalNotNull, Trim } from '../../common/decorators/transform.decorators.js';

export class RegisterDto {
  /** F.I.Sh. */
  @Trim() @IsString() @Length(FULL_NAME_MIN, FULL_NAME_MAX)
  fullName: string;

  /** Email yoki telefondan bittasi kiritiladi */
  @OptionalNotNull() @LowerCase() @IsEmail() @MaxLength(EMAIL_MAX)
  email?: string;

  @OptionalNotNull() @NormalizePhone() @Matches(PHONE_REGEX, { message: MESSAGES.PHONE_FORMAT })
  phone?: string;

  @IsString() @Length(PASSWORD_MIN, PASSWORD_MAX)
  password: string;

  @IsOptional() @IsUUID()
  groupId?: string | null;
}
