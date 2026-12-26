import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QUEUES } from '../common/constants/app.constants.js';
import { Question } from '../tests/entities/question.entity.js';
import { Test } from '../tests/entities/test.entity.js';
import { TestsModule } from '../tests/tests.module.js';
import { AttemptCompletionService } from './attempt-completion.service.js';
import { AttemptsController } from './attempts.controller.js';
import { AttemptsProcessor } from './attempts.processor.js';
import { AttemptsScheduler } from './attempts.scheduler.js';
import { AttemptsService } from './attempts.service.js';
import { AttemptAnswer } from './entities/attempt-answer.entity.js';
import { Attempt } from './entities/attempt.entity.js';
import { Violation } from './entities/violation.entity.js';
import { ReviewController } from './review.controller.js';
import { ReviewService } from './review.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attempt, AttemptAnswer, Violation, Question, Test]),
    BullModule.registerQueue({ name: QUEUES.ATTEMPTS }),
    TestsModule,
  ],
  controllers: [AttemptsController, ReviewController],
  providers: [AttemptsService, AttemptCompletionService, ReviewService, AttemptsProcessor, AttemptsScheduler],
})
export class AttemptsModule {}
