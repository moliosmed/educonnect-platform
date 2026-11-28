export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }
  if (err?.code === '23505') {
    return res.status(409).json({ error: 'A record with these values already exists.' });
  }
  if (err?.code === '23503') {
    return res.status(400).json({ error: 'The referenced record does not exist.' });
  }
  if (err?.code === '22P02' || err?.code === '22007') {
    return res.status(400).json({ error: 'Invalid value supplied.' });
  }
  console.error('[unhandled]', err);
  return res.status(500).json({ error: 'Internal server error.' });
}
