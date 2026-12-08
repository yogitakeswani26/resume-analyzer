import { Router, Request, Response, NextFunction } from 'express';
import { interviewService } from '../services/interview.service';
import { resumeService } from '../services/resume.service';
import { authMiddleware } from '../middleware/auth';
import { validateOptionalJobDescription, validateTargetRole } from '../utils/validators';

const router = Router();

// Generate interview questions endpoint (protected)
router.post(
  '/questions/:resumeId',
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

      // Generate deterministic prompts from the resume and optional job description.
      const jobDescription = validateOptionalJobDescription(req.body?.jobDescription) || '';
      const questions = interviewService.generateInterviewQuestions(
        resumeContent,
        validateTargetRole(req.body?.targetRole),
        jobDescription
      );

      // Save to database
      await interviewService.saveInterviewQuestions(
        req.params.resumeId,
        req.user.userId,
        questions
      );

      res.status(201).json({
        success: true,
        data: { questions, count: questions.length },
        statusCode: 201,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get interview questions endpoint (protected)
router.get(
  '/questions/:resumeId',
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

      const record = await interviewService.getInterviewQuestions(
        req.params.resumeId,
        req.user.userId
      );

      res.status(200).json({
        success: true,
        data: record,
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Generate technical questions endpoint (protected)
router.post(
  '/technical/:resumeId',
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

      const { skills } = req.body;

      if (!skills) {
        return res.status(400).json({
          success: false,
          error: 'Skills are required',
          statusCode: 400,
          timestamp: new Date(),
        });
      }

      const questions = await interviewService.generateTechnicalQuestions(
        skills
      );

      res.status(201).json({
        success: true,
        data: { questions, count: questions.length },
        statusCode: 201,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Generate behavioral questions endpoint (protected)
router.post(
  '/behavioral/:resumeId',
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

      const { experience } = req.body;

      if (!experience) {
        return res.status(400).json({
          success: false,
          error: 'Experience is required',
          statusCode: 400,
          timestamp: new Date(),
        });
      }

      const questions = await interviewService.generateBehavioralQuestions(
        experience
      );

      res.status(201).json({
        success: true,
        data: { questions, count: questions.length },
        statusCode: 201,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

// Evaluate mock answer endpoint (protected)
router.post(
  '/evaluate',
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

      const { question, answer } = req.body;

      if (!question || !answer) {
        return res.status(400).json({
          success: false,
          error: 'Question and answer are required',
          statusCode: 400,
          timestamp: new Date(),
        });
      }

      const evaluation = await interviewService.evaluateMockAnswer(
        question,
        answer
      );

      res.status(200).json({
        success: true,
        data: evaluation,
        statusCode: 200,
        timestamp: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
