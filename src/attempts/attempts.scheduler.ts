import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOperator, IsNull, LessThan, LessThanOrEqual, Repository } from 'typeorm';
import { MINUTE_MS } from '../common/constants/app.constants.js';
import { AttemptStatus, FinishReason, TestStatus } from '../common/enums/index.js';
import { testingConfig } from '../config/configuration.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '../tests/entities/test.entity.js';
import { TestAssignmentsService } from '../tests/test-assignments.service.js';
import { AttemptCompletionService } from './attempt-completion.service.js';
import { Attempt } from './entities/attempt.entity.js';

const EXPIRED_BATCH = 500;

@Injectable()
export class AttemptsScheduler {
  private readonly logger = new Logger(AttemptsScheduler.name);

  constructor(
    @InjectRepository(Attempt) private readonly attempts: Repository<Attempt>,
    @InjectRepository(Test) private readonly tests: Repository<Test>,
    private readonly completion: AttemptCompletionService,
    private readonly assignments: TestAssignmentsService,
    private readonly notifications: NotificationsService,
    @Inject(testingConfig.KEY) private readonly config: ConfigType<typeof testingConfig>,
  ) {}

  /** Zaxira: navbat o'tkazib yuborgan, muddati o'tgan urinishlar */
  @Cron(CronExpression.EVERY_30_SECONDS, { waitForCompletion: true })
  async closeExpired(): Promise<void> {
    // Navbatga ustunlik berish uchun ikki barobar kutiladi
    const before = new Date(Date.now() - 2 * this.config.graceMs);
    const expired = await this.attempts.find({
      where: { status: AttemptStatus.IN_PROGRESS, deadlineAt: LessThan(before) }, select: { id: true }, take: EXPIRED_BATCH,
    });
    for (const { id } of expired) {
      await this.completion.finish(id, FinishReason.TIMEOUT).catch((error: Error) => this.logger.error(`${id}: ${error.message}`));
    }
  }

  @Cron(CronExpression.EVERY_MINUTE, { waitForCompletion: true })
  async remindStarting(): Promise<void> {
    const minutes = this.config.startReminderMin;
    const tests = await this.tests.findBy({ status: TestStatus.PUBLISHED, hidden: false, startsAt: this.within(minutes) });
    for (const test of tests) {
      await this.notifications.send(await this.assignments.findStudentIds(test.id), NOTIFICATIONS.testStarting(test, minutes));
    }
  }

  @Cron(CronExpression.EVERY_MINUTE, { waitForCompletion: true })
  async remindEnding(): Promise<void> {
    const minutes = this.config.endReminderMin;
    const open = { status: TestStatus.PUBLISHED, hidden: false, endsAt: this.within(minutes) };
    const tests = await this.tests.findBy([{ ...open, startsAt: IsNull() }, { ...open, startsAt: LessThanOrEqual(new Date()) }]);
    for (const test of tests) {
      const attempts = await this.attempts.find({ where: { testId: test.id }, select: { id: true, userId: true } });
      const started = new Set(attempts.map((attempt) => attempt.userId));
      const waiting = (await this.assignments.findStudentIds(test.id)).filter((id) => !started.has(id));
      await this.notifications.send(waiting, NOTIFICATIONS.testEnding(test, minutes));
    }
  }

  private within(minutes: number): FindOperator<Date> {
    return Between(new Date(), new Date(Date.now() + minutes * MINUTE_MS));
  }
}
