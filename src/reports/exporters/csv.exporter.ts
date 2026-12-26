import { ExportColumn, ExportRow } from '../interfaces/report.interface.js';

function csvCell(v: string | number | null) {
  let s = v === null ? '' : String(v);
  // Excel'da formula sifatida bajarilib ketmasligi uchun
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^\+?\d+$/.test(s)) s = `'${s}`;
  return /[",;\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
export function toCsv(cols: ExportColumn[], rows: ExportRow[]): Buffer {
  const lines = [cols.map((c) => csvCell(c.title)), ...rows.map((r) => cols.map((c) => csvCell(r[c.key] ?? null)))];
  return Buffer.from('\ufeff' + lines.map((l) => l.join(',')).join('\r\n'), 'utf8');
}
