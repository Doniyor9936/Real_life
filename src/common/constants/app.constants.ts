
export const API_PREFIX = 'api';
export const SWAGGER_PATH = 'docs';
export const UPLOADS_ROUTE = '/uploads';

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const DAY_MS = 24 * 60 * MINUTE_MS;

export const QUEUES = { ATTEMPTS: 'attempts', NOTIFICATIONS: 'notify' } as const;
export const JOBS = { FINISH_ATTEMPT: 'finish', WARN_LOW_TIME: 'warn', DELIVER_NOTIFICATION: 'deliver' } as const;
export const JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2 * SECOND_MS },
  removeOnComplete: true,
  removeOnFail: 1000,
};
export const WORKER_CONCURRENCY = { ATTEMPTS: 10, NOTIFICATIONS: 5 } as const;

export const PG_ERROR = { UNIQUE_VIOLATION: '23505', FOREIGN_KEY_VIOLATION: '23503' } as const;
