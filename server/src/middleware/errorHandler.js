class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, _req, res, _next) {
  if (err.code === 'P2002') {
    const field = err.meta?.target ? String(err.meta.target) : 'field';
    return res.status(409).json({
      success: false,
      error: `A record with that ${field} already exists.`,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: 'Requested record was not found.',
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: 'Your session is invalid or expired. Please sign in again.',
    });
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    success: false,
    error: err.isOperational ? err.message : 'An unexpected server error occurred.',
  };

  if (err.details) {
    payload.details = err.details;
  }

  if (process.env.NODE_ENV !== 'production' && !err.isOperational) {
    console.error('[ServerError]', err);
    payload.debug = err.message;
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
