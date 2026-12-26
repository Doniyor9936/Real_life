import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation } from 'typeorm';
import { ViolationType } from '../../common/enums/index.js';
import { Attempt } from './attempt.entity.js';

@Entity('violations')
export class Violation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  attemptId: string;

  @ManyToOne(() => Attempt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attemptId' })
  attempt: Relation<Attempt>;

  @Column({ type: 'enum', enum: ViolationType })
  type: ViolationType;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
