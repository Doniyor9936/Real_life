import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { Group } from '../groups/entities/group.entity.js';
import { SubjectsModule } from '../subjects/subjects.module.js';
import { User } from '../users/entities/user.entity.js';
import { Question } from './entities/question.entity.js';
import { TestAssignment } from './entities/test-assignment.entity.js';
import { Test } from './entities/test.entity.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';
import { TestAssignmentsService } from './test-assignments.service.js';
import { TestsController } from './tests.controller.js';
import { TestsService } from './tests.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Test, Question, TestAssignment, Attempt, Group, User]), SubjectsModule],
  controllers: [TestsController, QuestionsController],
  providers: [TestsService, QuestionsService, TestAssignmentsService],
  exports: [TestsService, TestAssignmentsService],
})
export class TestsModule {}
