import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation, Unique } from 'typeorm';
import { AttemptStatus, FinishReason } from '../../common/enums/index.js';
import { Group } from '../../groups/entities/group.entity.js';
import { Test } from '../../tests/entities/test.entity.js';
import { SnapshotQuestion } from '../../tests/interfaces/question.interface.js';
import { User } from '../../users/entities/user.entity.js';

@Entity('attempts')
@Unique(['testId', 'userId', 'number'])
@Index(['status', 'deadlineAt'])
export class Attempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  testId: string;

  @ManyToOne(() => Test, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'testId' })
  test: Relation<Test>;

  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  /** Test topshirilgan paytdagi guruh (hisobot uchun) */
  @Index()
  @Column({ type: 'uuid', nullable: true })
  groupId: string | null;

  @ManyToOne(() => Group, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'groupId' })
  group: Relation<Group> | null;

  @Column({ type: 'int' })
  number: number;

  @Column({ type: 'enum', enum: AttemptStatus, default: AttemptStatus.IN_PROGRESS })
  status: AttemptStatus;

  @Column({ type: 'timestamptz' })
  startedAt: Date;

  @Column({ type: 'timestamptz' })
  deadlineAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @Column({ type: 'enum', enum: FinishReason, nullable: true })
  finishReason: FinishReason | null;

  @Column({ type: 'jsonb', select: false })
  questions: SnapshotQuestion[];

  @Column({ type: 'int', default: 0 })
  correctCount: number;

  @Column({ type: 'int', default: 0 })
  wrongCount: number;

  @Column({ type: 'int', default: 0 })
  skippedCount: number;

  @Column({ type: 'float8', default: 0 })
  score: number;

  @Column({ type: 'float8', default: 0 })
  maxScore: number;

  @Column({ type: 'float8', default: 0 })
  percent: number;

  @Column({ default: false })
  passed: boolean;

  @Column({ type: 'int', default: 0 })
  timeSpentSec: number;

  @Column({ type: 'int', default: 0 })
  violationCount: number;
}
