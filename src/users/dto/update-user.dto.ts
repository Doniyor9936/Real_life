import { IsEnum, IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { FULL_NAME_MAX, FULL_NAME_MIN } from '../../common/constants/validation.constants.js';
import { OptionalNotNull, Trim } from '../../common/decorators/transform.decorators.js';
import { Role, UserStatus } from '../../common/enums/index.js';

export class UpdateUserDto {
  @OptionalNotNull() @Trim() @IsString() @Length(FULL_NAME_MIN, FULL_NAME_MAX)
  fullName?: string;

  @OptionalNotNull() @IsEnum(Role)
  role?: Role;

  @OptionalNotNull() @IsIn([UserStatus.ACTIVE, UserStatus.BLOCKED])
  status?: UserStatus;

  @IsOptional() @IsUUID()
  groupId?: string | null;
}
