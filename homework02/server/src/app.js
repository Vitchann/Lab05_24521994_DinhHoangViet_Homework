import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import evidenceRoutes from './routes/evidence-routes.js';
import appealDraftRoutes from './routes/appeal-draft-routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/v2', evidenceRoutes);
  app.use('/api/v2', appealDraftRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
