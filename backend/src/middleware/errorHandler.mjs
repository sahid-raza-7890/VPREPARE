/**
 * Global Error Handler Middleware
 * Catches unhandled errors, logs them, and returns clean JSON responses.
 * Must be registered LAST in the Express middleware chain.
 */

export function errorHandler(err, req, res, _next) {
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.error('🔥 Unhandled Error:', err.message);
  console.error('   Path:', req.method, req.originalUrl);
  if (err.stack) console.error('   Stack:', err.stack.split('\n').slice(0, 3).join('\n'));
  console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
