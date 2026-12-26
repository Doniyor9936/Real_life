import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { AuditAction, AuditEntity, Role, TestStatus, UserStatus } from '../common/enums/index.js';
import { Group } from '../groups/entities/group.entity.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { User } from '../users/entities/user.entity.js';
import { AssignTestDto } from './dto/assign-test.dto.js';
import { TestAssignment } from './entities/test-assignment.entity.js';
import { Test } from './entities/test.entity.js';

@Injectable()
export class TestAssignmentsService {
  constructor(
    @InjectRepository(Group) private readonly groups: Repository<Group>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Biriktirilganlar ro'yxatini to'liq almashtiradi */
  async replace(actor: User, test: Test, dto: AssignTestDto): Promise<void> {
    await this.assertAllowed(actor, dto);
    if (test.status === TestStatus.PUBLISHED && !dto.groupIds.length && !dto.userIds.length) {
      throw new BadRequestException(MESSAGES.TEST_NOT_ASSIGNED);
    }
    await this.dataSource.transaction(async (manager) => {
      const before = await manager.findBy(TestAssignment, { testId: test.id });
      await manager.delete(TestAssignment, { testId: test.id });
      await manager.insert(TestAssignment, [
        ...dto.groupIds.map((groupId) => ({ testId: test.id, groupId })),
        ...dto.userIds.map((userId) => ({ testId: test.id, userId })),
      ]);
      await this.audit.log({
        actorId: actor.id, action: AuditAction.TEST_ASSIGN, entity: AuditEntity.TEST, entityId: test.id,
        before: {
          groupIds: before.map((row) => row.groupId).filter(Boolean),
          userIds: before.map((row) => row.userId).filter(Boolean),
        },
        after: dto,
      }, manager);
    });
    await this.notifyAssigned(test);
  }

  async findStudentIds(testId: string): Promise<string[]> {
    const students = await this.users.createQueryBuilder('user')
      .select('user.id')
      .distinct()
      .innerJoin(TestAssignment, 'assignment', 'assignment.userId = user.id OR assignment.groupId = user.groupId')
      .where('assignment.testId = :testId', { testId })
      .andWhere('user.role = :role AND user.status = :status', { role: Role.STUDENT, status: UserStatus.ACTIVE })
      .getMany();
    return students.map((student) => student.id);
  }

  async notifyAssigned(test: Test): Promise<void> {
    if (test.status !== TestStatus.PUBLISHED || test.hidden) return;
    await this.notifications.send(await this.findStudentIds(test.id), NOTIFICATIONS.testAssigned(test));
  }

  private async assertAllowed(actor: User, dto: AssignTestDto): Promise<void> {
    const own = actor.role === Role.TEACHER ? { teacherId: actor.id } : {};
    const groups = await this.groups.countBy({ id: In(dto.groupIds), ...own });
    if (groups !== dto.groupIds.length) throw new BadRequestException(MESSAGES.ASSIGN_GROUP_INVALID);
    const students = await this.users.countBy({
      id: In(dto.userIds), role: Role.STUDENT, status: UserStatus.ACTIVE, ...(actor.role === Role.TEACHER ? { group: own } : {}),
    });
    if (students !== dto.userIds.length) throw new BadRequestException(MESSAGES.ASSIGN_USER_INVALID);
  }
}
