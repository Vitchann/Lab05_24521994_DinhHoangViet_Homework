import { Router } from 'express';
import { createChatController } from '../controllers/chat-controller.js';

export function createChatRoutes({ authenticate, pusher }) {
  const router = Router();
  const controller = createChatController({ pusher });
  router.use(authenticate);
  router.get('/rooms', controller.rooms);
  router.get('/rooms/:roomId/messages', controller.history);
  router.post('/rooms/:roomId/messages', controller.send);
  router.post('/pusher/auth', controller.authorizePusher);
  return router;
}
