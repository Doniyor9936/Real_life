import {
  Column, CreateDateColumn, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Relation,
} from 'typeorm';
import { Role, UserStatus } from '../../common/enums/index.js';
import { Group } from '../../groups/entities/group.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Odam o'qiy oladigan unikal ID raqam */
  @Column({ unique: true })
  @Generated('increment')
  publicId: number;

  @Column()
  fullName: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', unique: true, nullable: true })
  phone: string | null;

  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'enum', enum: Role, default: Role.STUDENT })
  role: Role;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.PENDING })
  status: UserStatus;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  groupId: string | null;

  @ManyToOne(() => Group, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'groupId' })
  group: Relation<Group> | null;

  @Column({ type: 'varchar', unique: true, nullable: true, select: false })
  telegramChatId: string | null;

  @Column({ type: 'varchar', unique: true, nullable: true, select: false })
  telegramLinkToken: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  telegramLinkExpiresAt: Date | null;

  @Column({ default: true })
  notifyEmail: boolean;

  @Column({ default: true })
  notifyTelegram: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
