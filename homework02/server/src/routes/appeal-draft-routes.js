import { Router } from 'express';
import { createDemoSession, createDraft, listOwnDrafts } from '../controllers/appeal-draft-controller.js';
import { draftWriteRateLimit } from '../middleware/draft-write-rate-limit.js';
import { requireDemoIdentity, requireDemoSession } from '../middleware/demo-identity.js';
import { createReadRateLimit } from '../middleware/read-rate-limit.js';

const router = Router();

router.get('/demo-session', createReadRateLimit(), createDemoSession);
router.get('/appeal-drafts', createReadRateLimit(), requireDemoSession, listOwnDrafts);
router.post('/appeal-drafts', draftWriteRateLimit, requireDemoIdentity, createDraft);

export default router;
