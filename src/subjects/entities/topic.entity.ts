import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation, Unique } from 'typeorm';
import { Subject } from './subject.entity.js';

@Entity('topics')
@Unique(['subjectId', 'name'])
export class Topic {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  subjectId: string;

  @ManyToOne(() => Subject, (s) => s.topics, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subjectId' })
  subject: Relation<Subject>;

  @Column()
  name: string;
}
