import { ExportFormat, ReportType } from '../common/enums/index.js';
import { ExportColumn } from './interfaces/report.interface.js';

export const REPORT_TITLES: Record<ReportType, string> = {
  [ReportType.RESULTS]: 'Test natijalari',
  [ReportType.RATING]: 'Reyting',
};
export const RESULT_STATE = { PENDING: 'Tekshirilmoqda', PASSED: 'O‘tdi', FAILED: 'O‘tmadi' } as const;

export const CONTENT_TYPES: Record<ExportFormat, string> = {
  [ExportFormat.CSV]: 'text/csv; charset=utf-8',
  [ExportFormat.XLSX]: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  [ExportFormat.PDF]: 'application/pdf',
};

export const RESULT_COLUMNS: ExportColumn[] = [
  { title: 'ID', key: 'publicId', width: 35 },
  { title: 'O‘quvchi', key: 'fullName', width: 130 },
  { title: 'Guruh', key: 'groupName', width: 70 },
  { title: 'Test', key: 'testTitle', width: 130 },
  { title: 'Urinish', key: 'number', width: 55 },
  { title: 'To‘g‘ri', key: 'correctCount', width: 45 },
  { title: 'Noto‘g‘ri', key: 'wrongCount', width: 58 },
  { title: 'Ball', key: 'score', width: 40 },
  { title: 'Maks.', key: 'maxScore', width: 40 },
  { title: 'Foiz', key: 'percent', width: 40 },
  { title: 'Holat', key: 'state', width: 65 },
  { title: 'Vaqt (daq.)', key: 'minutes', width: 50 },
  { title: 'Qoidabuzarlik', key: 'violationCount', width: 92 },
  { title: 'Yakunlangan', key: 'finished', width: 100 },
];
export const RATING_COLUMNS: ExportColumn[] = [
  { title: 'O‘rin', key: 'place', width: 40 },
  { title: 'ID', key: 'publicId', width: 40 },
  { title: 'O‘quvchi', key: 'fullName', width: 180 },
  { title: 'Guruh', key: 'groupName', width: 100 },
  { title: 'Testlar', key: 'tests', width: 50 },
  { title: 'Ball', key: 'score', width: 60 },
  { title: 'O‘rtacha foiz', key: 'avgPercent', width: 70 },
];
