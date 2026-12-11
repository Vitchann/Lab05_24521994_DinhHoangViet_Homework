import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const appealClaimSchema = new Schema({
  text: { type: String, required: true, trim: true, maxlength: 1000 },
  verificationStatus: {
    type: String,
    enum: ['verified', 'unverified', 'simulated'],
    required: true,
  },
}, { _id: false });

const communityAppealDraftSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
  body: { type: String, required: true, trim: true, minlength: 20, maxlength: 5000 },
  claims: { type: [appealClaimSchema], default: [], maxlength: 20 },
  evidenceReelIds: [{ type: Schema.Types.ObjectId, ref: 'EvidenceReel' }],
  status: { type: String, enum: ['draft', 'archived'], default: 'draft' },
}, { timestamps: true, strict: 'throw' });

communityAppealDraftSchema.index({ status: 1, updatedAt: -1 });

export const CommunityAppealDraft = models.CommunityAppealDraft
  || model('CommunityAppealDraft', communityAppealDraftSchema);
