import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const provenanceSchema = new Schema({
  sourceUrl: {
    type: String,
    trim: true,
    default: null,
    validate: {
      validator: (value) => value === null || /^https?:\/\//i.test(value),
      message: 'sourceUrl must use HTTP or HTTPS.',
    },
  },
  sourceName: { type: String, trim: true, maxlength: 160, default: '' },
  observedAt: { type: Date, default: null },
  timeZone: { type: String, trim: true, maxlength: 80, default: '' },
  collectionMethod: { type: String, trim: true, maxlength: 240, default: '' },
}, { _id: false });

const telemetrySchema = new Schema({
  fps: { type: Number, min: 0, max: 1000, default: null },
  verticalRecoilDeg: { type: Number, min: -180, max: 180, default: null },
  syncOffsetMs: { type: Number, min: -60000, max: 60000, default: null },
  units: {
    fps: { type: String, default: 'frames per second' },
    verticalRecoilDeg: { type: String, default: 'degrees' },
    syncOffsetMs: { type: String, default: 'milliseconds' },
  },
  provenance: { type: provenanceSchema, default: () => ({}) },
}, { _id: false });

const evidenceReelSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  videoUrl: {
    type: String,
    trim: true,
    default: null,
    validate: {
      validator: (value) => value === null || /^https?:\/\//i.test(value),
      message: 'videoUrl must use HTTP or HTTPS.',
    },
  },
  player: { type: String, required: true, trim: true, maxlength: 80 },
  tournamentStage: { type: String, required: true, trim: true, maxlength: 120 },
  telemetry: { type: telemetrySchema, default: () => ({}) },
  verificationStatus: {
    type: String,
    enum: ['simulated', 'unverified', 'verified'],
    required: true,
    default: 'unverified',
  },
  provenance: { type: provenanceSchema, default: () => ({}) },
}, { timestamps: true, strict: 'throw' });

evidenceReelSchema.index({ player: 1, tournamentStage: 1, createdAt: -1 });

export const EvidenceReel = models.EvidenceReel || model('EvidenceReel', evidenceReelSchema);
