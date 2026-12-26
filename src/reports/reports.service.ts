import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AttemptStatus, Role } from '../common/enums/index.js';
import { User } from '../users/entities/user.entity.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { RatingRow, ResultRow } from './interfaces/report.interface.js';

/** Yig'ma hisobotlar oyna funksiyalari talab qiladi, shu sabab parametrli SQL ishlatiladi */
@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) {}

  private filter(user: User, q: ReportQueryDto) {
    const params: unknown[] = [];
    const cond = [`a.status <> '${AttemptStatus.IN_PROGRESS}'`];
    const add = (sql: string, v: unknown) => { params.push(v); cond.push(sql.replace('?', `$${params.length}`)); };
    if (user.role !== Role.ADMIN) add('t."authorId" = ?', user.id);
    if (q.testId) add('a."testId" = ?', q.testId);
    if (q.groupId) add('a."groupId" = ?', q.groupId);
    if (q.userId) add('a."userId" = ?', q.userId);
    if (q.subjectId) add('t."subjectId" = ?', q.subjectId);
    if (q.from) add('a."finishedAt" >= ?', q.from);
    if (q.to) add('a."finishedAt" <= ?', q.to);
    return { params, where: cond.join(' AND ') };
  }
  /** Har o'quvchining har test bo'yicha eng yaxshi, to'liq baholangan urinishi */
  private best(where: string) {
    return `best AS (SELECT DISTINCT ON (a."testId", a."userId") a.* FROM attempts a JOIN tests t ON t.id = a."testId"
      WHERE ${where} AND a.status = '${AttemptStatus.GRADED}' ORDER BY a."testId", a."userId", a.percent DESC, a."timeSpentSec")`;
  }

  async results(user: User, q: ReportQueryDto, limit = q.limit, offset = (q.page - 1) * q.limit): Promise<{ items: ResultRow[]; total: number }> {
    const { where, params } = this.filter(user, q);
    const from = `FROM attempts a JOIN tests t ON t.id = a."testId" JOIN users u ON u.id = a."userId" LEFT JOIN groups g ON g.id = a."groupId" WHERE ${where}`;
    const [{ total }] = await this.dataSource.query(`SELECT count(*)::int AS total ${from}`, params);
    const items = await this.dataSource.query(
      `SELECT a.id, u."publicId", u."fullName", g.name AS "groupName", a."testId", t.title AS "testTitle", a.number, a.status,
        a."correctCount", a."wrongCount", a."skippedCount", a.score, a."maxScore", a.percent, a.passed, a."timeSpentSec",
        a."violationCount", a."finishReason", a."finishedAt"
       ${from} ORDER BY a."finishedAt" DESC, a.id LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
    return { items, total };
  }

  async summary(user: User, q: ReportQueryDto) {
    const { where, params } = this.filter(user, q);
    const agg = `count(*)::int AS participants, round(avg(b.percent)::numeric, 2)::float8 AS "avgPercent", round(avg(b.score)::numeric, 2)::float8 AS "avgScore",
      min(b.percent) AS "minPercent", max(b.percent) AS "maxPercent", round(100.0 * count(*) FILTER (WHERE b.passed) / nullif(count(*), 0), 2)::float8 AS "passRate"`;
    const [overall] = await this.dataSource.query(`WITH ${this.best(where)} SELECT ${agg} FROM best b`, params);
    const byGroup = await this.dataSource.query(
      `WITH ${this.best(where)} SELECT g.id AS "groupId", g.name AS "groupName", ${agg} FROM best b LEFT JOIN groups g ON g.id = b."groupId" GROUP BY g.id, g.name ORDER BY "avgPercent" DESC`, params);
    const byTest = await this.dataSource.query(
      `WITH ${this.best(where)} SELECT t.id AS "testId", t.title, ${agg} FROM best b JOIN tests t ON t.id = b."testId" GROUP BY t.id, t.title ORDER BY t.title`, params);
    const [{ pending }] = await this.dataSource.query(
      `SELECT count(*)::int AS pending FROM attempts a JOIN tests t ON t.id = a."testId" WHERE ${where} AND a.status = '${AttemptStatus.NEEDS_REVIEW}'`, params);
    // Savollar qiyinligi: eng qiyini birinchi
    const questions = q.testId ? await this.dataSource.query(
      `WITH ${this.best(where)} SELECT q.id AS "questionId", q.position, q.text, count(*)::int AS answers,
        round(100.0 * count(*) FILTER (WHERE x."isCorrect") / count(*), 2)::float8 AS "correctRate"
       FROM best b JOIN attempt_answers x ON x."attemptId" = b.id JOIN questions q ON q.id = x."questionId"
       GROUP BY q.id ORDER BY "correctRate", q.position`, params) : undefined;
    return { overall, pendingReview: pending, byGroup, byTest, questions };
  }

  async rating(user: User, q: ReportQueryDto, limit = q.limit, offset = (q.page - 1) * q.limit): Promise<{ items: RatingRow[]; total: number }> {
    const { where, params } = this.filter(user, q);
    const rows: (RatingRow & { total: number })[] = await this.dataSource.query(
      `WITH ${this.best(where)}, r AS (SELECT b."userId", count(*)::int AS tests, round(sum(b.score)::numeric, 2)::float8 AS score,
         round(avg(b.percent)::numeric, 2)::float8 AS "avgPercent" FROM best b GROUP BY b."userId")
       SELECT rank() OVER (ORDER BY r.score DESC, r."avgPercent" DESC)::int AS place, u.id AS "userId", u."publicId", u."fullName", g.name AS "groupName",
         r.tests, r.score, r."avgPercent", count(*) OVER ()::int AS total
       FROM r JOIN users u ON u.id = r."userId" LEFT JOIN groups g ON g.id = u."groupId"
       ORDER BY place, u."fullName" LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
    return { items: rows.map(({ total: _, ...row }) => row), total: rows[0]?.total ?? 0 };
  }
}
