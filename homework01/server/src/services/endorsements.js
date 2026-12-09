import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { AppealSignature } from '../models/AppealSignature.js';
import { HttpError } from '../middleware/errors.js';

export async function endorseReel(reelId, voterHash) {
  // The driver's transaction helper retries transient conflicts. Keep writes sequential.
  // Failure or a missing reel rolls back the signature as well as the counter.
  return mongoose.connection.transaction(async session => {
    await AppealSignature.create([{ reelId, voterHash }], { session });
    const reel = await EvidenceReel.findByIdAndUpdate(
      reelId,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true, session }
    ).lean();
    if (!reel) throw new HttpError(404, 'Reel not found');
    return reel;
  }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
}
