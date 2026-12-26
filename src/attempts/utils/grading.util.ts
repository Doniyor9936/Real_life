import { QuestionType, ReleasePolicy } from '../../common/enums/index.js';
import { Test } from '../../tests/entities/test.entity.js';
import { SnapshotQuestion } from '../../tests/interfaces/question.interface.js';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Katta-kichik harf, ortiqcha bo'shliq, o‘/g‘ belgisi va o'nli vergul farqi hisobga olinmaydi */
export function normalizeAnswer(s: string) {
  const t = s.normalize('NFKC').toLowerCase().replace(/[ʻʼ‘’`´]/g, "'").replace(/\s+/g, ' ').trim();
  return /^[+-]?\d+,\d+$/.test(t) ? t.replace(',', '.') : t;
}

export interface GivenAnswer { optionIds: string[]; text: string | null }
export const isBlank = (a?: GivenAnswer) => !a || (!a.optionIds.length && !a.text?.trim());

/** null — qo'lda baholash kerak. Ko'p javobli savolda barcha to'g'ri variantlar tanlanishi shart */
export function gradeAnswer(q: SnapshotQuestion, a?: GivenAnswer): boolean | null {
  if (isBlank(a)) return false;
  if (q.type === QuestionType.OPEN) {
    if (!q.acceptedAnswers.length) return null;
    const given = normalizeAnswer(a!.text ?? '');
    return q.acceptedAnswers.some((x) => normalizeAnswer(x) === given);
  }
  const correct = q.options.filter((o) => o.isCorrect).map((o) => o.id);
  const given = new Set(a!.optionIds);
  return given.size === correct.length && correct.every((id) => given.has(id));
}

export function isOpen(policy: ReleasePolicy, releasedAt: Date | null, endsAt: Date | null, afterSubmit: boolean, now = new Date()) {
  if (releasedAt) return true;
  if (policy === ReleasePolicy.AFTER_SUBMIT) return afterSubmit;
  return policy === ReleasePolicy.AFTER_END && !!endsAt && now > endsAt;
}

export const isScoreOpen = (test: Test) => isOpen(test.scorePolicy, test.scoreReleasedAt, test.endsAt, true);

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
