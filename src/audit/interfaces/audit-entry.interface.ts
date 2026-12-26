import { AuditAction, AuditEntity } from '../../common/enums/index.js';

export interface AuditEntry {
  actorId: string | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  before?: unknown;
  after?: unknown;
}
