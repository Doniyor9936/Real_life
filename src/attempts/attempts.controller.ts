import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/index.js';
import { User } from '../users/entities/user.entity.js';
import { AttemptsService } from './attempts.service.js';
import { ReportViolationDto } from './dto/report-violation.dto.js';
import { SaveAnswersDto } from './dto/save-answers.dto.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@ApiTags('Test topshirish (o‘quvchi)')
@ApiBearerAuth()
@Roles(Role.STUDENT)
@Controller()
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get('my/tests')
  findMyTests(@CurrentUser() user: User) {
    return this.attemptsService.findMyTests(user);
  }

  @Get('my/attempts')
  findHistory(@CurrentUser() user: User) {
    return this.attemptsService.findHistory(user);
  }

  /** Boshlash yoki uzilib qolgan urinishni davom ettirish */
  @Post('tests/:id/attempts')
  @HttpCode(HttpStatus.OK)
  start(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.attemptsService.start(user, id);
  }

  /** Jarayonda — savollar, yakunlangach — natija */
  @Get('attempts/:id')
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.attemptsService.findOne(user, id);
  }

  /** Avtosaqlash: bitta yoki bir nechta javob */
  @Put('attempts/:id/answers')
  saveAnswers(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveAnswersDto) {
    return this.attemptsService.saveAnswers(user, id, dto.answers);
  }

  @Post('attempts/:id/submit')
  @HttpCode(HttpStatus.OK)
  submit(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto?: SubmitAttemptDto) {
    return this.attemptsService.submit(user, id, dto?.answers);
  }

  /** Sahifadan chiqish, nusxalash kabi holatni qayd etish */
  @Post('attempts/:id/violations')
  @HttpCode(HttpStatus.OK)
  reportViolation(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReportViolationDto) {
    return this.attemptsService.reportViolation(user, id, dto.type);
  }
}
