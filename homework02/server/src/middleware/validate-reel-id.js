import mongoose from 'mongoose';
import { HttpError } from './http-error.js';

export function validateReelId(request, _response, next) {
  if (!/^[a-f\d]{24}$/i.test(request.params.id) || !mongoose.isValidObjectId(request.params.id)) {
    return next(new HttpError(400, 'INVALID_ID', 'The reel ID must be a valid ObjectId.'));
  }
  next();
}
