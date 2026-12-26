import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, Relation,
  UpdateDateColumn,
} from 'typeorm';
import { ReleasePolicy, TestStatus } from '../../common/enums/index.js';
import { Subject } from '../../subjects/entities/subject.entity.js';
import { Topic } from '../../subjects/entities/topic.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Question } from './question.entity.js';
import { TestAssignment } from './test-assignment.entity.js';

@Entity('tests')
@Index(['status', 'startsAt'])
export class Test {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column('uuid')
  subjectId: string;

  @ManyToOne(() => Subject, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subjectId' })
  subject: Relation<Subject>;

  @Column({ type: 'uuid', nullable: true })
  topicId: string | null;

  @ManyToOne(() => Topic, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'topicId' })
  topic: Relation<Topic> | null;

  @Index()
  @Column('uuid')
  authorId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'authorId' })
  author: Relation<User>;

  @Column({ type: 'enum', enum: TestStatus, default: TestStatus.DRAFT })
  status: TestStatus;

  @Column({ default: false })
  hidden: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  startsAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  endsAt: Date | null;

  @Column({ type: 'int' })
  durationMinutes: number;

  @Column({ type: 'int', default: 1 })
  maxAttempts: number;

  @Column({ type: 'int', default: 60 })
  passPercent: number;

  @Column({ default: true })
  shuffleQuestions: boolean;

  @Column({ default: true })
  shuffleOptions: boolean;

  /** Shuncha qoidabuzarlikdan keyin test yakunlanadi; null — faqat qayd etiladi */
  @Column({ type: 'int', nullable: true })
  maxViolations: number | null;

  @Column({ type: 'enum', enum: ReleasePolicy, default: ReleasePolicy.AFTER_SUBMIT })
  scorePolicy: ReleasePolicy;

  @Column({ type: 'enum', enum: ReleasePolicy, default: ReleasePolicy.MANUAL })
  answersPolicy: ReleasePolicy;

  @Column({ type: 'enum', enum: ReleasePolicy, default: ReleasePolicy.MANUAL })
  solutionsPolicy: ReleasePolicy;

  @Column({ type: 'timestamptz', nullable: true })
  scoreReleasedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  answersReleasedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  solutionsReleasedAt: Date | null;

  @OneToMany(() => Question, (q) => q.test)
  questions: Relation<Question[]>;

  @OneToMany(() => TestAssignment, (a) => a.test)
  assignments: Relation<TestAssignment[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
