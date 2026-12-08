import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { JwtPayload } from '../types/index';

const resolveSecret = (configured: string | undefined, label: string) => {
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${label} must be configured in production`);
  }
  return randomBytes(32).toString('hex');
};

const JWT_SECRET = resolveSecret(process.env.JWT_SECRET, 'JWT_SECRET');
const JWT_REFRESH_SECRET = resolveSecret(process.env.JWT_REFRESH_SECRET, 'JWT_REFRESH_SECRET');
const JWT_EXPIRE: string = process.env.JWT_EXPIRE || '15m';
const JWT_REFRESH_EXPIRE: string = process.env.JWT_REFRESH_EXPIRE || '7d';

export const tokenUtils = {
  // Generate access token
  generateAccessToken(userId: string, email: string): string {
    // @ts-ignore - jwt.sign accepts string expiry times
    return jwt.sign(
      { userId, email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    );
  },

  // Generate refresh token
  generateRefreshToken(userId: string, email: string): string {
    // @ts-ignore - jwt.sign accepts string expiry times
    return jwt.sign(
      { userId, email },
      JWT_REFRESH_SECRET,
      { expiresIn: JWT_REFRESH_EXPIRE }
    );
  },

  // Verify access token
  verifyAccessToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
      return decoded;
    } catch (error) {
      return null;
    }
  },

  // Verify refresh token
  verifyRefreshToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as JwtPayload;
      return decoded;
    } catch (error) {
      return null;
    }
  },

  // Generate both tokens
  generateTokenPair(userId: string, email: string) {
    return {
      accessToken: this.generateAccessToken(userId, email),
      refreshToken: this.generateRefreshToken(userId, email),
    };
  },
};
