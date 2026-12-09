import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, supportsTransactions } from '../src/config/database.js';
import { EvidenceReel } from '../src/models/EvidenceReel.js';
import { AppealSignature } from '../src/models/AppealSignature.js';
import { demoReels } from '../scripts/demoReels.js';

// mongodb-memory-server starts a REAL mongod process, not mocked MongoDB.
// The binary cache stays in the ignored project cache rather than a user profile.
process.env.MONGOMS_DOWNLOAD_DIR ??= resolve('.cache/mongodb-binaries');
const dbName = 'hw01_test_' + randomUUID().replaceAll('-', '');
const config = {
  clientOrigin: 'http://localhost:5173', nodeEnv: 'test', demoIdentityEnabled: true,
  demoIdentitySecret: randomBytes(32).toString('hex')
};
const app = createApp(config);
let replicaSet;
let standalone;
let uri;
let reel;

before(async () => {
  if (process.env.TEST_MONGODB_URI) {
    uri = process.env.TEST_MONGODB_URI;
  } else {
    replicaSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' }
    });
    uri = replicaSet.getUri();
  }
  await connectDatabase(uri, dbName);
  assert.equal(await supportsTransactions(), true, 'Integration database must support transactions');
  const build = await mongoose.connection.db.admin().command({ buildInfo: 1 });
  console.log('MongoDB binary version: ' + build.version);
  console.log('Integration tests use real MongoDB database ' + dbName);
}, { timeout: 240000 });

beforeEach(async () => {
  await AppealSignature.deleteMany({});
  await EvidenceReel.deleteMany({});
  reel = await EvidenceReel.create(demoReels[0]);
});

after(async () => {
  // Drop only the random test database selected above, never the supplied URI's database.
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  await replicaSet?.stop();
  await standalone?.stop();
});

async function voter() {
  const response = await request(app).get('/api/v2/reels').expect(200);
  const cookie = response.headers['set-cookie'][0].split(';')[0];
  assert.match(response.headers['set-cookie'][0], /HttpOnly/);
  assert.match(response.headers['set-cookie'][0], /SameSite=Strict/);
  return cookie;
}
function endorse(cookie, id = reel.id, method = 'patch') {
  const suffix = method === 'post' ? 'signatures' : 'endorse';
  return request(app)[method]('/api/v2/reels/' + id + '/' + suffix).set('Cookie', cookie);
}
async function assertCounts(expected) {
  assert.equal((await EvidenceReel.findById(reel.id)).endorsements, expected);
  assert.equal(await AppealSignature.countDocuments({ reelId: reel.id }), expected);
}

test('GET list supports combined filters, empty results, and pagination', async () => {
  await EvidenceReel.insertMany(demoReels.slice(1));
  const all = await request(app).get('/api/v2/reels').expect(200);
  assert.equal(all.body.total, 3);
  const filtered = await request(app).get('/api/v2/reels')
    .query({ player: 'Himass', tournamentStage: 'simulated-stage-b' }).expect(200);
  assert.equal(filtered.body.items.length, 1);
  assert.equal(filtered.body.items[0].verificationStatus, 'simulated');
  assert.equal(filtered.body.items[0].sourceUrl, null);
  const paged = await request(app).get('/api/v2/reels').query({ page: 2, limit: 2 }).expect(200);
  assert.equal(paged.body.items.length, 1);
  const empty = await request(app).get('/api/v2/reels').query({ tournamentStage: 'not-present' }).expect(200);
  assert.deepEqual(empty.body.items, []);
  await request(app).get('/api/v2/reels?player=Himass&player=TanVuu').expect(400);
  await request(app).get('/api/v2/reels?player[$ne]=x').expect(400);
});

test('GET detail and telemetry expose units and verification labels', async () => {
  const detail = await request(app).get('/api/v2/reels/' + reel.id).expect(200);
  assert.equal(detail.body._id, reel.id);
  const telemetry = await request(app).get('/api/v2/reels/' + reel.id + '/telemetry').expect(200);
  assert.equal(telemetry.body.fps, 60);
  assert.equal(telemetry.body.units.syncOffsetMs, 'milliseconds');
  assert.equal(telemetry.body.verificationStatus, 'simulated');
});

test('invalid ObjectIds return 400 on all required ID routes', async () => {
  await request(app).get('/api/v2/reels/not-an-id').expect(400);
  await request(app).get('/api/v2/reels/not-an-id/telemetry').expect(400);
  await endorse(await voter(), 'not-an-id').expect(400);
  await assertCounts(0);
});

