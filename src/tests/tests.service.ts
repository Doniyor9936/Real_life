import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, MoreThan, Not, Repository } from 'typeorm';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { toSkipTake } from '../common/dto/page-query.dto.js';
import { AttemptStatus, AuditAction, AuditEntity, ReleaseItem, ReleasePolicy, Role, TestStatus } from '../common/enums/index.js';
import { definedOnly } from '../common/utils/object.util.js';
import { likePattern } from '../common/utils/string.util.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SubjectsService } from '../subjects/subjects.service.js';
import { User } from '../users/entities/user.entity.js';
import { CreateTestDto } from './dto/create-test.dto.js';
import { ReleaseTestDto } from './dto/release-test.dto.js';
import { TestQueryDto } from './dto/test-query.dto.js';
import { UpdateTestDto } from './dto/update-test.dto.js';
import { Question } from './entities/question.entity.js';
import { TestAssignment } from './entities/test-assignment.entity.js';
import { Test } from './entities/test.entity.js';
import { TestAssignmentsService } from './test-assignments.service.js';

@Injectable()
export class TestsService {
  constructor(
    @InjectRepository(Test) private readonly tests: Repository<Test>,
    @InjectRepository(Question) private readonly questions: Repository<Question>,
    @InjectRepository(TestAssignment) private readonly assignments: Repository<TestAssignment>,
    @InjectRepository(Attempt) private readonly attempts: Repository<Attempt>,
    private readonly dataSource: DataSource,
    private readonly subjects: SubjectsService,
    private readonly testAssignments: TestAssignmentsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Administrator — barcha testlar, o'qituvchi — faqat o'ziniki */
  async getManaged(user: User, id: string): Promise<Test> {
    const test = await this.tests.findOneBy(user.role === Role.ADMIN ? { id } : { id, authorId: user.id });
    if (!test) throw new NotFoundException(MESSAGES.TEST_NOT_FOUND);
    return test;
  }

  async findAll(user: User, query: TestQueryDto) {
    const qb = this.tests.createQueryBuilder('test')
      .leftJoinAndSelect('test.subject', 'subject')
      .leftJoinAndSelect('test.topic', 'topic');
    if (user.role !== Role.ADMIN) qb.andWhere('test.authorId = :authorId', { authorId: user.id });
    if (query.status) qb.andWhere('test.status = :status', { status: query.status });
    if (query.subjectId) qb.andWhere('test.subjectId = :subjectId', { subjectId: query.subjectId });
    if (query.search) qb.andWhere('test.title ILIKE :pattern', { pattern: likePattern(query.search) });
    const { skip, take } = toSkipTake(query);
    const [items, total] = await qb.orderBy('test.createdAt', 'DESC').skip(skip).take(take).getManyAndCount();
    const counts = await this.countQuestions(items.map((test) => test.id));
    return { items: items.map((test) => ({ ...test, questionCount: counts.get(test.id) ?? 0 })), total };
  }

  async findOne(user: User, id: string): Promise<Test> {
    await this.getManaged(user, id);
    return this.tests.findOneOrFail({
      where: { id },
      relations: { subject: true, topic: true, questions: true, assignments: { group: true, user: true } },
      order: { questions: { position: 'ASC' } },
    });
  }

  async countQuestions(testIds: string[]): Promise<Map<string, number>> {
    if (!testIds.length) return new Map();
    const rows = await this.questions.createQueryBuilder('question')
      .select('question.testId', 'testId')
      .addSelect('CAST(COUNT(*) AS int)', 'count')
      .where({ testId: In(testIds) })
      .groupBy('question.testId')
      .getRawMany<{ testId: string; count: number }>();
    return new Map(rows.map((row) => [row.testId, row.count]));
  }

  async create(user: User, dto: CreateTestDto): Promise<Test> {
    const test = this.tests.create({ ...dto, authorId: user.id });
    await this.assertValid(test);
    await this.tests.save(test);
    await this.audit.log({ actorId: user.id, action: AuditAction.TEST_CREATE, entity: AuditEntity.TEST, entityId: test.id, after: dto });
    return this.findOne(user, test.id);
  }

  async update(user: User, id: string, dto: UpdateTestDto): Promise<Test> {
    const test = await this.getManaged(user, id);
    const before = { ...test };
    Object.assign(test, definedOnly(dto));
    await this.assertValid(test);
    if (test.status === TestStatus.PUBLISHED) this.assertPolicies(test);
    await this.dataSource.transaction(async (manager) => {
      await manager.save(test);
      if (test.endsAt) {
        // Tugash vaqti oldinga surilsa, davom etayotgan urinishlar ham shu vaqtda yopiladi
        await manager.update(
          Attempt,
          { testId: id, status: AttemptStatus.IN_PROGRESS, deadlineAt: MoreThan(test.endsAt) },
          { deadlineAt: test.endsAt },
        );
      }
      await this.audit.log(
        { actorId: user.id, action: AuditAction.TEST_UPDATE, entity: AuditEntity.TEST, entityId: id, before, after: test }, manager);
    });
    return this.findOne(user, id);
  }

  async remove(user: User, id: string): Promise<void> {
    const test = await this.getManaged(user, id);
    if (await this.attempts.existsBy({ testId: id })) throw new ConflictException(MESSAGES.TEST_HAS_ATTEMPTS);
    await this.tests.delete(id);
    await this.audit.log({ actorId: user.id, action: AuditAction.TEST_DELETE, entity: AuditEntity.TEST, entityId: id, before: test });
  }

  async setStatus(user: User, id: string, status: TestStatus): Promise<Test> {
    const test = await this.getManaged(user, id);
    if (test.status === status) return test;
    if (status === TestStatus.PUBLISHED) await this.assertPublishable(test);
    if (status === TestStatus.DRAFT && (await this.attempts.existsBy({ testId: id }))) {
      throw new ConflictException(MESSAGES.CANNOT_UNPUBLISH);
    }
    await this.tests.update(id, { status });
    await this.audit.log({
      actorId: user.id, action: AuditAction.TEST_STATUS, entity: AuditEntity.TEST, entityId: id,
      before: { status: test.status }, after: { status },
    });
    const updated = { ...test, status };
    await this.testAssignments.notifyAssigned(updated);
    return updated;
  }

  async setHidden(user: User, id: string, hidden: boolean): Promise<Test> {
    const test = await this.getManaged(user, id);
    await this.tests.update(id, { hidden });
    await this.audit.log({
      actorId: user.id, action: AuditAction.TEST_HIDE, entity: AuditEntity.TEST, entityId: id,
      before: { hidden: test.hidden }, after: { hidden },
    });
    const updated = { ...test, hidden };
    await this.testAssignments.notifyAssigned(updated);
    return updated;
  }

  async release(user: User, id: string, dto: ReleaseTestDto): Promise<Test> {
    const test = await this.getManaged(user, id);
    const releasedAt = dto.released ? new Date() : null;
    const patch: Partial<Test> = {};
    if (dto.items.includes(ReleaseItem.SCORE)) patch.scoreReleasedAt = releasedAt;
    if (dto.items.includes(ReleaseItem.ANSWERS)) patch.answersReleasedAt = releasedAt;
    if (dto.items.includes(ReleaseItem.SOLUTIONS)) patch.solutionsReleasedAt = releasedAt;
    await this.tests.update(id, patch);
    await this.audit.log({ actorId: user.id, action: AuditAction.TEST_RELEASE, entity: AuditEntity.TEST, entityId: id, after: dto });
    if (dto.released && !test.hidden) {
      const finished = await this.attempts.find({ where: { testId: id, finishedAt: Not(IsNull()) }, select: { id: true, userId: true } });
      await this.notifications.send(finished.map((attempt) => attempt.userId), NOTIFICATIONS.resultReleased(test));
    }
    return { ...test, ...patch };
  }

  private async assertValid(test: Test): Promise<void> {
    if (test.startsAt && test.endsAt && test.startsAt >= test.endsAt) throw new BadRequestException(MESSAGES.TEST_DATES);
    await this.subjects.assertTopicBelongs(test.topicId ?? null, test.subjectId);
  }

  private assertPolicies(test: Test): void {
    const policies = [test.scorePolicy, test.answersPolicy, test.solutionsPolicy];
    if (!test.endsAt && policies.includes(ReleasePolicy.AFTER_END)) throw new BadRequestException(MESSAGES.END_DATE_REQUIRED);
  }

  private async assertPublishable(test: Test): Promise<void> {
    this.assertPolicies(test);
    if (test.endsAt && test.endsAt <= new Date()) throw new BadRequestException(MESSAGES.END_DATE_PASSED);
    if (!(await this.questions.existsBy({ testId: test.id }))) throw new BadRequestException(MESSAGES.TEST_WITHOUT_QUESTIONS);
    if (!(await this.assignments.existsBy({ testId: test.id }))) throw new BadRequestException(MESSAGES.TEST_NOT_ASSIGNED);
  }
}
