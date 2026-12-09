import mongoose from 'mongoose';
import { loadConfig } from '../src/config/env.js';
import { connectDatabase } from '../src/config/database.js';
import { EvidenceReel } from '../src/models/EvidenceReel.js';
import { demoReels } from './demoReels.js';

export async function seedDemoReels() {
  // Sequential, repeatable local seed; never deletes existing reels or resets counters.
  for (const reel of demoReels) {
    await EvidenceReel.updateOne(
      { title: reel.title, verificationStatus: 'simulated' },
      { $setOnInsert: reel }, { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }
}
async function main() {
  try {
    const config = loadConfig();
    await connectDatabase(config.mongoUri);
    await seedDemoReels();
    console.log('Seeded 3 explicitly simulated reels (no verified video sources).');
  } catch {
    console.error('Seed failed. Check environment configuration and MongoDB availability.');
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
// Importable by integration tests without starting a database connection.
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  await main();
}
