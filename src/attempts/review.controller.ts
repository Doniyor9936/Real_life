import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Staff } from '../common/decorators/roles.decorator.js';
import { User } from '../users/entities/user.entity.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { ReviewService } from './review.service.js';

@ApiTags('Tekshirish (o‘qituvchi)')
@ApiBearerAuth()
@Staff()
@Controller('review/attempts')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.reviewService.findOne(user, id);
  }

  @Patch(':id/answers/:questionId')
  grade(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() dto: GradeAnswerDto,
  ) {
    return this.reviewService.grade(user, id, questionId, dto);
  }
}
