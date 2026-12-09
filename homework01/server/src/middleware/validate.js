import mongoose from 'mongoose';
import { HttpError } from './errors.js';

export function validateId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Invalid reel ObjectId');
  }
  next();
}

export function emptyMutationBody(req, res, next) {
  if (req.body !== undefined && (
    req.body === null || Array.isArray(req.body) ||
    typeof req.body !== 'object' || Object.keys(req.body).length > 0
  )) throw new HttpError(400, 'Endorsements accept no body fields; identity is server-managed');
  next();
}

export function parseFilters(query) {
  const allowed = new Set(['player', 'tournamentStage', 'page', 'limit']);
  if (Object.keys(query).some(key => !allowed.has(key))) throw new HttpError(400, 'Unsupported query parameter');
  const filter = {};
  if (query.player !== undefined) {
    if (typeof query.player !== 'string' || !['Himass', 'TanVuu'].includes(query.player)) {
      throw new HttpError(400, 'player must be Himass or TanVuu');
    }
    filter.player = query.player;
  }
  if (query.tournamentStage !== undefined) {
    if (typeof query.tournamentStage !== 'string' || !query.tournamentStage.trim() || query.tournamentStage.length > 100) {
      throw new HttpError(400, 'Invalid tournamentStage');
    }
    filter.tournamentStage = query.tournamentStage.trim();
  }
  function integer(value, fallback, max) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) throw new HttpError(400, 'Invalid pagination');
    const result = Number(value);
    if (!Number.isSafeInteger(result) || result > max) throw new HttpError(400, 'Invalid pagination');
    return result;
  }
  return { filter, page: integer(query.page, 1, 1000000), limit: integer(query.limit, 20, 100) };
}
