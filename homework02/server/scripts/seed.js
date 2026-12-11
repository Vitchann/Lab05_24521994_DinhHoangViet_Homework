import { connectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { EvidenceReel } from '../src/models/EvidenceReel.js';

const fixtures = [
  {
    title: 'Synthetic telemetry fixture — Himass',
    description: 'SIMULATED data for interface testing only; not a real recording or verified event.',
    player: 'Himass',
    tournamentStage: 'Demo stage (simulated)',
    verificationStatus: 'simulated',
    telemetry: {
      fps: 60,
      verticalRecoilDeg: 2.4,
      syncOffsetMs: 0,
      provenance: { collectionMethod: 'Synthetic fixture; no source video or event was collected.' },
    },
    provenance: { collectionMethod: 'Synthetic fixture; no real-world claim.' },
  },
  {
    title: 'Synthetic telemetry fixture — TanVuu',
    description: 'SIMULATED data for interface testing only; not a real recording or verified event.',
    player: 'TanVuu',
    tournamentStage: 'Demo stage (simulated)',
    verificationStatus: 'simulated',
    telemetry: {
      fps: 58,
      verticalRecoilDeg: 1.8,
      syncOffsetMs: 15,
      provenance: { collectionMethod: 'Synthetic fixture; no source video or event was collected.' },
    },
    provenance: { collectionMethod: 'Synthetic fixture; no real-world claim.' },
  },
];

try {
  await connectDatabase(env.mongoUri);
  for (const fixture of fixtures) {
    await EvidenceReel.updateOne(
      { title: fixture.title },
      { $setOnInsert: fixture },
      { upsert: true },
    );
  }
  console.info(`Seeded ${fixtures.length} simulated evidence fixtures.`);
  process.exitCode = 0;
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  const mongoose = await import('mongoose');
  await mongoose.default.disconnect();
}
