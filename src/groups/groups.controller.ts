import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles, Staff } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/index.js';
import { User } from '../users/entities/user.entity.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { GroupsService } from './groups.service.js';

@ApiTags('Guruhlar')
@ApiBearerAuth()
@Staff()
@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  /** Ro'yxatdan o'tish formasi uchun */
  @Public()
  @Get('public')
  findPublic() {
    return this.groupsService.findPublic();
  }

  @Get()
  findAll(@CurrentUser() user: User) {
    return this.groupsService.findAll(user);
  }

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateGroupDto) {
    return this.groupsService.create(user, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateGroupDto) {
    return this.groupsService.update(user, id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.groupsService.remove(id);
  }
}
