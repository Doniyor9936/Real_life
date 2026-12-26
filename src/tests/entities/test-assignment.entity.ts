import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation, Unique } from 'typeorm';
import { Group } from '../../groups/entities/group.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Test } from './test.entity.js';

@Entity('test_assignments')
@Unique(['testId', 'groupId'])
@Unique(['testId', 'userId'])
export class TestAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  testId: string;

  @ManyToOne(() => Test, (t) => t.assignments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'testId' })
  test: Relation<Test>;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  groupId: string | null;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Relation<Group> | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User> | null;
}
