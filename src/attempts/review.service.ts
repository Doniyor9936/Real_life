import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { AttemptStatus, AuditAction, AuditEntity, Role } from '../common/enums/index.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { User } from '../users/entities/user.entity.js';
import { AttemptCompletionService } from './attempt-completion.service.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { AttemptAnswer } from './entities/attempt-answer.entity.js';
import { Attempt } from './entities/attempt.entity.js';
import { Violation } from './entities/violation.entity.js';
import { isScoreOpen } from './utils/grading.util.js';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Attempt) private readonly attempts: Repository<Attempt>,
    @InjectRepository(AttemptAnswer) private readonly answers: Repository<AttemptAnswer>,
    @InjectRepository(Violation) private readonly violations: Repository<Violation>,
    private readonly dataSource: DataSource,
    private readonly completion: AttemptCompletionService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async findOne(user: User, id: string) {
    const attempt = await this.getManaged(user, id);
    const answers = new Map((await this.answers.findBy({ attemptId: id })).map((answer) => [answer.questionId, answer]));
    return {
      ...attempt,
      questions: attempt.questions.map((question) => ({ ...question, answer: answers.get(question.id) ?? null })),
      violations: await this.violations.find({ where: { attemptId: id }, order: { createdAt: 'ASC' } }),
    };
  }

  /** Qo'lda baholash yoki avtomatik ballni tuzatish. Har o'zgarish auditga yoziladi */
  async grade(user: User, id: string, questionId: string, dto: GradeAnswerDto) {
    const { test } = await this.getManaged(user, id);
    const graded = await this.dataSource.transaction(async (manager) => {
      const attempt = await this.completion.lock(manager, { id });
      if (attempt.status === AttemptStatus.IN_PROGRESS) throw new ConflictException(MESSAGES.ATTEMPT_NOT_FINISHED);
      const question = attempt.questions.find((item) => item.id === questionId);
      if (!question) throw new NotFoundException(MESSAGES.QUESTION_NOT_FOUND);
      if (dto.points > question.points) throw new BadRequestException(MESSAGES.POINTS_TOO_HIGH(question.points));

      const key = { attemptId: id, questionId };
      const answer = await manager.findOneByOrFail(AttemptAnswer, key);
      const comment = dto.comment === undefined ? answer.comment : dto.comment;
      const before = { questionId, points: answer.points, comment: answer.comment, ...this.totals(attempt) };
      await manager.update(AttemptAnswer, key, {
        points: dto.points, isCorrect: dto.points >= question.points, comment, gradedById: user.id,
      });
      this.completion.summarize(attempt, await manager.findBy(AttemptAnswer, { attemptId: id }), test);
      await manager.save(attempt);
      await this.audit.log({
        actorId: user.id, action: AuditAction.ATTEMPT_GRADE, entity: AuditEntity.ATTEMPT, entityId: id, before,
        after: { questionId, points: dto.points, comment, ...this.totals(attempt) },
      }, manager);
      return attempt;
    });
    if (graded.status === AttemptStatus.GRADED && isScoreOpen(test)) {
      await this.notifications.send([graded.userId], NOTIFICATIONS.resultUpdated(test, graded));
    }
    return this.findOne(user, id);
  }

  private totals({ score, percent, status }: Attempt) {
    return { score, percent, status };
  }

  private async getManaged(user: User, id: string): Promise<Attempt> {
    const qb = this.attempts.createQueryBuilder('attempt')
      .addSelect('attempt.questions')
      .innerJoinAndSelect('attempt.test', 'test')
      .innerJoinAndSelect('attempt.user', 'user')
      .leftJoinAndSelect('attempt.group', 'group')
      .where('attempt.id = :id', { id });
    if (user.role !== Role.ADMIN) qb.andWhere('test.authorId = :authorId', { authorId: user.id });
    const attempt = await qb.getOne();
    if (!attempt) throw new NotFoundException(MESSAGES.ATTEMPT_NOT_FOUND);
    return attempt;
  }
}
