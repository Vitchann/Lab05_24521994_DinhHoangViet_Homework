import mongoose from 'mongoose';

function httpUrl(value) {
  if (value === null || value === undefined || value === '') return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch { return false; }
}

const finiteNumber = { validator: Number.isFinite, message: 'Metric must be finite' };
const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  videoUrl: { type: String, default: null, maxlength: 2048, validate: httpUrl },
  player: { type: String, required: true, enum: ['Himass', 'TanVuu'] },
  tournamentStage: { type: String, required: true, trim: true, maxlength: 100 },
  fps: { type: Number, required: true, min: 0, max: 1000, validate: finiteNumber },
  verticalRecoilDeg: { type: Number, required: true, min: 0, max: 180, validate: finiteNumber },
  syncOffsetMs: { type: Number, required: true, validate: finiteNumber },
  endorsements: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  sourceUrl: { type: String, default: null, maxlength: 2048, validate: httpUrl },
  verificationStatus: { type: String, enum: ['simulated', 'unverified', 'verified'], default: 'unverified' }
}, { timestamps: true, strict: 'throw' });

schema.pre('validate', function () {
  if (this.verificationStatus === 'verified' && (!this.videoUrl || !this.sourceUrl)) {
    this.invalidate('sourceUrl', 'Verified evidence requires videoUrl and sourceUrl');
  }
});
schema.index({ player: 1, tournamentStage: 1 });
schema.index({ createdAt: -1, _id: -1 });
export const EvidenceReel = mongoose.model('EvidenceReel', schema);
