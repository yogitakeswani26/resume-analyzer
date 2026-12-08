import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { resumeService } from '../services/resume.service';
import { completePipelineService } from '../services/completePipeline';
import { authMiddleware } from '../middleware/auth';
import { uploadLimiter } from '../middleware/rateLimiter';
import { validateFile, validatePagination, validateOptionalJobDescription, validateTargetRole } from '../utils/validators';
import { MAX_FILE_SIZE } from '../config/constants';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

// Upload and analyze a resume for the signed-in user.
router.post(
  '/upload',
  authMiddleware,
  uploadLimiter,
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          statusCode: 401,
          timestamp: new Date(),
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file provided',
          statusCode: 400,
          timestamp: new Date(),
        });
      }

      // Validate file
      validateFile(req.file);

      // Get job description from request body (optional)
      const jobDescription = validateOptionalJobDescription(req.body?.jobDescription);
      const targetRole = validateTargetRole(req.body?.targetRole);

      // Parse and store the resume, calculate text-based scores, and prepare practice prompts.
      const result = await completePipelineService.processResumeComplete(
        req.user.userId,
        req.file.originalname,
        req.file.buffer,
        req.file.originalname.split('.').pop() || 'txt',
        req.file.size,
        jobDescription,
        targetRole
      );

      res.status(201).json({
        success: true,
        data: result,
        statusCode: 201,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get user's resumes endpoint (protected)
router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          statusCode: 401,
          timestamp: new Date(),
        });
      }

      const { page, limit } = validatePagination(
        req.query.page as string | undefined,
        req.query.limit as string | undefined
      );

      const result = await resumeService.getUserResumes(
        req.user.userId,
        page,
        limit
      );

      res.status(200).json({
        success: true,
        data: result,
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get specific resume endpoint (protected)
router.get(
  '/:resumeId',
  authMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          statusCode: 401,
          timestamp: new Date(),
        });
      }

      const resume = await resumeService.getResume(req.params.resumeId, req.user.userId);

      res.status(200).json({
        success: true,
        data: resume,
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete resume endpoint (protected)
router.delete(
  '/:resumeId',
  authMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          statusCode: 401,
          timestamp: new Date(),
        });
      }

      await resumeService.deleteResume(req.params.resumeId, req.user.userId);

      res.status(200).json({
        success: true,
        data: { message: 'Resume deleted successfully' },
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
