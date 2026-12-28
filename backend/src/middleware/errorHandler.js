export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';
  if (status >= 500) {
    console.error('[ERROR]', req.method, req.originalUrl, err);
  }
  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && err.details ? { details: err.details } : {}),
  });
}
