import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUES, WORKER_CONCURRENCY } from '../common/constants/app.constants.js';
import { NotificationsService } from './notifications.service.js';

@Processor(QUEUES.NOTIFICATIONS, { concurrency: WORKER_CONCURRENCY.NOTIFICATIONS })
export class NotificationsProcessor extends WorkerHost {
  constructor(private readonly notificationsService: NotificationsService) {
    super();
  }

  async process(job: Job<{ id: string }>): Promise<void> {
    await this.notificationsService.deliver(job.data.id);
  }
}
