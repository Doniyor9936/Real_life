import { AttemptStatus, FinishReason } from '../../common/enums/index.js';

export interface ExportColumn {
  title: string;
  key: string;
  /** Nisbiy kenglik */
  width: number;
}

export type ExportRow = Record<string, string | number | null>;

export interface ExportFile {
  contentType: string;
  fileName: string;
  body: Buffer;
}

export interface ResultRow {
  id: string;
  publicId: number;
  fullName: string;
  groupName: string | null;
  testId: string;
  testTitle: string;
  number: number;
  status: AttemptStatus;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  timeSpentSec: number;
  violationCount: number;
  finishReason: FinishReason;
  finishedAt: Date;
}

export interface RatingRow {
  place: number;
  userId: string;
  publicId: number;
  fullName: string;
  groupName: string | null;
  tests: number;
  score: number;
  avgPercent: number;
}
