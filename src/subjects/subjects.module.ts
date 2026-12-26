import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subject } from './entities/subject.entity.js';
import { Topic } from './entities/topic.entity.js';
import { SubjectsController } from './subjects.controller.js';
import { SubjectsService } from './subjects.service.js';
import { TopicsController } from './topics.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Subject, Topic])],
  controllers: [SubjectsController, TopicsController],
  providers: [SubjectsService],
  exports: [SubjectsService],
})
export class SubjectsModule {}
