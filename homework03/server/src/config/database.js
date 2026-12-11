import mongoose from 'mongoose';
import { env } from './env.js';

export function connectDatabase(uri = env.mongoUri) {
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}
