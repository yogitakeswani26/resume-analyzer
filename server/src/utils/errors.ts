export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// Common HTTP errors
export const errors = {
  badRequest: (message: string, code?: string) =>
    new AppError(400, message, code),

  unauthorized: (message: string = 'Unauthorized', code?: string) =>
    new AppError(401, message, code),

  forbidden: (message: string = 'Forbidden', code?: string) =>
    new AppError(403, message, code),

  notFound: (message: string = 'Not found', code?: string) =>
    new AppError(404, message, code),

  conflict: (message: string = 'Conflict', code?: string) =>
    new AppError(409, message, code),

  tooManyRequests: (message: string = 'Too many requests', code?: string) =>
    new AppError(429, message, code),

  internalError: (message: string = 'Internal server error', code?: string) =>
    new AppError(500, message, code),
};

// Error handler middleware
export const errorHandler = (
  err: Error,
  req: any,
  res: any,
  next: any
) => {
  console.error('Error:', err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
      statusCode: err.statusCode,
      timestamp: new Date(),
    });
  }

  // Handle unexpected errors
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    statusCode: 500,
    timestamp: new Date(),
  });
};
