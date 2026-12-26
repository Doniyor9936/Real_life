import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, Relation, UpdateDateColumn } from 'typeorm';
import { Attempt } from './attempt.entity.js';

@Entity('attempt_answers')
export class AttemptAnswer {
  @PrimaryColumn('uuid')
  attemptId: string;

  @PrimaryColumn('uuid')
  questionId: string;

  @ManyToOne(() => Attempt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attemptId' })
  attempt: Relation<Attempt>;

  @Column({ type: 'jsonb', default: [] })
  optionIds: string[];

  @Column({ type: 'text', nullable: true })
  text: string | null;

  /** null — hali baholanmagan */
  @Column({ type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  @Column({ type: 'float8', nullable: true })
  points: number | null;

  @Column({ type: 'uuid', nullable: true })
  gradedById: string | null;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