test('missing reel returns 404 and rolls back attempted signature', async () => {
  const missing = new mongoose.Types.ObjectId().toString();
  await request(app).get('/api/v2/reels/' + missing).expect(404);
  await request(app).get('/api/v2/reels/' + missing + '/telemetry').expect(404);
  await endorse(await voter(), missing).expect(404);
  assert.equal(await AppealSignature.countDocuments({}), 0);
  await assertCounts(0);
});

test('successful endorsement increments once and duplicate/POST alias return 409', async () => {
  const cookie = await voter();
  const result = await endorse(cookie).expect(200);
  assert.equal(result.body.endorsements, 1);
  assert.equal(result.body.voterHash, undefined);
  await endorse(cookie).expect(409);
  await endorse(cookie, reel.id, 'post').expect(409);
  await assertCounts(1);
});

test('POST alias succeeds through the shared transaction service', async () => {
  const cookie = await voter();
  await endorse(cookie, reel.id, 'post').expect(200);
  await endorse(cookie).expect(409);
  await assertCounts(1);
});

test('12 concurrent distinct voters produce exactly 12 signatures and increments', { timeout: 60000 }, async () => {
  const cookies = await Promise.all(Array.from({ length: 12 }, () => voter()));
  const results = await Promise.all(cookies.map(cookie => endorse(cookie)));
  assert.deepEqual(results.map(result => result.status), Array(12).fill(200));
  await assertCounts(12);
});

test('12 concurrent same-voter requests produce one success and 11 conflicts', { timeout: 60000 }, async () => {
  const cookie = await voter();
  const results = await Promise.all(Array.from({ length: 12 }, () => endorse(cookie)));
  assert.equal(results.filter(result => result.status === 200).length, 1);
  assert.equal(results.filter(result => result.status === 409).length, 11);
  await assertCounts(1);
});

test('cookie tampering, forged body identity, and disallowed origin do not write', async () => {
  const cookie = await voter();
  const last = cookie.at(-1);
  const tampered = cookie.slice(0, -1) + (last === 'a' ? 'b' : 'a');
  await endorse(tampered).expect(401);
  await endorse(cookie).send({ uid: 'arbitrary-client-identity' }).expect(400);
  await endorse(cookie).set('Origin', 'https://attacker.example').expect(403);
  await assertCounts(0);
});

test('failure after signature insert rolls back both writes, and retry succeeds', async context => {
  const cookie = await voter();
  const mocked = context.mock.method(EvidenceReel, 'findByIdAndUpdate', () => ({
    lean: async () => { throw new Error('Injected failure before counter update'); }
  }));
  try {
    const response = await endorse(cookie).expect(500);
    assert.equal(response.body.error, 'Internal server error');
    await assertCounts(0);
  } finally {
    mocked.mock.restore();
  }
  await endorse(cookie).expect(200);
  await assertCounts(1);
});

test('seed CLI is repeatable and preserves endorsements and existing reels', async () => {
  await endorse(await voter()).expect(200);
  // Preserve the randomly named DB while running the real CLI against the same server.
  const seedUri = new URL(uri);
  seedUri.pathname = '/' + dbName;
  const env = { ...process.env, MONGODB_URI: seedUri.toString(),
    DEMO_IDENTITY_ENABLED: 'false', NODE_ENV: 'test' };
  for (let i = 0; i < 2; i++) {
    const output = execFileSync(process.execPath, ['scripts/seed.js'], { env, encoding: 'utf8' });
    assert.match(output, /Seeded 3/);
  }
  assert.equal(await EvidenceReel.countDocuments({}), 3);
  await assertCounts(1);
});

test('server entrypoint starts and serves real HTTP requests', { timeout: 30000 }, async () => {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  const serverUri = new URL(uri);
  serverUri.pathname = '/' + dbName;
  const child = spawn(process.execPath, ['--env-file-if-exists=.env', 'src/server.js'], {
    env: { ...process.env, MONGODB_URI: serverUri.toString(), PORT: String(port),
      NODE_ENV: 'test', DEMO_IDENTITY_ENABLED: 'false' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Server startup timed out')), 15000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', () => { clearTimeout(timer); reject(new Error('Server exited before readiness')); });
      let output = '';
      child.stdout.on('data', chunk => {
        output += chunk;
        if (output.includes('listening on port')) { clearTimeout(timer); resolve(); }
      });
    });
    const response = await fetch('http://127.0.0.1:' + port + '/api/v2/reels');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).total, 1);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
});

test('standalone MongoDB refuses endorsement with 503 and no partial writes', async () => {
  // Remove only this run's random test database before switching connections.
  assert.equal(mongoose.connection.name, dbName);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  standalone = await MongoMemoryServer.create();
  await connectDatabase(standalone.getUri(), dbName);
  assert.equal(await supportsTransactions(), false);
  reel = await EvidenceReel.create(demoReels[0]);
  await endorse(await voter()).expect(503);
  await assertCounts(0);
});
