import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { projectAnalysisService } from '../services/projectAnalysis.service';

const router = Router();

router.post('/analyze', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = projectAnalysisService.analyze(req.body || {});
    res.status(200).json({ success: true, data: result, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

export default router;
