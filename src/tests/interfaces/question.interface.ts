import { QuestionType } from '../../common/enums/index.js';

export interface Option {
  id: string;
  text: string;
  imageUrl: string | null;
  isCorrect: boolean;
}

/** Urinish boshlanganda olinadigan nusxa: keyingi tahrir eski natijani buzmaydi */
export interface SnapshotQuestion {
  id: string;
  type: QuestionType;
  text: string;
  imageUrl: string | null;
  points: number;
  options: Option[];
  acceptedAnswers: string[];
}
