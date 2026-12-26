import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, QueryDeepPartialEntity, Repository } from 'typeorm';
import { toSkipTake } from '../common/dto/page-query.dto.js';
import { definedOnly } from '../common/utils/object.util.js';
import { AuditQueryDto } from './dto/audit-query.dto.js';
import { AuditLog } from './entities/audit-log.entity.js';
import { AuditEntry } from './interfaces/audit-entry.interface.js';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private readonly logs: Repository<AuditLog>) {}

  /** Tranzaksiya ichida chaqirilsa, manager beriladi: amal bekor bo'lsa, yozuv ham qolmaydi */
  async log(entry: AuditEntry, manager: EntityManager = this.logs.manager): Promise<void> {
    await manager.insert(AuditLog, entry as QueryDeepPartialEntity<AuditLog>);
  }

  async findAll(query: AuditQueryDto) {
    const { entity, entityId, actorId } = query;
    const [items, total] = await this.logs.findAndCount({
      where: definedOnly({ entity, entityId, actorId }),
      order: { createdAt: 'DESC' },
      ...toSkipTake(query),
    });
    return { items, total };
  }
}
