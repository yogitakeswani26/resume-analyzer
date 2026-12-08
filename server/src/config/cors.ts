import { CorsOptions } from 'cors';

const vercelPreviewOrigin = /^https:\/\/resume-analyzer-client-(?:[a-z0-9]+-)*[a-z0-9]+-yogita-keswani\.vercel\.app$/;

export function createAllowedOrigins(frontendUrl?: string, frontendUrls?: string): Set<string> {
  return new Set([
    frontendUrl || 'http://localhost:5173',
    ...(frontendUrls || '').split(',').map((origin) => origin.trim()).filter(Boolean),
    'http://localhost:5173',
    'http://localhost:5174',
  ]);
}

export function isAllowedOrigin(origin: string | undefined, allowedOrigins: Set<string>): boolean {
  return !origin || allowedOrigins.has(origin) || vercelPreviewOrigin.test(origin);
}

export function createCorsOptions(frontendUrl?: string, frontendUrls?: string): CorsOptions {
  const allowedOrigins = createAllowedOrigins(frontendUrl, frontendUrls);

  return {
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin, allowedOrigins)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}
