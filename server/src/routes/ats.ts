import { Router, Request, Response, NextFunction } from 'express';
import { atsService } from '../services/ats.service';
import { resumeService } from '../services/resume.service';
import { authMiddleware } from '../middleware/auth';
import { validateJobDescription, validateOptionalJobDescription } from '../utils/validators';

const router = Router();

// Calculate ATS score endpoint (protected)
router.post(
  '/score/:resumeId',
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

      const jobDescription = validateOptionalJobDescription(req.body?.jobDescription);

      // Get resume content
      const resumeContent = await resumeService.getResumeContent(
        req.params.resumeId,
        req.user.userId
      );

      // Calculate ATS score
      const result = await atsService.calculateATSScore(
        resumeContent,
        jobDescription
      );

      res.status(200).json({
        success: true,
        data: {
          score: result.score,
          compatibility: result.compatibility,
          issues: result.issues,
          keywords: result.keywords,
          breakdown: result.breakdown,
          disclosure: result.disclosure,
        },
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Check ATS compatibility endpoint (protected)
router.post(
  '/check/:resumeId',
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

      // Get resume content
      const resumeContent = await resumeService.getResumeContent(
        req.params.resumeId,
        req.user.userId
      );

      // Check compatibility
      const compatibility = atsService.checkCompatibility(resumeContent);
      const issues = atsService.checkIssues(resumeContent);

      res.status(200).json({
        success: true,
        data: {
          compatibility,
          issues,
          totalChecks: compatibility.length,
          totalIssues: issues.length,
        },
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Match with job description endpoint (protected)
router.post(
  '/match/:resumeId',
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

      const { jobDescription } = req.body || {};
      validateJobDescription(jobDescription);

      // Get resume content
      const resumeContent = await resumeService.getResumeContent(
        req.params.resumeId,
        req.user.userId
      );

      // Calculate match
      const matchPercentage = atsService.matchJob(
        resumeContent,
        jobDescription
      );

      res.status(200).json({
        success: true,
        data: {
          matchPercentage: Math.round(matchPercentage),
          interpretation:
            matchPercentage >= 80
              ? 'High keyword overlap estimate'
              : matchPercentage >= 60
                ? 'Moderate keyword overlap estimate'
                : matchPercentage >= 40
                  ? 'Some keyword overlap detected'
                  : 'Limited keyword overlap detected',
          disclosure: 'Keyword overlap is a text-based estimate. It does not reproduce an employer ATS or predict an interview.',
        },
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
