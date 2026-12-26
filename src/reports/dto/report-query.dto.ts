import { Type } from 'class-transformer';
import { IsDate, IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';

export class ReportQueryDto extends PageQueryDto {
  @IsOptional() @IsUUID()
  testId?: string;

  @IsOptional() @IsUUID()
  groupId?: string;

  @IsOptional() @IsUUID()
  userId?: string;

  @IsOptional() @IsUUID()
  subjectId?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  from?: Date;

  @IsOptional() @Type(() => Date) @IsDate()
  to?: Date;
}
