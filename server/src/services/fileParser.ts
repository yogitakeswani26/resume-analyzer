import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { errors } from '../utils/errors';

const TIMEOUT = 10000;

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
      pdf(buffer),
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
