import { AttemptAnswer } from '../entities/attempt-answer.entity.js';

export type GradedAnswer = Pick<AttemptAnswer, 'attemptId' | 'questionId' | 'optionIds' | 'text' | 'isCorrect' | 'points'>;
