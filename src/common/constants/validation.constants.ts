export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const FULL_NAME_MIN = 3;
export const FULL_NAME_MAX = 150;
export const EMAIL_MAX = 254;
export const NAME_MAX = 150;
export const SEARCH_MAX = 100;
export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 100;

export const PHONE_REGEX = /^\+[1-9]\d{8,14}$/;
export const OTP_LENGTH = 6;
export const OTP_REGEX = new RegExp(`^\\d{${OTP_LENGTH}}$`);

export const TEST_LIMITS = {
  TITLE: 200, DESCRIPTION: 5000, DURATION_MIN: 600, ATTEMPTS: 100, VIOLATIONS: 1000, ASSIGNED_GROUPS: 200, ASSIGNED_USERS: 1000,
} as const;
export const QUESTION_LIMITS = {
  TEXT: 10_000, OPTION_TEXT: 2000, OPTIONS_MIN: 2, OPTIONS_MAX: 20, POINTS_MIN: 0.01, POINTS_MAX: 1000,
  ACCEPTED_ANSWERS: 50, ACCEPTED_ANSWER_TEXT: 500, SOLUTION: 20_000,
} as const;
export const ANSWER_LIMITS = { PER_REQUEST: 500, TEXT: 10_000, COMMENT: 2000 } as const;

export const URL_OPTIONS = { protocols: ['http', 'https'], require_protocol: true, require_tld: false };
