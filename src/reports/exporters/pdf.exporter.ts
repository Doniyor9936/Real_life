import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { ExportColumn, ExportRow } from '../interfaces/report.interface.js';

const ASSETS = join(import.meta.dirname, '../../../assets');
const FONT_REGULAR = join(ASSETS, 'DejaVuSans.ttf');
const FONT_BOLD = join(ASSETS, 'DejaVuSans-Bold.ttf');
const MARGIN = 30;
const PADDING = 3;
const BODY_SIZE = 8;
const TITLE_SIZE = 14;
const LINE_COLOR = '#cccccc';

export function toPdf(title: string, cols: ExportColumn[], rows: ExportRow[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: MARGIN });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject);
    doc.registerFont('r', FONT_REGULAR).registerFont('b', FONT_BOLD);
    const left = MARGIN;
    const full = doc.page.width - 2 * MARGIN;
    const bottom = doc.page.height - MARGIN;
    const scale = full / cols.reduce((s, c) => s + c.width, 0);
    const draw = (cells: string[], font: string, y: number) => {
      doc.font(font).fontSize(BODY_SIZE);
      const h = Math.max(...cells.map((t, i) => doc.heightOfString(t || ' ', { width: cols[i].width * scale - 2 * PADDING }))) + 2 * PADDING;
      if (y + h > bottom) {
        doc.addPage();
        y = draw(cols.map((c) => c.title), 'b', MARGIN);
        doc.font(font).fontSize(BODY_SIZE);
      }
      let x = left;
      cells.forEach((t, i) => { doc.text(t, x + PADDING, y + PADDING, { width: cols[i].width * scale - 2 * PADDING }); x += cols[i].width * scale; });
      doc.moveTo(left, y + h).lineTo(left + full, y + h).lineWidth(0.5).strokeColor(LINE_COLOR).stroke();
      return y + h;
    };
    doc.font('b').fontSize(TITLE_SIZE).text(title, left, MARGIN);
    let y = draw(cols.map((c) => c.title), 'b', doc.y + 8);
    for (const r of rows) y = draw(cols.map((c) => String(r[c.key] ?? '')), 'r', y);
    doc.end();
  });
}
