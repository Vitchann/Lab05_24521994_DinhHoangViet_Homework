export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status ?? 500;
  let message = status >= 500 ? 'Internal server error' : error.message;
  if (['ValidationError', 'CastError', 'StrictModeError'].includes(error.name)) {
    status = 400;
    message = 'Invalid request data';
  }
  if (error.code === 11000) {
    status = 409;
    message = 'This voter has already endorsed this reel';
  }
  if (error.code === 20 || error.codeName === 'IllegalOperation') {
    status = 503;
    message = 'Endorsements require a MongoDB replica set or sharded cluster with transaction support';
  }
  res.status(status).json({ error: message });
}
