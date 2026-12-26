import { IsBoolean, IsString, Length } from 'class-validator';
import { FULL_NAME_MAX, FULL_NAME_MIN } from '../../common/constants/validation.constants.js';
import { OptionalNotNull, Trim } from '../../common/decorators/transform.decorators.js';

export class UpdateMeDto {
  @OptionalNotNull() @Trim() @IsString() @Length(FULL_NAME_MIN, FULL_NAME_MAX)
  fullName?: string;

  @OptionalNotNull() @IsBoolean()
  notifyEmail?: boolean;

  @OptionalNotNull() @IsBoolean()
  notifyTelegram?: boolean;
}
