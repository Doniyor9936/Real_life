import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, DeepPartial, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { QUESTION_LIMITS } from '../common/constants/validation.constants.js';
import { AuditAction, AuditEntity, QuestionType, TestStatus } from '../common/enums/index.js';
import { definedOnly } from '../common/utils/object.util.js';
import { User } from '../users/entities/user.entity.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { Question } from './entities/question.entity.js';
import { Test } from './entities/test.entity.js';
import { TestsService } from './tests.service.js';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question) private readonly questions: Repository<Question>,
    private readonly dataSource: DataSource,
    private readonly tests: TestsService,
    private readonly audit: AuditService,
  ) {}

  async create(user: User, testId: string, dto: CreateQuestionDto): Promise<Question> {
    await this.tests.getManaged(user, testId);
    return this.dataSource.transaction(async (manager) => {
      // Parallel so'rovlarda tartib raqami takrorlanmasin
      await manager.findOne(Test, { where: { id: testId }, select: { id: true }, lock: { mode: 'pessimistic_write' } });
      const last = await manager.maximum(Question, 'position', { testId });
      const question = this.normalize(manager.create(Question, { ...dto, testId, position: (last ?? 0) + 1 } as DeepPartial<Question>));
      await manager.save(question);
      await this.audit.log({
        actorId: user.id, action: AuditAction.QUESTION_CREATE, entity: AuditEntity.QUESTION, entityId: question.id, after: question,
      }, manager);
      return question;
    });
  }

  async update(user: User, id: string, dto: UpdateQuestionDto): Promise<Question> {
    const { question } = await this.getManaged(user, id);
    const before = structuredClone({ ...question });
    Object.assign(question, definedOnly(dto));
    this.normalize(question);
    await this.dataSource.transaction(async (manager) => {
      await manager.save(question);
      await this.audit.log({
        actorId: user.id, action: AuditAction.QUESTION_UPDATE, entity: AuditEntity.QUESTION, entityId: id, before, after: question,
      }, manager);
    });
    return question;
  }

  async remove(user: User, id: string): Promise<void> {
    const { question, test } = await this.getManaged(user, id);
    if (test.status === TestStatus.PUBLISHED && (await this.questions.countBy({ testId: test.id })) === 1) {
      throw new BadRequestException(MESSAGES.LAST_QUESTION);
    }
    await this.questions.delete(id);
    await this.audit.log({
      actorId: user.id, action: AuditAction.QUESTION_DELETE, entity: AuditEntity.QUESTION, entityId: id, before: question,
    });
  }

  async reorder(user: User, testId: string, questionIds: string[]): Promise<void> {
    await this.tests.getManaged(user, testId);
    await this.dataSource.transaction(async (manager) => {
      const existing = await manager.find(Question, { where: { testId }, select: { id: true } });
      if (existing.length !== questionIds.length || existing.some(({ id }) => !questionIds.includes(id))) {
        throw new BadRequestException(MESSAGES.ORDER_INCOMPLETE);
      }
      for (const [index, id] of questionIds.entries()) await manager.update(Question, id, { position: index + 1 });
    });
  }

  private async getManaged(user: User, id: string) {
    const question = await this.questions.findOneBy({ id });
    if (!question) throw new NotFoundException(MESSAGES.QUESTION_NOT_FOUND);
    return { question, test: await this.tests.getManaged(user, question.testId) };
  }

  private normalize(question: Question): Question {
    question.options = (question.options ?? []).map((option) => ({
      id: option.id ?? randomUUID(), text: option.text.trim(), imageUrl: option.imageUrl ?? null, isCorrect: option.isCorrect,
    }));
    question.acceptedAnswers ??= [];
    const { type, options, acceptedAnswers } = question;
    if (type === QuestionType.OPEN) {
      if (options.length) throw new BadRequestException(MESSAGES.OPEN_HAS_OPTIONS);
      return question;
    }
    if (acceptedAnswers.length) throw new BadRequestException(MESSAGES.ACCEPTED_ONLY_OPEN);
    if (options.length < QUESTION_LIMITS.OPTIONS_MIN) throw new BadRequestException(MESSAGES.OPTIONS_TOO_FEW(QUESTION_LIMITS.OPTIONS_MIN));
    if (options.some((option) => !option.text && !option.imageUrl)) throw new BadRequestException(MESSAGES.OPTION_EMPTY);
    if (new Set(options.map((option) => option.id)).size !== options.length) throw new BadRequestException(MESSAGES.OPTION_ID_DUPLICATE);
    const correct = options.filter((option) => option.isCorrect).length;
    if (type === QuestionType.SINGLE && correct !== 1) throw new BadRequestException(MESSAGES.ONE_CORRECT_REQUIRED);
    if (correct < 1) throw new BadRequestException(MESSAGES.CORRECT_REQUIRED);
    return question;
  }
}
