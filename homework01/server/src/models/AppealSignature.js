import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  reelId: { type: mongoose.Schema.Types.ObjectId, ref: 'EvidenceReel', required: true },
  voterHash: { type: String, required: true, match: /^[a-f0-9]{64}$/, select: false }
}, { timestamps: true, strict: 'throw' });

schema.index({ reelId: 1, voterHash: 1 }, { unique: true });
export const AppealSignature = mongoose.model('AppealSignature', schema);
