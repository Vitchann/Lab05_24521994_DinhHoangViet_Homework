import mongoose from 'mongoose';
import { CommunityAppealDraft } from '../models/CommunityAppealDraft.js';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { HttpError } from '../middleware/http-error.js';

export async function listOwnDrafts(ownerHash) {
  return CommunityAppealDraft.find({ createdByHash: ownerHash })
    .select('-createdByHash -__v')
    .sort({ updatedAt: -1, _id: -1 })
    .lean();
}

export async function createDraft(input, ownerHash) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'INVALID_DRAFT', 'Draft input must be a JSON object.');
  }
  const allowed = new Set(['title', 'body', 'evidenceReelIds']);
  const unknown = Object.keys(input).find((key) => !allowed.has(key));
  if (unknown) throw new HttpError(400, 'INVALID_DRAFT', `Unsupported draft field: ${unknown}.`);
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (title.length < 3 || title.length > 160 || body.length < 20 || body.length > 5000) {
    throw new HttpError(400, 'INVALID_DRAFT', 'Title must be 3–160 characters and body must be 20–5000 characters.');
  }
  const evidenceReelIds = input.evidenceReelIds ?? [];
  if (!Array.isArray(evidenceReelIds) || evidenceReelIds.length > 10
    || evidenceReelIds.some((id) => typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id))
    || new Set(evidenceReelIds).size !== evidenceReelIds.length) {
    throw new HttpError(400, 'INVALID_DRAFT', 'Provide up to 10 unique evidence reel IDs.');
  }
  const validIds = evidenceReelIds.map((id) => new mongoose.Types.ObjectId(id));
  if (validIds.length) {
    const count = await EvidenceReel.countDocuments({ _id: { $in: validIds } });
    if (count !== validIds.length) throw new HttpError(400, 'UNKNOWN_EVIDENCE', 'Every attached evidence reel must exist.');
  }
  const draft = await CommunityAppealDraft.create({
    title,
    body,
    claims: [{ text: body, verificationStatus: 'unverified' }],
    evidenceReelIds: validIds,
    createdByHash: ownerHash,
  });
  return draft.toObject({ transform: (_document, value) => {
    delete value.createdByHash;
    delete value.__v;
    return value;
  } });
}
