export enum Role {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
}

export enum UserStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  BLOCKED = 'BLOCKED',
}

export enum TestStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum QuestionType {
  SINGLE = 'SINGLE',
  MULTIPLE = 'MULTIPLE',
  OPEN = 'OPEN',
}

/** Natija / to'g'ri javob / yechim qachon ochilishi */
export enum ReleasePolicy {
  AFTER_SUBMIT = 'AFTER_SUBMIT',
  AFTER_END = 'AFTER_END',
  MANUAL = 'MANUAL',
}

export enum AttemptStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  NEEDS_REVIEW = 'NEEDS_REVIEW',
  GRADED = 'GRADED',
}

export enum FinishReason {
  SUBMITTED = 'SUBMITTED',
  TIMEOUT = 'TIMEOUT',
  VIOLATIONS = 'VIOLATIONS',
}

export enum ViolationType {
  TAB_SWITCH = 'TAB_SWITCH',
  PAGE_LEAVE = 'PAGE_LEAVE',
  COPY = 'COPY',
  PASTE = 'PASTE',
  FULLSCREEN_EXIT = 'FULLSCREEN_EXIT',
}

export enum OtpPurpose {
  REGISTER = 'REGISTER',
  RESET = 'RESET',
}

export enum NotificationType {
  TEST_ASSIGNED = 'TEST_ASSIGNED',
  TEST_STARTING = 'TEST_STARTING',
  TEST_ENDING = 'TEST_ENDING',
  LOW_TIME = 'LOW_TIME',
  TEST_FINISHED = 'TEST_FINISHED',
  NEEDS_REVIEW = 'NEEDS_REVIEW',
  RESULT_RELEASED = 'RESULT_RELEASED',
  RESULT_UPDATED = 'RESULT_UPDATED',
  VIOLATION = 'VIOLATION',
}

export enum AuditEntity {
  USER = 'user',
  TEST = 'test',
  QUESTION = 'question',
  ATTEMPT = 'attempt',
}

export enum AuditAction {
  USER_CREATE = 'user.create',
  USER_UPDATE = 'user.update',
  TEST_CREATE = 'test.create',
  TEST_UPDATE = 'test.update',
  TEST_DELETE = 'test.delete',
  TEST_STATUS = 'test.status',
  TEST_HIDE = 'test.hide',
  TEST_RELEASE = 'test.release',
  TEST_ASSIGN = 'test.assign',
  QUESTION_CREATE = 'question.create',
  QUESTION_UPDATE = 'question.update',
  QUESTION_DELETE = 'question.delete',
  ATTEMPT_GRADE = 'attempt.grade',
}

/** O'quvchiga ko'rinadigan test holati */
export enum StudentTestState {
  UPCOMING = 'UPCOMING',
  AVAILABLE = 'AVAILABLE',
  IN_PROGRESS = 'IN_PROGRESS',
  NO_ATTEMPTS_LEFT = 'NO_ATTEMPTS_LEFT',
  ENDED = 'ENDED',
}

export enum ReleaseItem {
  SCORE = 'score',
  ANSWERS = 'answers',
  SOLUTIONS = 'solutions',
}

export enum ReportType {
  RESULTS = 'results',
  RATING = 'rating',
}

export enum ExportFormat {
  CSV = 'csv',
  XLSX = 'xlsx',
  PDF = 'pdf',
}
