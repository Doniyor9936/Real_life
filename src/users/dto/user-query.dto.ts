import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { SEARCH_MAX } from '../../common/constants/validation.constants.js';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { Role } from '../../common/enums/index.js';

export class UserQueryDto extends PageQueryDto {
  /** Ism, email, telefon yoki ID raqam */
  @IsOptional() @IsString() @MaxLength(SEARCH_MAX)
  search?: string;

  @IsOptional() @IsUUID()
  groupId?: string;

  @IsOptional() @IsEnum(Role)
  role?: Role;
}
