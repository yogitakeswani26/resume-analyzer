import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { errors } from '../utils/errors';

const TIMEOUT = 10000;
const PDF_ROW_TOLERANCE = 2.5;

interface PositionedPdfTextItem {
  str?: string;
  transform?: number[];
  width?: number;
}

interface PdfTextLine {
  y: number;
  items: Array<{ x: number; width: number; text: string }>;
}

/**
 * pdf-parse's default renderer emits text in PDF content-stream order. Some
 * generators (including Canva) store positioned blocks in a different order,
 * which can move section headings away from their content. Rebuild reading
 * order from each item's page coordinates instead.
 */
async function renderPdfPage(pageData: { getTextContent: (options: object) => Promise<{ items: PositionedPdfTextItem[] }> }): Promise<string> {
  const content = await pageData.getTextContent({
    normalizeWhitespace: true,
    disableCombineTextItems: true,
  });
  const positioned = content.items
    .filter((item) => typeof item.str === 'string' && item.str.trim() && Array.isArray(item.transform))
    .map((item) => ({
      text: item.str!.replace(/\s+/g, ' '),
      x: item.transform![4],
      y: item.transform![5],
      width: Number.isFinite(item.width) ? item.width! : 0,
    }))
    .filter((item) => item.text.trim() && Number.isFinite(item.x) && Number.isFinite(item.y))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: PdfTextLine[] = [];
  for (const item of positioned) {
    let line = lines[lines.length - 1];
    if (!line || Math.abs(line.y - item.y) > PDF_ROW_TOLERANCE) {
      line = { y: item.y, items: [] };
      lines.push(line);
    }
    line.items.push({ x: item.x, width: item.width, text: item.text });
  }

  return lines
    .map((line) => {
      const items = line.items.sort((a, b) => a.x - b.x);
      return items.reduce((text, item, index) => {
        if (index === 0) return item.text.trimStart();
        const previous = items[index - 1];
        const gap = item.x - (previous.x + previous.width);
        const separator = gap > 2 && !/^\s/.test(item.text) ? ' ' : '';
        return `${text}${separator}${item.text}`;
      }, '').trim();
    })
    .join('\n');
}

function isPDF(buffer: Buffer): boolean {
  return buffer.length >= 4 && buffer[0] === 0x25 && buffer[1] === 0x50 &&
         buffer[2] === 0x44 && buffer[3] === 0x46;
}

export async function parsePDF(buffer: Buffer): Promise<string> {
  if (!isPDF(buffer)) {
    throw errors.badRequest('Not a valid PDF', 'INVALID_PDF');
  }

  try {
    const result = await Promise.race([
      pdf(buffer, { pagerender: renderPdfPage }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('PDF timeout')), TIMEOUT)
      ),
    ]);

    return (result as any).text || '';
  } catch (error) {
    throw errors.badRequest('Failed to parse PDF', 'PDF_PARSE_ERROR');
  }
}

export async function parseDOCX(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } catch (error) {
    throw errors.badRequest('Failed to parse DOCX', 'DOCX_PARSE_ERROR');
  }
}

export async function parseTXT(buffer: Buffer): Promise<string> {
  try {
    const text = buffer.toString('utf-8').trim();
    if (!text) throw new Error('Empty file');
    return text;
  } catch (error) {
    throw errors.badRequest('Failed to parse TXT', 'TXT_PARSE_ERROR');
  }
}

export async function parseResume(buffer: Buffer, fileType: string): Promise<string> {
  const type = fileType.toLowerCase();

  switch (type) {
    case 'pdf':
      return parsePDF(buffer);
    case 'docx':
      return parseDOCX(buffer);
    case 'txt':
      return parseTXT(buffer);
    default:
      throw errors.badRequest(`Unsupported: ${type}`, 'UNSUPPORTED_TYPE');
  }
}

export function normalizeResumeText(text: string): string {
  return text
    .trim()
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ ]{2,}/g, ' ')
    .slice(0, 100000);
}
