import * as Sentry from '@sentry/node';

export function initSentry() {
  if (!process.env.SENTRY_DSN) {
    console.warn('⚠️ SENTRY_DSN not set - error tracking disabled');
    return;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    integrations: [
      new Sentry.Integrations.Http({ tracing: true }),
      new Sentry.Integrations.OnUncaughtException(),
      new Sentry.Integrations.OnUnhandledRejection(),
    ],
  });

  console.log('✅ Sentry initialized');
}

export function reportError(error: Error, context?: Record<string, any>) {
  Sentry.captureException(error, { extra: context });
}

export function reportMetric(name: string, value: number, tags?: Record<string, string>) {
  // Can be used with performance monitoring
  console.log(`📊 ${name}: ${value}`, tags);
}
