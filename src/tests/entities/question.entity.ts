import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation } from 'typeorm';
import { QuestionType } from '../../common/enums/index.js';
import { Option } from '../interfaces/question.interface.js';
import { Test } from './test.entity.js';

@Entity('questions')
@Index(['testId', 'position'])
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  testId: string;

  @ManyToOne(() => Test, (t) => t.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'testId' })
  test: Relation<Test>;

  @Column({ type: 'int' })
  position: number;

  @Column({ type: 'enum', enum: QuestionType })
  type: QuestionType;

  /** Formulalar LaTeX ko'rinishida: $x^2$ */
  @Column('text')
  text: string;

  @Column({ type: 'varchar', nullable: true })
  imageUrl: string | null;

  @Column({ type: 'float8', default: 1 })
  points: number;

  @Column({ type: 'jsonb', default: [] })
  options: Option[];

  /** Ochiq savol uchun. Bo'sh bo'lsa, o'qituvchi qo'lda baholaydi */
  @Column({ type: 'jsonb', default: [] })
  acceptedAnswers: string[];

  @Column({ type: 'text', nullable: true })
  solutionText: string | null;

  @Column({ type: 'varchar', nullable: true })
  solutionImageUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  solutionVideoUrl: string | null;
}
