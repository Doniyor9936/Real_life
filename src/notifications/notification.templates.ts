import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AttemptStatus, NotificationType, ViolationType } from '../common/enums/index.js';
import { Test } from '../tests/entities/test.entity.js';
import { NotificationMessage } from './interfaces/notification-message.interface.js';

type TestInfo = Pick<Test, 'id' | 'title'>;

export const otpMessage = (code: string, ttlMin: number) => ({
  title: 'Tasdiqlash kodi',
  body: `Tasdiqlash kodi: ${code}. Kod ${ttlMin} daqiqa amal qiladi, uni hech kimga bermang.`,
});

const scoreText = (attempt: Attempt) => `${attempt.score} / ${attempt.maxScore} ball (${attempt.percent}%).`;

/** Barcha ogohlantirish matnlari */
export const NOTIFICATIONS = {
  testAssigned: (test: TestInfo): NotificationMessage => ({
    type: NotificationType.TEST_ASSIGNED,
    title: 'Yangi test',
    body: `Sizga «${test.title}» testi tayinlandi.`,
    data: { testId: test.id },
    dedupe: `assigned:${test.id}`,
  }),
  testStarting: (test: TestInfo & { startsAt: Date | null }, minutes: number): NotificationMessage => ({
    type: NotificationType.TEST_STARTING,
    title: 'Test boshlanmoqda',
    body: `«${test.title}» testi ${minutes} daqiqa ichida boshlanadi.`,
    data: { testId: test.id, startsAt: test.startsAt },
    dedupe: `starting:${test.id}:${test.startsAt?.getTime()}`,
  }),
  testEnding: (test: TestInfo & { endsAt: Date | null }, minutes: number): NotificationMessage => ({
    type: NotificationType.TEST_ENDING,
    title: 'Test tugayapti',
    body: `«${test.title}» testi ${minutes} daqiqa ichida yopiladi, siz uni hali topshirmagansiz.`,
    data: { testId: test.id, endsAt: test.endsAt },
    dedupe: `ending:${test.id}:${test.endsAt?.getTime()}`,
  }),
  resultReleased: (test: TestInfo): NotificationMessage => ({
    type: NotificationType.RESULT_RELEASED,
    title: 'Natijalar e’lon qilindi',
    body: `«${test.title}» testi bo‘yicha yangi ma’lumotlar ochildi.`,
    data: { testId: test.id },
  }),
  lowTime: (test: TestInfo, attempt: Attempt, minutesLeft: number): NotificationMessage => ({
    type: NotificationType.LOW_TIME,
    title: 'Vaqt kam qoldi',
    body: `«${test.title}» testini yakunlashga ${minutesLeft < 1 ? '1 daqiqadan kam' : `${minutesLeft} daqiqa`} qoldi.`,
    data: { testId: test.id, attemptId: attempt.id, deadlineAt: attempt.deadlineAt },
    dedupe: `low:${attempt.id}`,
  }),
  testFinished: (test: TestInfo, attempt: Attempt, scoreOpen: boolean): NotificationMessage => {
    let result = scoreText(attempt);
    if (!scoreOpen) result = 'natija keyinroq e’lon qilinadi.';
    else if (attempt.status === AttemptStatus.NEEDS_REVIEW) result = 'ochiq savollar tekshirilgach, yakuniy ball chiqadi.';
    return {
      type: NotificationType.TEST_FINISHED,
      title: 'Test yakunlandi',
      body: `«${test.title}»: ${result}`,
      data: { testId: test.id, attemptId: attempt.id },
      dedupe: `finished:${attempt.id}`,
    };
  },
  needsReview: (test: TestInfo, attempt: Attempt): NotificationMessage => ({
    type: NotificationType.NEEDS_REVIEW,
    title: 'Tekshirish kerak',
    body: `«${test.title}» testida qo‘lda baholanadigan javob bor.`,
    data: { testId: test.id, attemptId: attempt.id },
    dedupe: `review:${attempt.id}`,
  }),
  resultUpdated: (test: TestInfo, attempt: Attempt): NotificationMessage => ({
    type: NotificationType.RESULT_UPDATED,
    title: 'Natija yangilandi',
    body: `«${test.title}»: ${scoreText(attempt)}`,
    data: { testId: test.id, attemptId: attempt.id },
  }),
  violation: (test: TestInfo, attempt: Attempt, studentName: string, type: ViolationType, count: number, finished: boolean): NotificationMessage => ({
    type: NotificationType.VIOLATION,
    title: 'Qoidabuzarlik',
    body: `${studentName}, «${test.title}»: ${type}. Jami: ${count}.${finished ? ' Test avtomatik yakunlandi.' : ''}`,
    data: { testId: test.id, attemptId: attempt.id },
    dedupe: `violation:${attempt.id}:${finished ? 'end' : 'first'}`,
  }),
};
