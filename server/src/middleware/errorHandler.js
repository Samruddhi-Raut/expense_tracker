/**
 * 404 handler for unmatched routes.
 */
export function notFound(req, res, next) {
  const error = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Central error-handling middleware.
 * Returns JSON in the shape { message, errors? }.
 */
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const payload = {
    message: err.message || "Internal server error",
  };

  if (err.errors) {
    payload.errors = err.errors;
  }

  res.status(statusCode).json(payload);
}
