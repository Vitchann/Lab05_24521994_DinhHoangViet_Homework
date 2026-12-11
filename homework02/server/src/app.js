import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { createReadRateLimit } from './middleware/read-rate-limit.js';
import { notFound } from './middleware/not-found.js';
import evidenceRoutes from './routes/evidence-routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/v2', createReadRateLimit(), evidenceRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
