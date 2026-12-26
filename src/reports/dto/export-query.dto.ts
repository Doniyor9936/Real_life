import { IsEnum } from 'class-validator';
import { ExportFormat, ReportType } from '../../common/enums/index.js';
import { ReportQueryDto } from './report-query.dto.js';

export class ExportQueryDto extends ReportQueryDto {
  @IsEnum(ReportType)
  report: ReportType;

  @IsEnum(ExportFormat)
  format: ExportFormat;
}
