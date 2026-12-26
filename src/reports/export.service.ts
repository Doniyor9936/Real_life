import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { AttemptStatus, ExportFormat, ReportType } from '../common/enums/index.js';
import { appConfig, reportsConfig } from '../config/configuration.js';
import { User } from '../users/entities/user.entity.js';
import { ExportQueryDto } from './dto/export-query.dto.js';
import { toCsv } from './exporters/csv.exporter.js';
import { toPdf } from './exporters/pdf.exporter.js';
import { toXlsx } from './exporters/xlsx.exporter.js';
import { ExportColumn, ExportFile, ExportRow } from './interfaces/report.interface.js';
import { CONTENT_TYPES, RATING_COLUMNS, REPORT_TITLES, RESULT_COLUMNS, RESULT_STATE } from './reports.constants.js';
import { ReportsService } from './reports.service.js';

@Injectable()
export class ExportService {
  constructor(
    private readonly reports: ReportsService,
    @Inject(reportsConfig.KEY) private readonly config: ConfigType<typeof reportsConfig>,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  async export(user: User, query: ExportQueryDto): Promise<ExportFile> {
    const { columns, rows } = query.report === ReportType.RATING ? await this.getRating(user, query) : await this.getResults(user, query);
    return {
      contentType: CONTENT_TYPES[query.format],
      fileName: `${query.report}.${query.format}`,
      body: await this.render(query.format, REPORT_TITLES[query.report], columns, rows),
    };
  }

  private render(format: ExportFormat, title: string, columns: ExportColumn[], rows: ExportRow[]): Buffer | Promise<Buffer> {
    switch (format) {
      case ExportFormat.CSV: return toCsv(columns, rows);
      case ExportFormat.XLSX: return toXlsx(title, columns, rows);
      case ExportFormat.PDF: return toPdf(title, columns, rows);
    }
  }

  private async getRating(user: User, query: ExportQueryDto) {
    const { items, total } = await this.reports.rating(user, query, this.config.exportMaxRows, 0);
    this.assertSize(total);
    return { columns: RATING_COLUMNS, rows: items.map((item): ExportRow => ({ ...item })) };
  }

  private async getResults(user: User, query: ExportQueryDto) {
    const { items, total } = await this.reports.results(user, query, this.config.exportMaxRows, 0);
    this.assertSize(total);
    const rows = items.map(({ passed, finishedAt, ...item }): ExportRow => ({
      ...item,
      state: item.status === AttemptStatus.NEEDS_REVIEW ? RESULT_STATE.PENDING : passed ? RESULT_STATE.PASSED : RESULT_STATE.FAILED,
      minutes: Math.round((item.timeSpentSec / 60) * 10) / 10,
      finished: this.formatDate(finishedAt),
    }));
    return { columns: RESULT_COLUMNS, rows };
  }

  private assertSize(total: number): void {
    const max = this.config.exportMaxRows;
    if (total > max) throw new BadRequestException(MESSAGES.EXPORT_TOO_LARGE(max));
  }

  /** YYYY-MM-DD HH:mm */
  private formatDate(date: Date): string {
    return date.toLocaleString('sv-SE', { timeZone: this.app.timezone, dateStyle: 'short', timeStyle: 'short' });
  }
}
