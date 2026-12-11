import { Router } from 'express';
import { getReel, getTelemetry, listBanTimeline, listReels } from '../controllers/evidence-controller.js';
import { validateReelId } from '../middleware/validate-reel-id.js';

const router = Router();

router.get('/reels', listReels);
router.get('/reels/:id', validateReelId, getReel);
router.get('/reels/:id/telemetry', validateReelId, getTelemetry);
router.get('/ban-timeline', listBanTimeline);

export default router;
