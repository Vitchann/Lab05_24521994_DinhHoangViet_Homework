import { EvidenceReel } from '../models/EvidenceReel.js';
import { HttpError } from '../middleware/errors.js';

export async function listReels({ filter, page, limit }) {
  const [items, total] = await Promise.all([
    EvidenceReel.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    EvidenceReel.countDocuments(filter)
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getReel(id) {
  const reel = await EvidenceReel.findById(id).lean();
  if (!reel) throw new HttpError(404, 'Reel not found');
  return reel;
}
