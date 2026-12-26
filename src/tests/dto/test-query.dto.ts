import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { SEARCH_MAX } from '../../common/constants/validation.constants.js';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { TestStatus } from '../../common/enums/index.js';

export class TestQueryDto extends PageQueryDto {
  @IsOptional() @IsEnum(TestStatus)
  status?: TestStatus;

  @IsOptional() @IsUUID()
  subjectId?: string;

  @IsOptional() @IsString() @MaxLength(SEARCH_MAX)
  search?: string;
}
