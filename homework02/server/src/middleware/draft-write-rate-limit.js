import { rateLimit } from 'express-rate-limit';

export const draftWriteRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Draft writes are limited to 10 requests per minute per client IP.' } },
});
