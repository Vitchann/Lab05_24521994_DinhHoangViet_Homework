import cors from 'cors';
import express from 'express';
import { createChatRoutes } from './routes/chat-routes.js';
import { createAuthentication } from './middleware/authenticate.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp({ verifyIdToken, pusher, clientOrigin = 'http://127.0.0.1:5173' }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: clientOrigin, credentials: false }));
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api', createChatRoutes({ authenticate: createAuthentication(verifyIdToken), pusher }));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
