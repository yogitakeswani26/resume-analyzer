import { Router, Request, Response, NextFunction } from 'express';
import { analysisService } from '../services/analysis.service';
import { resumeService } from '../services/resume.service';
import { authMiddleware } from '../middleware/auth';
import { analysisLimiter } from '../middleware/rateLimiter';
import { validateJobDescription, validateOptionalJobDescription, validateResumeVersionText, validateTargetRole } from '../utils/validators';

const router = Router();

router.post('/improve-bullet', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const result = analysisService.improveBullet(req.body?.original, req.body?.actionVerb);
    res.status(200).json({ success: true, data: result, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.post('/analyze', authMiddleware, analysisLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resumeId = String(req.body?.resumeId || '');
    if (!resumeId || !req.user) {
      return res.status(400).json({ success: false, error: 'Resume ID is required', statusCode: 400 });
    }
    const resumeContent = await resumeService.getResumeContent(resumeId, req.user.userId);
    const jobDescription = validateOptionalJobDescription(req.body?.jobDescription);
    const result = await analysisService.analyzeResume(resumeContent, jobDescription);
    const saved = await analysisService.saveAnalysis(resumeId, req.user.userId, result);
    res.status(200).json({ success: true, data: { ...result, id: saved.id }, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.get('/:resumeId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    await resumeService.getResumeContent(req.params.resumeId, req.user.userId);
    const analysis = await analysisService.getAnalysis(req.params.resumeId, req.user.userId);
    res.status(200).json({ success: true, data: analysis, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.post('/improvements/:resumeId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const content = await resumeService.getResumeContent(req.params.resumeId, req.user.userId);
    const improvements = await analysisService.generateImprovements(content);
    res.status(200).json({ success: true, data: { improvements }, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.post('/compare/:resumeId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const { jobDescription } = req.body || {};
    validateJobDescription(jobDescription);
    const targetRole = validateTargetRole(req.body?.targetRole);
    const content = await resumeService.getResumeContent(req.params.resumeId, req.user.userId);
    const comparison = await analysisService.compareWithJobDescription(content, jobDescription, targetRole);
    res.status(200).json({ success: true, data: comparison, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.post('/tailor/:resumeId', authMiddleware, analysisLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const { jobDescription } = req.body || {};
    validateJobDescription(jobDescription);
    const targetRole = validateTargetRole(req.body?.targetRole);
    const content = await resumeService.getResumeContent(req.params.resumeId, req.user.userId);
    const result = await analysisService.tailorResume(content, jobDescription, targetRole);
    res.status(200).json({ success: true, data: result, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.post('/compare-versions', authMiddleware, analysisLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const { previousText, currentText } = req.body || {};
    validateResumeVersionText(previousText);
    validateResumeVersionText(currentText);
    const jobDescription = validateOptionalJobDescription(req.body?.jobDescription) || '';
    const result = analysisService.compareResumeVersions(previousText, currentText, jobDescription);
    res.status(200).json({ success: true, data: result, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

export default router;
