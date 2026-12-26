import { IsEmail, IsEnum, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import {
  EMAIL_MAX, FULL_NAME_MAX, FULL_NAME_MIN, PASSWORD_MAX, PASSWORD_MIN,
} from '../../common/constants/validation.constants.js';
import { LowerCase, Trim } from '../../common/decorators/transform.decorators.js';
import { Role } from '../../common/enums/index.js';

export class CreateUserDto {
  @Trim() @IsString() @Length(FULL_NAME_MIN, FULL_NAME_MAX)
  fullName: string;

  @LowerCase() @IsEmail() @MaxLength(EMAIL_MAX)
  email: string;

  @IsString() @Length(PASSWORD_MIN, PASSWORD_MAX)
  password: string;

  @IsEnum(Role)
  role: Role;

  @IsOptional() @IsUUID()
  groupId?: string | null;
}
