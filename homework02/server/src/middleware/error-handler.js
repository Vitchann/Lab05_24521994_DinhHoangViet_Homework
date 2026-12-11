export function errorHandler(error, _request, response, _next) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  const message = status >= 500 ? 'An unexpected server error occurred.' : error.message;
  response.status(status).json({
    error: { code: error.code || 'INTERNAL_ERROR', message },
  });
}
