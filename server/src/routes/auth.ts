import { Router, Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { authLimiter } from '../middleware/rateLimiter';
import { authMiddleware } from '../middleware/auth';
import { sanitizeInput } from '../utils/validators';

const router = Router();

router.get('/export', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const data = await authService.exportUserData(req.user.userId);
    res.status(200).json({ success: true, data, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

router.delete('/account', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized', statusCode: 401 });
    const data = await authService.deleteAccount(req.user.userId);
    res.status(200).json({ success: true, data, statusCode: 200, timestamp: new Date() });
  } catch (error) {
    next(error);
  }
});

// Register endpoint
router.post('/register', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, name, password } = req.body;

    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedName = sanitizeInput(name);

    // Register user
    const result = await authService.register(
      sanitizedEmail,
      sanitizedName,
      password
    );

    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      statusCode: 201,
      timestamp: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

// Login endpoint
router.post('/login', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email).toLowerCase();

    // Login user
    const result = await authService.login(sanitizedEmail, password);

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      statusCode: 200,
      timestamp: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

// Refresh token endpoint
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
        statusCode: 400,
        timestamp: new Date(),
      });
    }

    // Refresh token
    const tokens = await authService.refreshToken(refreshToken);

    res.status(200).json({
      success: true,
      data: tokens,
      statusCode: 200,
      timestamp: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

// Get profile endpoint (protected)
router.get('/profile', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        statusCode: 401,
        timestamp: new Date(),
      });
    }

    const profile = await authService.getUserProfile(req.user.userId);

    res.status(200).json({
      success: true,
      data: profile,
      statusCode: 200,
      timestamp: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

// Update profile endpoint (protected)
router.put('/profile', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        statusCode: 401,
        timestamp: new Date(),
      });
    }

    const { name } = req.body;
    const sanitizedName = sanitizeInput(name);

    const updated = await authService.updateProfile(req.user.userId, {
      name: sanitizedName,
    });

    res.status(200).json({
      success: true,
      data: updated,
      statusCode: 200,
      timestamp: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
