import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { SubjectDto } from './dto/subject.dto.js';
import { TopicDto } from './dto/topic.dto.js';
import { Subject } from './entities/subject.entity.js';
import { Topic } from './entities/topic.entity.js';

@Injectable()
export class SubjectsService {
  constructor(
    @InjectRepository(Subject) private readonly subjects: Repository<Subject>,
    @InjectRepository(Topic) private readonly topics: Repository<Topic>,
  ) {}

  findAll(): Promise<Subject[]> {
    return this.subjects.find({ relations: { topics: true }, order: { name: 'ASC', topics: { name: 'ASC' } } });
  }

  create(dto: SubjectDto) {
    return this.subjects.save({ name: dto.name });
  }

  async update(id: string, dto: SubjectDto) {
    if (!(await this.subjects.update(id, dto)).affected) throw new NotFoundException(MESSAGES.SUBJECT_NOT_FOUND);
    return { id, ...dto };
  }

  async remove(id: string): Promise<void> {
    if (!(await this.subjects.delete(id)).affected) throw new NotFoundException(MESSAGES.SUBJECT_NOT_FOUND);
  }

  async createTopic(subjectId: string, dto: TopicDto) {
    if (!(await this.subjects.existsBy({ id: subjectId }))) throw new NotFoundException(MESSAGES.SUBJECT_NOT_FOUND);
    return this.topics.save({ subjectId, name: dto.name });
  }

  async updateTopic(id: string, dto: TopicDto) {
    if (!(await this.topics.update(id, dto)).affected) throw new NotFoundException(MESSAGES.TOPIC_NOT_FOUND);
    return { id, ...dto };
  }

  async removeTopic(id: string): Promise<void> {
    if (!(await this.topics.delete(id)).affected) throw new NotFoundException(MESSAGES.TOPIC_NOT_FOUND);
  }

  async assertTopicBelongs(topicId: string | null, subjectId: string): Promise<void> {
    if (topicId && !(await this.topics.existsBy({ id: topicId, subjectId }))) throw new BadRequestException(MESSAGES.TOPIC_MISMATCH);
  }
}
