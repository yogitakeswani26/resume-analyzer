import { errors } from './errors';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '../config/constants';

export const isValidEmail = (email: string): boolean => {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidPassword = (password: string): boolean => {
  if (typeof password !== 'string') return false;
  if (password.length < 8) return false;
  return /[A-Z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9\s]/.test(password);
};

export const validateFile = (file: Express.Multer.File): void => {
  if (file.size > MAX_FILE_SIZE) {
    throw errors.badRequest('File too large (max 10MB)', 'FILE_TOO_LARGE');
  }

  const ext = file.originalname.split('.').pop()?.toLowerCase();
  const allowed = Object.keys(ALLOWED_MIME_TYPES);

  if (!ext || !allowed.includes(ext)) {
    throw errors.badRequest(`Invalid format. Allowed: ${allowed.join(', ')}`, 'INVALID_FILE');
  }

  if (!Object.values(ALLOWED_MIME_TYPES).includes(file.mimetype)) {
    throw errors.badRequest('Invalid file type', 'INVALID_MIME');
  }
};

export const validateResumeContent = (content: string): void => {
  if (!content?.trim()) throw errors.badRequest('Resume is empty', 'EMPTY');
  if (content.length < 100) throw errors.badRequest('Resume too short (min 100 chars)', 'SHORT');
  if (content.length > 100000) throw errors.badRequest('Resume too long (max 100K chars)', 'LONG');
};

export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/[<>]/g, '').slice(0, 10000);
};

export const validateJobDescription: (description: unknown) => asserts description is string = (description) => {
  if (typeof description !== 'string' || !description.trim()) throw errors.badRequest('Job description is empty', 'EMPTY');
  if (description.trim().length < 50) throw errors.badRequest('Job description too short (min 50 chars)', 'SHORT');
  if (description.length > 100000) throw errors.badRequest('Job description too long (max 100K chars)', 'LONG');
};

export const validateOptionalJobDescription = (description: unknown): string | undefined => {
  if (description === undefined || description === null) return undefined;
  if (typeof description !== 'string') throw errors.badRequest('Job description must be text', 'INVALID_JOB_DESCRIPTION');
  if (!description.trim()) return undefined;
  validateJobDescription(description);
  return description.trim();
};

export const validateTargetRole = (role: unknown): string => {
  if (role === undefined || role === null || role === '') return '';
  if (typeof role !== 'string') throw errors.badRequest('Target role must be text', 'INVALID_TARGET_ROLE');
  if (role.trim().length > 200) throw errors.badRequest('Target role is too long (max 200 characters)', 'TARGET_ROLE_TOO_LONG');
  return role.trim();
};

export const validateResumeVersionText: (value: unknown) => asserts value is string = (value) => {
  if (typeof value !== 'string') throw errors.badRequest('Resume version must be text', 'INVALID_RESUME_VERSION');
  if (value.length > 100000) throw errors.badRequest('Resume version is too long (max 100K characters)', 'RESUME_VERSION_TOO_LONG');
};

export const validatePagination = (
  page?: string | number,
  limit?: string | number
) => {
  let p = page ? parseInt(page as string) : 1;
  let l = limit ? parseInt(limit as string) : 10;

  if (p < 1) p = 1;
  if (l < 1 || l > 100) l = Math.min(Math.max(l, 1), 100);

  return { page: p, limit: l };
};
