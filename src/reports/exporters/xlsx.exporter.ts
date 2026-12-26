import ExcelJS from 'exceljs';
import { ExportColumn, ExportRow } from '../interfaces/report.interface.js';

const WIDTH_RATIO = 5;

export async function toXlsx(title: string, cols: ExportColumn[], rows: ExportRow[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(title, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = cols.map((c) => ({ header: c.title, key: c.key, width: c.width / WIDTH_RATIO }));
  ws.addRows(rows);
  ws.getRow(1).font = { bold: true };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
