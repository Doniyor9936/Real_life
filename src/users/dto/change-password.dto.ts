import { IsString, Length, MaxLength } from 'class-validator';
import { PASSWORD_MAX, PASSWORD_MIN } from '../../common/constants/validation.constants.js';

export class ChangePasswordDto {
  @IsString() @MaxLength(PASSWORD_MAX)
  currentPassword: string;

  @IsString() @Length(PASSWORD_MIN, PASSWORD_MAX)
  newPassword: string;
}
