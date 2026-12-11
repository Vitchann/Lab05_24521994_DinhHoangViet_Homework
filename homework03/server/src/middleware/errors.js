export function errorHandler(error, _request, response, _next) {
  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return response.status(400).json({ error: { code: 'INVALID_INPUT', message: 'The request data is invalid.' } });
  }
  if (error?.type === 'entity.too.large') return response.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  if (error?.status === 400 && error?.type === 'entity.parse.failed') return response.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } });
  return response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' } });
}

export function notFound(_request, response) {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } });
}
