import { Router } from 'express';
import { getReel, getTelemetry, listBanTimeline, listReels } from '../controllers/evidence-controller.js';
import { validateReelId } from '../middleware/validate-reel-id.js';
import { createReadRateLimit } from '../middleware/read-rate-limit.js';

const router = Router();

router.get('/reels', createReadRateLimit(), listReels);
router.get('/reels/:id', createReadRateLimit(), validateReelId, getReel);
router.get('/reels/:id/telemetry', createReadRateLimit(), validateReelId, getTelemetry);
router.get('/ban-timeline', createReadRateLimit(), listBanTimeline);

export default router;
