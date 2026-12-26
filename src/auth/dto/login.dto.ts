import { IsString, MaxLength } from 'class-validator';
import { PASSWORD_MAX } from '../../common/constants/validation.constants.js';
import { LoginNameDto } from './login-name.dto.js';

export class LoginDto extends LoginNameDto {
  @IsString() @MaxLength(PASSWORD_MAX)
  password: string;
}
