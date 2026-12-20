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
 * Returns JSON in the shape { message, errors? } with no stack traces.
 */
export function errorHandler(err, req, res, _next) {
  // Payload exceeds express.json({ limit })
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request payload too large" });
  }

  // Malformed JSON request body from express.json()
  if (err.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400 && "body" in err)) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  // MongoDB duplicate-key error (e.g. duplicate email)
  if (err.code === 11000) {
    const isEmail = Boolean(err.keyPattern?.email || err.keyValue?.email);
    return res.status(409).json({
      message: isEmail ? "Email already registered" : "Duplicate value",
    });
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      message: "Validation failed",
      errors,
    });
  }

  // Mongoose invalid ObjectId / type cast error
  if (err.name === "CastError") {
    return res.status(400).json({
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === "production";

  if (statusCode >= 500 && !isProd) {
    console.error(err);
  }

  const payload = {
    message: statusCode >= 500 && isProd ? "Internal server error" : err.message || "Internal server error",
  };

  if (err.errors) {
    payload.errors = err.errors;
  }

  return res.status(statusCode).json(payload);
}
