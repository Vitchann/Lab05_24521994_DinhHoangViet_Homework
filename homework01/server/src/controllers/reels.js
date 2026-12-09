import { listReels, getReel } from '../services/reels.js';
import { endorseReel } from '../services/endorsements.js';
import { parseFilters } from '../middleware/validate.js';

export async function list(req, res) {
  res.json(await listReels(parseFilters(req.query)));
}
export async function detail(req, res) {
  res.json(await getReel(req.params.id));
}
export async function telemetry(req, res) {
  const reel = await getReel(req.params.id);
  res.json({
    reelId: reel._id, fps: reel.fps, verticalRecoilDeg: reel.verticalRecoilDeg,
    syncOffsetMs: reel.syncOffsetMs, sourceUrl: reel.sourceUrl,
    verificationStatus: reel.verificationStatus, updatedAt: reel.updatedAt,
    units: { fps: 'frames/second', verticalRecoilDeg: 'degrees', syncOffsetMs: 'milliseconds' }
  });
}
export async function endorse(req, res) {
  res.json(await endorseReel(req.params.id, req.voterHash));
}
