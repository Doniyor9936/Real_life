import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';
import { SECOND_MS } from '../common/constants/app.constants.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { AttemptStatus, FinishReason, QuestionType } from '../common/enums/index.js';
import { testingConfig } from '../config/configuration.js';
import { NOTIFICATIONS } from '../notifications/notification.templates.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Test } from '../tests/entities/test.entity.js';
import { AnswerDto } from './dto/answer.dto.js';
import { AttemptAnswer } from './entities/attempt-answer.entity.js';
import { Attempt } from './entities/attempt.entity.js';
import { GradedAnswer } from './interfaces/graded-answer.interface.js';
import { gradeAnswer, isBlank, isScoreOpen, round2 } from './utils/grading.util.js';

/** Javoblarni yozish, urinishni yakunlash va ballni hisoblash */
@Injectable()
export class AttemptCompletionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    @Inject(testingConfig.KEY) private readonly config: ConfigType<typeof testingConfig>,
  ) {}

  isExpired(attempt: Attempt): boolean {
    return attempt.deadlineAt.getTime() + this.config.graceMs < Date.now();
  }

  /** Urinish qatori qulflanadi: saqlash, topshirish va avtomatik yopish bir-biriga xalaqit bermaydi */
  async lock(manager: EntityManager, where: { id: string; userId?: string }): Promise<Attempt> {
    const attempt = await manager.createQueryBuilder(Attempt, 'attempt')
      .addSelect('attempt.questions')
      .setLock('pessimistic_write')
      .where(where)
      .getOne();
    if (!attempt) throw new NotFoundException(MESSAGES.ATTEMPT_NOT_FOUND);
    return attempt;
  }

  async writeAnswers(manager: EntityManager, attempt: Attempt, inputs: AnswerDto[]): Promise<void> {
    const rows = new Map<string, Partial<AttemptAnswer>>();
    for (const input of inputs) {
      const question = attempt.questions.find((item) => item.id === input.questionId);
      if (!question) throw new BadRequestException(MESSAGES.QUESTION_MISMATCH);
      const optionIds = [...new Set(input.optionIds ?? [])];
      if (optionIds.some((id) => !question.options.some((option) => option.id === id))) {
        throw new BadRequestException(MESSAGES.OPTION_MISMATCH);
      }
      if (question.type === QuestionType.SINGLE && optionIds.length > 1) throw new BadRequestException(MESSAGES.SINGLE_ONLY);
      const text = question.type === QuestionType.OPEN ? (input.text ?? null) : null;
      rows.set(question.id, { attemptId: attempt.id, questionId: question.id, optionIds, text });
    }
    if (rows.size) await manager.upsert(AttemptAnswer, [...rows.values()], ['attemptId', 'questionId']);
  }

  /** Bir necha marta chaqirilsa ham natija bir marta hisoblanadi */
  async finish(id: string, reason: FinishReason, answers: AnswerDto[] = []): Promise<void> {
    const finished = await this.dataSource.transaction(async (manager) => {
      const attempt = await this.lock(manager, { id });
      if (attempt.status !== AttemptStatus.IN_PROGRESS) return null;
      const late = this.isExpired(attempt);
      if (answers.length && !late) await this.writeAnswers(manager, attempt, answers);

      const graded = this.gradeAll(attempt, await manager.findBy(AttemptAnswer, { attemptId: id }));
      await manager.upsert(AttemptAnswer, graded, ['attemptId', 'questionId']);
      const test = await manager.findOneByOrFail(Test, { id: attempt.testId });
      attempt.finishedAt = new Date(Math.min(Date.now(), attempt.deadlineAt.getTime()));
      attempt.finishReason = late ? FinishReason.TIMEOUT : reason;
      attempt.timeSpentSec = Math.max(0, Math.round((attempt.finishedAt.getTime() - attempt.startedAt.getTime()) / SECOND_MS));
      this.summarize(attempt, graded, test);
      await manager.save(attempt);
      return { attempt, test };
    });
    if (finished) await this.notifyFinished(finished.attempt, finished.test);
  }

  summarize(attempt: Attempt, answers: GradedAnswer[], test: Test): void {
    const byQuestion = new Map(answers.map((answer) => [answer.questionId, answer]));
    let [correct, wrong, skipped, pending, score] = [0, 0, 0, 0, 0];
    for (const question of attempt.questions) {
      const answer = byQuestion.get(question.id);
      score += answer?.points ?? 0;
      if (answer?.isCorrect) correct++;
      else if (isBlank(answer)) skipped++;
      else if (answer?.isCorrect === null) pending++;
      else wrong++;
    }
    attempt.correctCount = correct;
    attempt.wrongCount = wrong;
    attempt.skippedCount = skipped;
    attempt.score = round2(score);
    attempt.percent = attempt.maxScore ? round2((attempt.score / attempt.maxScore) * 100) : 0;
    attempt.status = pending ? AttemptStatus.NEEDS_REVIEW : AttemptStatus.GRADED;
    attempt.passed = !pending && attempt.percent >= test.passPercent;
  }

  private gradeAll(attempt: Attempt, given: AttemptAnswer[]): GradedAnswer[] {
    const byQuestion = new Map(given.map((answer) => [answer.questionId, answer]));
    return attempt.questions.map((question) => {
      const answer = byQuestion.get(question.id);
      const isCorrect = gradeAnswer(question, answer);
      return {
        attemptId: attempt.id,
        questionId: question.id,
        optionIds: answer?.optionIds ?? [],
        text: answer?.text ?? null,
        isCorrect,
        points: isCorrect === null ? null : isCorrect ? question.points : 0,
      };
    });
  }

  private async notifyFinished(attempt: Attempt, test: Test): Promise<void> {
    await this.notifications.send([attempt.userId], NOTIFICATIONS.testFinished(test, attempt, isScoreOpen(test)));
    if (attempt.status === AttemptStatus.NEEDS_REVIEW) {
      await this.notifications.send([test.authorId], NOTIFICATIONS.needsReview(test, attempt));
    }
  }
}
