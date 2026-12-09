// Test-only fixture server: real Express app + real temporary MongoDB replica set.
// Requires npm ci in both client/ and server/. Never uses the user's database or .env.
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import express from '../../server/node_modules/express/index.js';
import mongoose from '../../server/node_modules/mongoose/index.js';
import memory from '../../server/node_modules/mongodb-memory-server/index.js';
import { createApp } from '../../server/src/app.js';
import { connectDatabase } from '../../server/src/config/database.js';
import { EvidenceReel } from '../../server/src/models/EvidenceReel.js';
import { demoReels } from '../../server/scripts/demoReels.js';

process.env.MONGOMS_DOWNLOAD_DIR = resolve('../server/.cache/mongodb-binaries');
const replica = await memory.MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
await connectDatabase(replica.getUri(), 'hw01_browser_test_' + randomUUID().replaceAll('-', ''));
await EvidenceReel.insertMany(Array.from({ length: 8 }, (_, index) => ({
  ...demoReels[index % 3],
  title: '[SIMULATED BROWSER TEST] Record ' + (index + 1),
  description: 'Synthetic software-test fixture. No real player footage, esports event, or measured telemetry is represented.',
  player: index % 2 ? 'TanVuu' : 'Himass',
  tournamentStage: index < 4 ? 'simulated-stage-a' : 'simulated-stage-b',
  videoUrl: index < 2 ? 'http://127.0.0.1:3101/__test/synthetic.webm' : null
})));
const testApp = express();
// Express ignores dot-directory paths by default; allow only this fixed test clip.
testApp.get('/__test/synthetic.webm', (req, res) => res.sendFile(resolve('.cache/synthetic.webm'), { dotfiles: 'allow' }));
testApp.use(createApp({
  clientOrigin: 'http://127.0.0.1:5174', nodeEnv: 'test', demoIdentityEnabled: true,
  demoIdentitySecret: randomBytes(32).toString('hex')
}));
const server = testApp.listen(3101, '127.0.0.1', () => console.log('Browser test API ready (isolated simulated data)'));
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  server.close();
  await mongoose.disconnect();
  await replica.stop();
  process.exit(0);
}
process.once('SIGTERM', close);
process.once('SIGINT', close);
