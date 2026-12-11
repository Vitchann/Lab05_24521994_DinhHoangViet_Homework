import { rateLimit } from 'express-rate-limit';

export function createReadRateLimit() {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Read limit is 100 requests per minute per client IP.' } },
  });
}
