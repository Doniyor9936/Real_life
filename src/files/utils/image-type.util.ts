export interface ImageType {
  extension: string;
  mime: string;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

/** Tur fayl nomidan emas, mazmunidan aniqlanadi. SVG skript tashishi mumkin, shu sabab qabul qilinmaydi */
export function detectImageType(file: Buffer): ImageType | null {
  if (file.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) return { extension: 'png', mime: 'image/png' };
  if (file.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) return { extension: 'jpg', mime: 'image/jpeg' };
  if (file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP') return { extension: 'webp', mime: 'image/webp' };
  return null;
}
