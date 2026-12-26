import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { toSkipTake } from '../common/dto/page-query.dto.js';
import { AuditAction, AuditEntity, Role, UserStatus } from '../common/enums/index.js';
import { definedOnly } from '../common/utils/object.util.js';
import { hashPassword, verifyPassword } from '../common/utils/password.util.js';
import { likePattern, normalizePhone } from '../common/utils/string.util.js';
import { GroupsService } from '../groups/groups.service.js';
import { TokensService } from '../tokens/tokens.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateMeDto } from './dto/update-me.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { User } from './entities/user.entity.js';

type PendingStudent = Pick<User, 'fullName' | 'email' | 'phone' | 'groupId' | 'passwordHash'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly groups: GroupsService,
    private readonly tokens: TokensService,
    private readonly audit: AuditService,
  ) {}

  findActive(id: string): Promise<User | null> {
    return this.users.findOneBy({ id, status: UserStatus.ACTIVE });
  }

  getProfile(id: string): Promise<User> {
    return this.users.findOneOrFail({ where: { id }, relations: { group: true } });
  }

  /** Login — email yoki telefon */
  findByLogin(login: string): Promise<User | null> {
    return this.users.findOneBy(login.includes('@') ? { email: login.toLowerCase() } : { phone: normalizePhone(login) });
  }

  async getPasswordHash(id: string): Promise<string> {
    const user = await this.users.findOneOrFail({ where: { id }, select: { id: true, passwordHash: true } });
    return user.passwordHash;
  }

  /** Tasdiqlanmagan hisob: qayta ro'yxatdan o'tilsa, ma'lumotlari yangilanadi */
  async savePendingStudent(existing: User | null, fields: PendingStudent): Promise<User> {
    if (existing) {
      await this.users.update({ id: existing.id, status: UserStatus.PENDING }, fields);
      return { ...existing, ...fields };
    }
    return this.users.save(this.users.create({ ...fields, role: Role.STUDENT, status: UserStatus.PENDING }));
  }

  async activate(id: string): Promise<void> {
    await this.users.update(id, { status: UserStatus.ACTIVE });
  }

  /** Parol o'zgarganda barcha qurilmalardagi sessiyalar yopiladi */
  async setPassword(id: string, password: string): Promise<void> {
    await this.users.update(id, { passwordHash: await hashPassword(password) });
    await this.tokens.revokeAll(id);
  }

  async changePassword(user: User, dto: ChangePasswordDto): Promise<void> {
    if (!(await verifyPassword(await this.getPasswordHash(user.id), dto.currentPassword))) {
      throw new BadRequestException(MESSAGES.CURRENT_PASSWORD_WRONG);
    }
    await this.setPassword(user.id, dto.newPassword);
  }

  async updateMe(user: User, dto: UpdateMeDto): Promise<User> {
    await this.users.save({ id: user.id, ...definedOnly(dto) });
    return this.getProfile(user.id);
  }

  /** O'qituvchi faqat o'z guruhlaridagi o'quvchilarni ko'radi */
  async findAll(actor: User, query: UserQueryDto) {
    const qb = this.users.createQueryBuilder('user').leftJoinAndSelect('user.group', 'group');
    if (actor.role === Role.TEACHER) {
      qb.andWhere('group.teacherId = :teacherId AND user.role = :student', { teacherId: actor.id, student: Role.STUDENT });
    }
    if (query.groupId) qb.andWhere('user.groupId = :groupId', { groupId: query.groupId });
    if (query.role) qb.andWhere('user.role = :role', { role: query.role });
    if (query.search) {
      qb.andWhere(
        '(user.fullName ILIKE :pattern OR user.email ILIKE :pattern OR user.phone ILIKE :pattern OR CAST(user.publicId AS text) = :exact)',
        { pattern: likePattern(query.search), exact: query.search },
      );
    }
    const { skip, take } = toSkipTake(query);
    const [items, total] = await qb.orderBy('user.fullName').addOrderBy('user.id').skip(skip).take(take).getManyAndCount();
    return { items, total };
  }

  async create(actor: User | null, dto: CreateUserDto): Promise<User> {
    const { password, ...fields } = dto;
    await this.groups.assertExists(dto.groupId);
    if (await this.users.existsBy({ email: dto.email })) throw new ConflictException(MESSAGES.LOGIN_TAKEN);
    const { id } = await this.users.save(
      this.users.create({ ...fields, status: UserStatus.ACTIVE, passwordHash: await hashPassword(password) }),
    );
    await this.audit.log({ actorId: actor?.id ?? null, action: AuditAction.USER_CREATE, entity: AuditEntity.USER, entityId: id, after: fields });
    return this.getProfile(id);
  }

  async update(actor: User, id: string, dto: UpdateUserDto): Promise<User> {
    const before = await this.users.findOneBy({ id });
    if (!before) throw new NotFoundException(MESSAGES.USER_NOT_FOUND);
    if (id === actor.id && (dto.role || dto.status)) throw new ForbiddenException(MESSAGES.SELF_ROLE_CHANGE);
    await this.groups.assertExists(dto.groupId);
    await this.users.save({ id, ...definedOnly(dto) });
    if (dto.status === UserStatus.BLOCKED) await this.tokens.revokeAll(id);
    const after = await this.users.findOneByOrFail({ id });
    await this.audit.log({ actorId: actor.id, action: AuditAction.USER_UPDATE, entity: AuditEntity.USER, entityId: id, before, after });
    return this.getProfile(id);
  }
}
