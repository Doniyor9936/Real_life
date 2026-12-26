import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { JOBS, QUEUES, WORKER_CONCURRENCY } from '../common/constants/app.constants.js';
import { FinishReason } from '../common/enums/index.js';
import { AttemptCompletionService } from './attempt-completion.service.js';
import { AttemptsService } from './attempts.service.js';

@Processor(QUEUES.ATTEMPTS, { concurrency: WORKER_CONCURRENCY.ATTEMPTS })
export class AttemptsProcessor extends WorkerHost {
  constructor(
    private readonly attemptsService: AttemptsService,
    private readonly completion: AttemptCompletionService,
  ) {
    super();
  }

  async process(job: Job<{ id: string }>): Promise<void> {
    if (job.name === JOBS.FINISH_ATTEMPT) await this.completion.finish(job.data.id, FinishReason.TIMEOUT);
    if (job.name === JOBS.WARN_LOW_TIME) await this.attemptsService.warnLowTime(job.data.id);
  }
}
