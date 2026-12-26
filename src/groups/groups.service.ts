import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { Role } from '../common/enums/index.js';
import { definedOnly } from '../common/utils/object.util.js';
import { User } from '../users/entities/user.entity.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { Group } from './entities/group.entity.js';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group) private readonly groups: Repository<Group>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  findPublic(): Promise<Pick<Group, 'id' | 'name'>[]> {
    return this.groups.find({ select: { id: true, name: true }, order: { name: 'ASC' } });
  }

  async findAll(user: User) {
    const groups = await this.groups.find({
      where: user.role === Role.TEACHER ? { teacherId: user.id } : {},
      relations: { teacher: true },
      select: { teacher: { id: true, fullName: true } },
      order: { name: 'ASC' },
    });
    if (!groups.length) return [];
    const counts = await this.users.createQueryBuilder('user')
      .select('user.groupId', 'groupId')
      .addSelect('CAST(COUNT(*) AS int)', 'count')
      .where({ groupId: In(groups.map((group) => group.id)), role: Role.STUDENT })
      .groupBy('user.groupId')
      .getRawMany<{ groupId: string; count: number }>();
    const byGroup = new Map(counts.map((row) => [row.groupId, row.count]));
    return groups.map((group) => ({ ...group, studentCount: byGroup.get(group.id) ?? 0 }));
  }

  async create(user: User, dto: CreateGroupDto): Promise<Group> {
    const teacherId = user.role === Role.TEACHER ? user.id : (dto.teacherId ?? null);
    await this.assertTeacher(teacherId);
    return this.groups.save(this.groups.create({ name: dto.name, teacherId }));
  }

  async update(user: User, id: string, dto: UpdateGroupDto): Promise<Group> {
    const isTeacher = user.role === Role.TEACHER;
    const group = await this.groups.findOneBy(isTeacher ? { id, teacherId: user.id } : { id });
    if (!group) throw new NotFoundException(MESSAGES.GROUP_NOT_FOUND);
    const patch = definedOnly(dto);
    if (isTeacher) delete patch.teacherId;
    await this.assertTeacher(patch.teacherId);
    return this.groups.save({ ...group, ...patch });
  }

  async remove(id: string): Promise<void> {
    if (await this.users.existsBy({ groupId: id })) throw new BadRequestException(MESSAGES.GROUP_NOT_EMPTY);
    if (!(await this.groups.delete(id)).affected) throw new NotFoundException(MESSAGES.GROUP_NOT_FOUND);
  }

  async assertExists(id?: string | null): Promise<void> {
    if (id && !(await this.groups.existsBy({ id }))) throw new BadRequestException(MESSAGES.GROUP_NOT_FOUND);
  }

  private async assertTeacher(id?: string | null): Promise<void> {
    if (id && !(await this.users.existsBy({ id, role: In([Role.TEACHER, Role.ADMIN]) }))) {
      throw new BadRequestException(MESSAGES.TEACHER_NOT_FOUND);
    }
  }
}
