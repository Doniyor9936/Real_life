import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { AuditEntity } from '../../common/enums/index.js';

export class AuditQueryDto extends PageQueryDto {
  @IsOptional() @IsEnum(AuditEntity)
  entity?: AuditEntity;

  @IsOptional() @IsUUID()
  entityId?: string;

  @IsOptional() @IsUUID()
  actorId?: string;
}
