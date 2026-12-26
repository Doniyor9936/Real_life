import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles, Staff } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/index.js';
import { SubjectDto } from './dto/subject.dto.js';
import { TopicDto } from './dto/topic.dto.js';
import { SubjectsService } from './subjects.service.js';

@ApiTags('Fanlar')
@ApiBearerAuth()
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  findAll() {
    return this.subjectsService.findAll();
  }

  @Staff()
  @Post()
  create(@Body() dto: SubjectDto) {
    return this.subjectsService.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SubjectDto) {
    return this.subjectsService.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.subjectsService.remove(id);
  }

  @Staff()
  @Post(':id/topics')
  createTopic(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TopicDto) {
    return this.subjectsService.createTopic(id, dto);
  }
}
