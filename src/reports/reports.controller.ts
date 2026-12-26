import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Staff } from '../common/decorators/roles.decorator.js';
import { User } from '../users/entities/user.entity.js';
import { ExportQueryDto } from './dto/export-query.dto.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { ExportService } from './export.service.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Hisobotlar')
@ApiBearerAuth()
@Staff()
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly exportService: ExportService,
  ) {}

  @Get('results')
  results(@CurrentUser() user: User, @Query() query: ReportQueryDto) {
    return this.reportsService.results(user, query);
  }

  /** O'rtacha ball, o'tish ko'rsatkichi, guruh va test kesimi */
  @Get('summary')
  summary(@CurrentUser() user: User, @Query() query: ReportQueryDto) {
    return this.reportsService.summary(user, query);
  }

  @Get('rating')
  rating(@CurrentUser() user: User, @Query() query: ReportQueryDto) {
    return this.reportsService.rating(user, query);
  }

  /** CSV, XLSX yoki PDF fayl */
  @Get('export')
  async export(@CurrentUser() user: User, @Query() query: ExportQueryDto): Promise<StreamableFile> {
    const { body, contentType, fileName } = await this.exportService.export(user, query);
    return new StreamableFile(body, { type: contentType, disposition: `attachment; filename="${fileName}"` });
  }
}
