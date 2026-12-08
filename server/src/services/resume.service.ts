import { db } from '../config/supabase';
import { parseResume, normalizeResumeText } from './fileParser';
import { errors } from '../utils/errors';
import { validateResumeContent } from '../utils/validators';

export const resumeService = {
  // Upload and parse resume
  async uploadResume(
    userId: string,
    fileName: string,
    fileBuffer: Buffer,
    fileType: string,
    fileSize: number
  ) {
    try {
      // Parse file based on type
      let content = await parseResume(fileBuffer, fileType);

      // Normalize and validate content
      content = normalizeResumeText(content);
      validateResumeContent(content);

      // Save resume to database
      const { data: resume, error } = await db.createResume(
        userId,
        fileName,
        content,
        fileType,
        fileSize
      );

      if (error || !resume) {
        throw errors.internalError(
          'Failed to save resume',
          'SAVE_FAILED'
        );
      }

      return {
        id: resume!.id,
        fileName: resume!.file_name,
        uploadedAt: resume!.uploaded_at,
        fileSize: resume!.file_size,
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('File')) {
        throw error;
      }
      throw errors.internalError(
        'Failed to process resume',
        'PROCESS_FAILED'
      );
    }
  },

  // Get user's resumes
  async getUserResumes(userId: string, page: number = 1, limit: number = 10) {
    const { data: resumes, error } = await db.getUserResumes(userId);

    if (error) {
      throw errors.internalError(
        'Failed to fetch resumes',
        'FETCH_FAILED'
      );
    }

    // Apply pagination
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedResumes = resumes?.slice(start, end) || [];

    return {
      resumes: paginatedResumes.map((r: any) => ({
        id: r.id,
        fileName: r.file_name,
        uploadedAt: r.uploaded_at,
        fileSize: r.file_size,
        fileType: r.file_type,
      })),
      pagination: {
        page,
        limit,
        total: resumes?.length || 0,
        pages: Math.ceil((resumes?.length || 0) / limit),
      },
    };
  },

  // Get resume by ID
  async getResume(resumeId: string, userId: string) {
    const { data: resume, error } = await db.getResumeById(resumeId, userId);

    if (error || !resume) {
      throw errors.notFound('Resume not found', 'RESUME_NOT_FOUND');
    }

    return {
      id: resume!.id,
      fileName: resume!.file_name,
      content: resume!.content,
      fileType: resume!.file_type,
      uploadedAt: resume!.uploaded_at,
    };
  },

  // Delete resume
  async deleteResume(resumeId: string, userId: string) {
    const { data: resume, error } = await db.getResumeById(resumeId, userId);

    if (error || !resume) {
      throw errors.notFound('Resume not found', 'RESUME_NOT_FOUND');
    }

    // Delete resume
    const { error: deleteError } = await db.deleteResume(resumeId, userId);

    if (deleteError) {
      throw errors.internalError(
        'Failed to delete resume',
        'DELETE_FAILED'
      );
    }

    return { success: true };
  },

  // Get resume content (for analysis)
  async getResumeContent(resumeId: string, userId: string) {
    const { data: resume, error } = await db.getResumeById(resumeId, userId);

    if (error || !resume) {
      throw errors.notFound('Resume not found', 'RESUME_NOT_FOUND');
    }

    return resume!.content;
  },
};
