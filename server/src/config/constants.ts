export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
};

export const JWT_EXPIRE = process.env.JWT_EXPIRE || '15m';
export const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '7d';

export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 100;

export const GROQ_MODEL = 'mixtral-8x7b-32768';
export const GROQ_TEMP = 0.7;
export const GROQ_MAX_TOKENS = 1500;

export const TECHNICAL_KEYWORDS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express',
  'Python', 'Java', 'C++', 'SQL', 'MongoDB', 'PostgreSQL',
  'AWS', 'Docker', 'Kubernetes', 'Git', 'REST API',
];

export const SOFT_SKILLS = [
  'Communication', 'Leadership', 'Teamwork', 'Problem Solving',
  'Time Management', 'Adaptability', 'Creativity', 'Critical Thinking',
];
