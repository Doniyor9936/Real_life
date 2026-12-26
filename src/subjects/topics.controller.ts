import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/index.js';
import { TopicDto } from './dto/topic.dto.js';
import { SubjectsService } from './subjects.service.js';

@ApiTags('Mavzular')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('topics')
export class TopicsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TopicDto) {
    return this.subjectsService.updateTopic(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.subjectsService.removeTopic(id);
  }
}
