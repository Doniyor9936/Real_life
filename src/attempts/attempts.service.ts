import { InjectQueue } from '@nestjs/bullmq';
import { ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { DataSource, EntityManager, In, LessThanOrEqual, MoreThan, Repository, SelectQueryBuilder } from 'typeorm';
import { JOB_OPTIONS, JOBS, MINUTE_MS, QUEUES } from '../common/constants/app.constants.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { AttemptStatus, FinishReason, StudentTestState, TestStatus, ViolationType } from '../common/enums/index.js';
import { testingConfig } from '../config/configuration.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Question } from '../tests/entities/question.entity.js';
import { TestAssignment } from '../tests/entities/test-assignment.entity.js';
import { Test } from '../tests/entities/test.entity.js';
import { SnapshotQuestion } from '../tests/interfaces/question.interface.js';
import { TestsService } from '../tests/tests.service.js';
import { User } from '../users/entities/user.entity.js';
import { AttemptCompletionService } from './attempt-completion.service.js';
import { AnswerDto } from './dto/answer.dto.js';
import { AttemptAnswer } from './entities/attempt-answer.entity.js';
import { Attempt } from './entities/attempt.entity.js';
import { Violation } from './entities/violation.entity.js';
import { isOpen, isScoreOpen, round2, shuffle } from './utils/grading.util.js';

/** Ogohlantirish test vaqtining oxirgi 20 foizidan oldin kelmaydi (qisqa testlar uchun) */
const LOW_TIME_MAX_RATIO = 0.2;

@Injectable()
export class AttemptsService {
  private readonly logger = new Logger(AttemptsService.name);

  constructor(
    @InjectRepository(Attempt) private readonly attempts: Repository<Attempt>,
    @InjectRepository(AttemptAnswer) private readonly answers: Repository<AttemptAnswer>,
    @InjectRepository(Question) private readonly questions: Repository<Question>,
    @InjectRepository(Test) private readonly tests: Repository<Test>,
    @InjectQueue(QUEUES.ATTEMPTS) private readonly queue: Queue,
    private readonly dataSource: DataSource,
    private readonly testsService: TestsService,
    private readonly completion: AttemptCompletionService,
    private readonly notifications: NotificationsService,
    @Inject(testingConfig.KEY) private readonly config: ConfigType<typeof testingConfig>,
  ) {}

  async findMyTests(user: User) {
    const tests = await this.visibleTests(user)
      .leftJoinAndSelect('test.subject', 'subject')
      .leftJoinAndSelect('test.topic', 'topic')
      .orderBy('test.startsAt', 'ASC', 'NULLS LAST')
      .getMany();
    if (!tests.length) return [];
    const ids = tests.map((test) => test.id);
    const attempts = await this.attempts.findBy({ userId: user.id, testId: In(ids) });
    const counts = await this.testsService.countQuestions(ids);
    return tests.map((test) => {
      const mine = attempts.filter((attempt) => attempt.testId === test.id);
      const active = mine.find((attempt) => attempt.status === AttemptStatus.IN_PROGRESS && attempt.deadlineAt > new Date());
      return {
        id: test.id,
        title: test.title,
        description: test.description,
        subject: test.subject.name,
        topic: test.topic?.name ?? null,
        startsAt: test.startsAt,
        endsAt: test.endsAt,
        durationMinutes: test.durationMinutes,
        maxAttempts: test.maxAttempts,
        attemptsUsed: mine.length,
        passPercent: test.passPercent,
        questionCount: counts.get(test.id) ?? 0,
        state: active ? StudentTestState.IN_PROGRESS : this.stateOf(test, mine.length),
        activeAttemptId: active?.id ?? null,
      };
    });
  }

  /** Yangi urinish ochadi yoki davom etayotganini qaytaradi */
  async start(user: User, testId: string) {
    const test = await this.visibleTests(user).andWhere('test.id = :testId', { testId }).getOne();
    if (!test) throw new NotFoundException(MESSAGES.TEST_NOT_FOUND);
    const stale = await this.attempts.findOneBy({
      testId, userId: user.id, status: AttemptStatus.IN_PROGRESS, deadlineAt: LessThanOrEqual(new Date()),
    });
    if (stale) await this.completion.finish(stale.id, FinishReason.TIMEOUT);

    const { attempt, created } = await this.dataSource.transaction(async (manager) => {
      // Ikki marta bosish yoki ikki oynadan ochish bitta urinish yaratadi
      await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${testId}:${user.id}`]);
      const active = await manager.findOneBy(Attempt, { testId, userId: user.id, status: AttemptStatus.IN_PROGRESS });
      if (active) return { attempt: active, created: false };
      return { attempt: await this.createAttempt(manager, user, test), created: true };
    });
    if (created) this.scheduleJobs(attempt);
    return this.findOne(user, attempt.id);
  }

  /** O'quvchiga ko'rinadigan holat. To'g'ri javoblar faqat ruxsat ochilganda qo'shiladi */
  async findOne(user: User, id: string) {
    let attempt = await this.getOwn(user, id);
    if (attempt.status === AttemptStatus.IN_PROGRESS && this.completion.isExpired(attempt)) {
      await this.completion.finish(id, FinishReason.TIMEOUT);
      attempt = await this.getOwn(user, id);
    }
    const { test } = attempt;
    const answers = new Map((await this.answers.findBy({ attemptId: id })).map((answer) => [answer.questionId, answer]));
    const base = {
      id,
      testId: attempt.testId,
      title: test.title,
      number: attempt.number,
      status: attempt.status,
      startedAt: attempt.startedAt,
      deadlineAt: attempt.deadlineAt,
      serverTime: new Date(),
      violationCount: attempt.violationCount,
    };
    if (attempt.status === AttemptStatus.IN_PROGRESS) {
      const questions = attempt.questions.map((question) => this.toPublicQuestion(question, answers.get(question.id)));
      return { ...base, maxViolations: test.maxViolations, questions };
    }
    const open = await this.getOpenness(attempt, test);
    return {
      ...base,
      ...this.toResult(attempt, test),
      answersOpen: open.answers,
      solutionsOpen: open.solutions,
      questions: open.answers || open.solutions ? await this.buildReview(attempt, answers, open) : null,
    };
  }

  async findHistory(user: User) {
    const attempts = await this.attempts.find({ where: { userId: user.id }, relations: { test: true }, order: { startedAt: 'DESC' } });
    return attempts.map((attempt) => ({
      id: attempt.id,
      testId: attempt.testId,
      title: attempt.test.title,
      number: attempt.number,
      status: attempt.status,
      startedAt: attempt.startedAt,
      ...this.toResult(attempt, attempt.test),
    }));
  }

  async saveAnswers(user: User, id: string, answers: AnswerDto[]): Promise<{ savedAt: Date }> {
    await this.dataSource.transaction(async (manager) => {
      const attempt = await this.completion.lock(manager, { id, userId: user.id });
      if (attempt.status !== AttemptStatus.IN_PROGRESS || this.completion.isExpired(attempt)) {
        throw new ConflictException(MESSAGES.ATTEMPT_CLOSED);
      }
      await this.completion.writeAnswers(manager, attempt, answers);
    });
    return { savedAt: new Date() };
  }

  async submit(user: User, id: string, answers?: AnswerDto[]) {
    await this.getOwn(user, id);
    await this.completion.finish(id, FinishReason.SUBMITTED, answers);
    return this.findOne(user, id);
  }

  async reportViolation(user: User, id: string, type: ViolationType) {
    const attempt = await this.getOwn(user, id);
    const { test } = attempt;
    const count = await this.dataSource.transaction(async (manager) => {
      const result = await manager.createQueryBuilder()
        .update(Attempt)
        .set({ violationCount: () => '"violationCount" + 1' })
        .where({ id, status: AttemptStatus.IN_PROGRESS })
        .returning(['violationCount'])
        .execute();
      if (!result.affected) return null;
      await manager.insert(Violation, { attemptId: id, type });
      return (result.raw as Pick<Attempt, 'violationCount'>[])[0].violationCount;
    });
    if (count === null) return { violationCount: attempt.violationCount, maxViolations: test.maxViolations, finished: true };
    const finished = test.maxViolations !== null && count >= test.maxViolations;
    if (finished) await this.completion.finish(id, FinishReason.VIOLATIONS);
    if (count === 1 || finished) {
      await this.notifications.send([test.authorId], NOTIFICATIONS.violation(test, attempt, user.fullName, type, count, finished));
    }
    return { violationCount: count, maxViolations: test.maxViolations, finished };
  }

  async warnLowTime(id: string): Promise<void> {
    const attempt = await this.attempts.findOne({
      where: { id, status: AttemptStatus.IN_PROGRESS, deadlineAt: MoreThan(new Date()) }, relations: { test: true },
    });
    if (!attempt) return;
    const minutesLeft = Math.round((attempt.deadlineAt.getTime() - Date.now()) / MINUTE_MS);
    await this.notifications.send([attempt.userId], NOTIFICATIONS.lowTime(attempt.test, attempt, minutesLeft));
  }

  private visibleTests(user: User): SelectQueryBuilder<Test> {
    return this.tests.createQueryBuilder('test')
      .where({ status: TestStatus.PUBLISHED, hidden: false })
      .andWhere((qb) => {
        const assigned = qb.subQuery()
          .select('1')
          .from(TestAssignment, 'assignment')
          .where('assignment.testId = test.id')
          .andWhere('(assignment.userId = :userId OR assignment.groupId = :groupId)')
          .getQuery();
        return `EXISTS ${assigned}`;
      })
      .setParameters({ userId: user.id, groupId: user.groupId });
  }

  private stateOf(test: Test, used: number): StudentTestState {
    const now = new Date();
    if (test.startsAt && test.startsAt > now) return StudentTestState.UPCOMING;
    if (test.endsAt && test.endsAt <= now) return StudentTestState.ENDED;
    return used >= test.maxAttempts ? StudentTestState.NO_ATTEMPTS_LEFT : StudentTestState.AVAILABLE;
  }

  private async createAttempt(manager: EntityManager, user: User, test: Test): Promise<Attempt> {
    const now = new Date();
    if (test.startsAt && test.startsAt > now) throw new ForbiddenException(MESSAGES.TEST_NOT_STARTED);
    if (test.endsAt && test.endsAt <= now) throw new ForbiddenException(MESSAGES.TEST_ENDED);
    const used = await manager.countBy(Attempt, { testId: test.id, userId: user.id });
    if (used >= test.maxAttempts) throw new ForbiddenException(MESSAGES.NO_ATTEMPTS_LEFT);
    const source = await manager.find(Question, { where: { testId: test.id }, order: { position: 'ASC' } });
    if (!source.length) throw new ConflictException(MESSAGES.TEST_WITHOUT_QUESTIONS);

    const snapshot = source.map(({ id, type, text, imageUrl, points, options, acceptedAnswers }): SnapshotQuestion => ({
      id, type, text, imageUrl, points, acceptedAnswers, options: test.shuffleOptions ? shuffle(options) : options,
    }));
    const durationEnd = now.getTime() + test.durationMinutes * MINUTE_MS;
    return manager.save(
      manager.create(Attempt, {
        testId: test.id,
        userId: user.id,
        groupId: user.groupId,
        number: used + 1,
        startedAt: now,
        deadlineAt: new Date(Math.min(durationEnd, test.endsAt?.getTime() ?? Infinity)),
        questions: test.shuffleQuestions ? shuffle(snapshot) : snapshot,
        maxScore: round2(snapshot.reduce((sum, question) => sum + question.points, 0)),
      }),
    );
  }

  /** Navbat ishlamay qolsa ham, davriy tekshiruv (AttemptsScheduler) urinishni yopadi */
  private scheduleJobs(attempt: Attempt): void {
    const total = attempt.deadlineAt.getTime() - Date.now();
    const warnBefore = Math.min(this.config.lowTimeWarningMs, total * LOW_TIME_MAX_RATIO);
    const data = { id: attempt.id };
    this.queue.addBulk([
      { name: JOBS.FINISH_ATTEMPT, data, opts: { ...JOB_OPTIONS, delay: total + this.config.graceMs } },
      { name: JOBS.WARN_LOW_TIME, data, opts: { ...JOB_OPTIONS, delay: Math.max(0, total - warnBefore) } },
    ]).catch((error: Error) => this.logger.error(`Navbat: ${error.message}`));
  }

  private async getOwn(user: User, id: string): Promise<Attempt> {
    const attempt = await this.attempts.createQueryBuilder('attempt')
      .addSelect('attempt.questions')
      .innerJoinAndSelect('attempt.test', 'test')
      .where('attempt.id = :id AND attempt.userId = :userId', { id, userId: user.id })
      .getOne();
    if (!attempt) throw new NotFoundException(MESSAGES.ATTEMPT_NOT_FOUND);
    return attempt;
  }

  private toPublicQuestion(question: SnapshotQuestion, answer?: AttemptAnswer) {
    return {
      id: question.id,
      type: question.type,
      text: question.text,
      imageUrl: question.imageUrl,
      points: question.points,
      options: question.options.map(({ id, text, imageUrl }) => ({ id, text, imageUrl })),
      answer: { optionIds: answer?.optionIds ?? [], text: answer?.text ?? null },
    };
  }

  private toResult(attempt: Attempt, test: Test) {
    const visible = attempt.status !== AttemptStatus.IN_PROGRESS && isScoreOpen(test);
    return {
      finishedAt: attempt.finishedAt,
      finishReason: attempt.finishReason,
      timeSpentSec: attempt.timeSpentSec,
      result: visible
        ? {
            score: attempt.score,
            maxScore: attempt.maxScore,
            percent: attempt.percent,
            passed: attempt.passed,
            correctCount: attempt.correctCount,
            wrongCount: attempt.wrongCount,
            skippedCount: attempt.skippedCount,
            /** true — ochiq savollar hali tekshirilmagan, ball vaqtinchalik */
            provisional: attempt.status === AttemptStatus.NEEDS_REVIEW,
          }
        : null,
    };
  }

  private async getOpenness(attempt: Attempt, test: Test): Promise<{ answers: boolean; solutions: boolean }> {
    if (test.hidden) return { answers: false, solutions: false };
    // Yana urinish imkoni bor o'quvchiga javoblar AFTER_SUBMIT bilan ochilmaydi
    const used = await this.attempts.countBy({ testId: test.id, userId: attempt.userId });
    const done = used >= test.maxAttempts || (!!test.endsAt && test.endsAt <= new Date());
    return {
      answers: isOpen(test.answersPolicy, test.answersReleasedAt, test.endsAt, done),
      solutions: isOpen(test.solutionsPolicy, test.solutionsReleasedAt, test.endsAt, done),
    };
  }

  private async buildReview(attempt: Attempt, answers: Map<string, AttemptAnswer>, open: { answers: boolean; solutions: boolean }) {
    const ids = attempt.questions.map((question) => question.id);
    const current = open.solutions ? await this.questions.findBy({ id: In(ids) }) : [];
    const solutions = new Map(current.map((question) => [question.id, question]));
    return attempt.questions.map((question) => {
      const answer = answers.get(question.id);
      const solution = solutions.get(question.id);
      return {
        ...this.toPublicQuestion(question, answer),
        ...(open.answers && {
          isCorrect: answer?.isCorrect ?? null,
          earned: answer?.points ?? null,
          comment: answer?.comment ?? null,
          correctOptionIds: question.options.filter((option) => option.isCorrect).map((option) => option.id),
          acceptedAnswers: question.acceptedAnswers,
        }),
        ...(open.solutions && {
          solution: {
            text: solution?.solutionText ?? null,
            imageUrl: solution?.solutionImageUrl ?? null,
            videoUrl: solution?.solutionVideoUrl ?? null,
          },
        }),
      };
    });
  }
}
