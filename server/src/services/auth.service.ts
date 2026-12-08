import bcryptjs from 'bcryptjs';
import { db } from '../config/supabase';
import { tokenUtils } from '../utils/jwt';
import { isValidEmail, isValidPassword } from '../utils/validators';
import { errors } from '../utils/errors';

export const authService = {
  // Register new user
  async register(email: string, name: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();

    // Validate inputs
    if (!isValidEmail(normalizedEmail)) {
      throw errors.badRequest('Invalid email format', 'INVALID_EMAIL');
    }

    if (!isValidPassword(password)) {
      throw errors.badRequest(
        'Password must be at least 8 characters with 1 uppercase, 1 number, and 1 special character',
        'WEAK_PASSWORD'
      );
    }

    if (normalizedName.length < 2) {
      throw errors.badRequest('Name must be at least 2 characters', 'SHORT_NAME');
    }

    // Check if user already exists
    const { data: existingUser, error: lookupError } = await db.getUserByEmail(normalizedEmail);
    if (lookupError) {
      throw errors.internalError('Could not verify account availability. Try again later.', 'AUTH_LOOKUP_FAILED');
    }
    if (existingUser) {
      throw errors.conflict('Email already registered', 'EMAIL_EXISTS');
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcryptjs.hash(password, saltRounds);

    // Create user
    const { data: newUser, error } = await db.createUser(
      normalizedEmail,
      normalizedName,
      passwordHash
    );

    if (error || !newUser) {
      throw errors.internalError('Failed to create user', 'USER_CREATE_FAILED');
    }

    // Generate tokens
    const tokens = tokenUtils.generateTokenPair(newUser!.id, newUser!.email);

    return {
      user: {
        id: newUser!.id,
        email: newUser!.email,
        name: newUser!.name,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  },

  // Login user
  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    // Validate inputs
    if (!isValidEmail(normalizedEmail)) {
      throw errors.badRequest('Invalid email format', 'INVALID_EMAIL');
    }

    // Get user by email
    const { data: user, error } = await db.getUserByEmail(normalizedEmail);

    if (error) {
      throw errors.internalError('Could not verify your account. Try again later.', 'AUTH_LOOKUP_FAILED');
    }

    if (!user) {
      throw errors.unauthorized(
        'Invalid email or password',
        'INVALID_CREDENTIALS'
      );
    }

    // Compare passwords
    const passwordMatch = await bcryptjs.compare(password, user.password_hash);

    if (!passwordMatch) {
      throw errors.unauthorized(
        'Invalid email or password',
        'INVALID_CREDENTIALS'
      );
    }

    // Generate tokens
    const tokens = tokenUtils.generateTokenPair(user.id, user.email);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  },

  // Refresh access token
  async refreshToken(refreshToken: string) {
    const decoded = tokenUtils.verifyRefreshToken(refreshToken);

    if (!decoded) {
      throw errors.unauthorized('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    // Generate new tokens
    const tokens = tokenUtils.generateTokenPair(decoded.userId, decoded.email);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  },

  // Get user profile
  async getUserProfile(userId: string) {
    const { data: user, error } = await db.getUserById(userId);

    if (error || !user) {
      throw errors.notFound('User not found', 'USER_NOT_FOUND');
    }

    return {
      id: user!.id,
      email: user!.email,
      name: user!.name,
      createdAt: user!.created_at,
    };
  },

  // Update user profile
  async updateProfile(userId: string, updates: any) {
    if (typeof updates?.name !== 'string' || updates.name.trim().length < 2) {
      throw errors.badRequest('Name must be at least 2 characters', 'SHORT_NAME');
    }
    const { data: user, error } = await db.updateUser(userId, updates);

    if (error || !user) {
      throw errors.internalError(
        'Failed to update profile',
        'UPDATE_FAILED'
      );
    }

    return {
      id: user!.id,
      email: user!.email,
      name: user!.name,
    };
  },

  async exportUserData(userId: string) {
    const { data: user, error: userError } = await db.getUserById(userId);
    if (userError || !user) throw errors.notFound('User not found', 'USER_NOT_FOUND');
    const { data: resumes, error: resumeError } = await db.getUserResumes(userId);
    if (resumeError) throw errors.internalError('Could not export resumes', 'EXPORT_FAILED');
    const resumeRecords = await Promise.all((resumes || []).map(async (resume: any) => {
      const [{ data: analysis }, { data: interviews }] = await Promise.all([
        db.getAnalysisByResumeId(resume.id, userId),
        db.getInterviewQuestions(resume.id, userId),
      ]);
      return { resume, analysis: analysis || null, interviewQuestions: interviews || null };
    }));
    return {
      exportedAt: new Date().toISOString(),
      account: { id: user.id, email: user.email, name: user.name, createdAt: user.created_at },
      resumes: resumeRecords,
      note: 'Export includes data currently stored by CareerLens for this account.',
    };
  },

  async deleteAccount(userId: string) {
    const { data, error } = await db.deleteUser(userId);
    if (error || !data) throw errors.internalError('Could not delete account data', 'ACCOUNT_DELETE_FAILED');
    return { deleted: true };
  },
};
