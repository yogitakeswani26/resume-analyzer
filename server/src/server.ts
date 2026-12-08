import 'dotenv/config';

import app from './app';
import { initializeDatabase } from './config/supabase';
import { logger } from './utils/logger';
import { initSentry } from './config/sentry';

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const startServer = async () => {
  try {
    // Initialize error tracking
    initSentry();

    // Initialize database with retries
    logger.info('📡 Initializing database...');
    await initializeDatabase(3, 2000);
    logger.info('✅ Database initialized successfully');

    // Start Express server
    const server = app.listen(Number(PORT), HOST, () => {
      logger.info({
        msg: 'CareerLens API server started',
        port: PORT,
        host: HOST,
        environment: process.env.NODE_ENV,
      });
    });

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('🛑 SIGINT - shutting down gracefully...');
      server.close(() => {
        logger.info('✅ Server closed');
        process.exit(0);
      });
    });

    process.on('SIGTERM', async () => {
      logger.info('🛑 SIGTERM - terminating...');
      server.close(() => {
        logger.info('✅ Server terminated');
        process.exit(0);
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error({ error, msg: 'Uncaught exception' });
      process.exit(1);
    });

    process.on('unhandledRejection', (reason) => {
      logger.error({ reason, msg: 'Unhandled rejection' });
    });
  } catch (error) {
    logger.error({ error, msg: 'Server startup error' });
    process.exit(1);
  }
};

startServer();
