import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const banTimelineRecordSchema = new Schema({
  player: { type: String, required: true, trim: true, maxlength: 80 },
  eventType: {
    type: String,
    enum: ['reported', 'suspended', 'appealed', 'resolved', 'unknown'],
    required: true,
  },
  eventDate: { type: Date, default: null },
  summary: { type: String, required: true, trim: true, maxlength: 1000 },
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
  verificationStatus: {
    type: String,
    enum: ['simulated', 'unverified', 'verified'],
    required: true,
    default: 'unverified',
  },
}, { timestamps: true, strict: 'throw' });

banTimelineRecordSchema.index({ player: 1, eventDate: 1 });

export const BanTimelineRecord = models.BanTimelineRecord
  || model('BanTimelineRecord', banTimelineRecordSchema);
