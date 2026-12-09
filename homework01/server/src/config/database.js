import mongoose from 'mongoose';
import { validateMongoUri } from './env.js';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { AppealSignature } from '../models/AppealSignature.js';

export async function connectDatabase(uri, dbName) {
  validateMongoUri(uri);
  mongoose.set('bufferCommands', false);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...(dbName ? { dbName } : {}) });
  // Await actual index creation before accepting writes; unique is not a validator.
  await EvidenceReel.createIndexes();
  await AppealSignature.createIndexes();
}

export async function supportsTransactions() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(hello.setName || hello.msg === 'isdbgrid');
}
