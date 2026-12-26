import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles, Staff } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/index.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { User } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

@ApiTags('Foydalanuvchilar')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** O'qituvchi faqat o'z guruhlaridagi o'quvchilarni ko'radi */
  @Staff()
  @Get()
  findAll(@CurrentUser() actor: User, @Query() query: UserQueryDto) {
    return this.usersService.findAll(actor, query);
  }

  /** O'qituvchi yoki boshqa foydalanuvchini administrator yaratadi */
  @Roles(Role.ADMIN)
  @Post()
  create(@CurrentUser() actor: User, @Body() dto: CreateUserDto) {
    return this.usersService.create(actor, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@CurrentUser() actor: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(actor, id, dto);
  }
}
