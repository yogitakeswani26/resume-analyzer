import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { API_PREFIX } from './config/constants';
import { createCorsOptions } from './config/cors';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

// Import routes
import authRoutes from './routes/auth';
import resumeRoutes from './routes/resumes';
import analysisRoutes from './routes/analysis';
import interviewRoutes from './routes/interview';
import atsRoutes from './routes/ats';
import projectRoutes from './routes/projects';

const app = express();

// CORS Configuration
app.use(cors(createCorsOptions(process.env.FRONTEND_URL, process.env.FRONTEND_URLS)));

// Security middleware
app.use(helmet());

// Compression middleware
app.use(compression());

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rate limiting
app.use(apiLimiter);

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CareerLens API is running',
    timestamp: new Date(),
  });
});

// API Routes
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/resumes`, resumeRoutes);
app.use(`${API_PREFIX}/analysis`, analysisRoutes);
app.use(`${API_PREFIX}/interview`, interviewRoutes);
app.use(`${API_PREFIX}/ats`, atsRoutes);
app.use(`${API_PREFIX}/projects`, projectRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.path,
    statusCode: 404,
    timestamp: new Date(),
  });
});

// Global error handler (must be last)
app.use(errorHandler);

export default app;
