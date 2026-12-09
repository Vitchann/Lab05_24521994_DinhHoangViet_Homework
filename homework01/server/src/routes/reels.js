import { Router } from 'express';
import * as controller from '../controllers/reels.js';
import { validateId, emptyMutationBody } from '../middleware/validate.js';
import { demoIdentity, requireDemoVoter } from '../middleware/demoIdentity.js';

export function reelsRouter(config) {
  const router = Router();
  router.use(demoIdentity(config));
  router.get('/', controller.list);
  router.get('/:id', validateId, controller.detail);
  router.get('/:id/telemetry', validateId, controller.telemetry);
  const guards = [validateId, emptyMutationBody, requireDemoVoter(config)];
  router.patch('/:id/endorse', ...guards, controller.endorse);
  // Optional contract alias shares the exact controller and transaction service.
  router.post('/:id/signatures', ...guards, controller.endorse);
  return router;
}
