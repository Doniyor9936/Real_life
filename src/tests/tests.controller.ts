import {
  Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Staff } from '../common/decorators/roles.decorator.js';
import { TestStatus } from '../common/enums/index.js';
import { User } from '../users/entities/user.entity.js';
import { AssignTestDto } from './dto/assign-test.dto.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { CreateTestDto } from './dto/create-test.dto.js';
import { HideTestDto } from './dto/hide-test.dto.js';
import { ReleaseTestDto } from './dto/release-test.dto.js';
import { ReorderQuestionsDto } from './dto/reorder-questions.dto.js';
import { TestQueryDto } from './dto/test-query.dto.js';
import { UpdateTestDto } from './dto/update-test.dto.js';
import { QuestionsService } from './questions.service.js';
import { TestAssignmentsService } from './test-assignments.service.js';
import { TestsService } from './tests.service.js';

@ApiTags('Testlar (o‘qituvchi)')
@ApiBearerAuth()
@Staff()
@Controller('tests')
export class TestsController {
  constructor(
    private readonly testsService: TestsService,
    private readonly questionsService: QuestionsService,
    private readonly assignmentsService: TestAssignmentsService,
  ) {}

  @Get()
  findAll(@CurrentUser() user: User, @Query() query: TestQueryDto) {
    return this.testsService.findAll(user, query);
  }

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateTestDto) {
    return this.testsService.create(user, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.testsService.findOne(user, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTestDto) {
    return this.testsService.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.testsService.remove(user, id);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.testsService.setStatus(user, id, TestStatus.PUBLISHED);
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  unpublish(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.testsService.setStatus(user, id, TestStatus.DRAFT);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  archive(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.testsService.setStatus(user, id, TestStatus.ARCHIVED);
  }

  /** Testni o'quvchilardan vaqtincha yashirish yoki qayta ochish */
  @Put(':id/hidden')
  setHidden(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: HideTestDto) {
    return this.testsService.setHidden(user, id, dto.hidden);
  }

  /** Ball, to'g'ri javob yoki yechimlarni qo'lda e'lon qilish */
  @Post(':id/release')
  @HttpCode(HttpStatus.OK)
  release(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReleaseTestDto) {
    return this.testsService.release(user, id, dto);
  }

  @Put(':id/assignments')
  async assign(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignTestDto) {
    await this.assignmentsService.replace(user, await this.testsService.getManaged(user, id), dto);
    return this.testsService.findOne(user, id);
  }

  @Post(':id/questions')
  createQuestion(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateQuestionDto) {
    return this.questionsService.create(user, id, dto);
  }

  @Put(':id/questions/order')
  @HttpCode(HttpStatus.NO_CONTENT)
  reorderQuestions(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderQuestionsDto) {
    return this.questionsService.reorder(user, id, dto.questionIds);
  }
}
