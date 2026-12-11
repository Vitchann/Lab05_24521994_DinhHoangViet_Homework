import { EvidenceReel } from '../models/EvidenceReel.js';
import { BanTimelineRecord } from '../models/BanTimelineRecord.js';
import { HttpError } from '../middleware/http-error.js';

function parsePage(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new HttpError(400, 'INVALID_QUERY', 'Pagination values must be positive integers.');
  const parsed = Number(value);
  if (parsed < 1 || parsed > maximum) throw new HttpError(400, 'INVALID_QUERY', `Pagination values must be between 1 and ${maximum}.`);
  return parsed;
}

function requireKnownQuery(query, allowed) {
  for (const key of Object.keys(query)) {
    if (!allowed.has(key)) throw new HttpError(400, 'INVALID_QUERY', `Unsupported query parameter: ${key}.`);
    if (typeof query[key] !== 'string') throw new HttpError(400, 'INVALID_QUERY', `Query parameter ${key} must be provided once.`);
  }
}

export async function listReels(query) {
  requireKnownQuery(query, new Set(['page', 'limit', 'player', 'tournamentStage', 'verificationStatus']));
  const page = parsePage(query.page, 1, 100000);
  const limit = parsePage(query.limit, 20, 100);
  const filter = {};
  for (const key of ['player', 'tournamentStage']) {
    if (query[key] !== undefined) {
      const value = query[key].trim();
      if (!value || value.length > 120) throw new HttpError(400, 'INVALID_QUERY', `Invalid ${key} filter.`);
      filter[key] = value;
    }
  }
  if (query.verificationStatus !== undefined) {
    if (!['simulated', 'unverified', 'verified'].includes(query.verificationStatus)) {
      throw new HttpError(400, 'INVALID_QUERY', 'Unsupported verificationStatus filter.');
    }
    filter.verificationStatus = query.verificationStatus;
  }

  const [items, total] = await Promise.all([
    EvidenceReel.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    EvidenceReel.countDocuments(filter),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getReel(id) {
  const reel = await EvidenceReel.findById(id).lean();
  if (!reel) throw new HttpError(404, 'REEL_NOT_FOUND', 'Evidence reel was not found.');
  return reel;
}

export async function getTelemetry(id) {
  const reel = await EvidenceReel.findById(id).select('title player telemetry verificationStatus provenance').lean();
  if (!reel) throw new HttpError(404, 'REEL_NOT_FOUND', 'Evidence reel was not found.');
  return {
    reelId: reel._id,
    title: reel.title,
    player: reel.player,
    telemetry: reel.telemetry,
    verificationStatus: reel.verificationStatus,
    provenance: reel.provenance,
  };
}

export async function listBanTimeline(query) {
  requireKnownQuery(query, new Set(['page', 'limit', 'player', 'verificationStatus']));
  const page = parsePage(query.page, 1, 100000);
  const limit = parsePage(query.limit, 20, 100);
  const filter = {};
  if (query.player !== undefined) {
    const player = query.player.trim();
    if (!player || player.length > 80) throw new HttpError(400, 'INVALID_QUERY', 'Invalid player filter.');
    filter.player = player;
  }
  if (query.verificationStatus !== undefined) {
    if (!['simulated', 'unverified', 'verified'].includes(query.verificationStatus)) {
      throw new HttpError(400, 'INVALID_QUERY', 'Unsupported verificationStatus filter.');
    }
    filter.verificationStatus = query.verificationStatus;
  }
  const [items, total] = await Promise.all([
    BanTimelineRecord.find(filter).sort({ eventDate: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    BanTimelineRecord.countDocuments(filter),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}
