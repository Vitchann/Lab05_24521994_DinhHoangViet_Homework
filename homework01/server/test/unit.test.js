import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { parseFilters } from '../src/middleware/validate.js';
import { EvidenceReel } from '../src/models/EvidenceReel.js';
import { AppealSignature } from '../src/models/AppealSignature.js';
import { demoReels } from '../scripts/demoReels.js';

const config = loadConfig({
  MONGODB_URI: 'mongodb://127.0.0.1:27017/unit_test', DEMO_IDENTITY_ENABLED: 'true',
  DEMO_IDENTITY_SECRET: randomBytes(32).toString('hex'), NODE_ENV: 'test'
});
const app = createApp(config);

test('configuration rejects missing database, weak demo secrets, and production demo', () => {
  assert.throws(() => loadConfig({}), /MONGODB_URI/);
  assert.throws(() => loadConfig({ MONGODB_URI: config.mongoUri, DEMO_IDENTITY_ENABLED: 'true' }), /random/);
  assert.throws(() => loadConfig({
    MONGODB_URI: config.mongoUri, DEMO_IDENTITY_ENABLED: 'true', NODE_ENV: 'production'
  }), /forbidden/);
  assert.throws(() => loadConfig({ MONGODB_URI: config.mongoUri, CLIENT_ORIGIN: 'ftp://localhost' }), /HTTP/);
});

test('database policy rejects SRV discovery and experimental timeoutMS', () => {
  assert.throws(() => loadConfig({ MONGODB_URI: 'mongodb+srv://cluster.example/test' }), /SRV/);
  assert.throws(() => loadConfig({ MONGODB_URI: config.mongoUri + '?timeoutMS=100' }), /timeoutMS/);
});

test('filter parsing accepts exact player/stage and bounded pagination', () => {
  assert.deepEqual(parseFilters({ player: 'Himass', tournamentStage: 'simulated-stage-a', page: '2', limit: '5' }), {
    filter: { player: 'Himass', tournamentStage: 'simulated-stage-a' }, page: 2, limit: 5
  });
  for (const query of [
    { player: { $ne: null } }, { player: ['Himass', 'TanVuu'] }, { page: '0' },
    { page: '1e2' }, { limit: '101' }, { tournamentStage: '' }, { uid: 'attacker' }
  ]) assert.throws(() => parseFilters(query));
});

test('model validation rejects invalid telemetry, counters, and URLs', async () => {
  const valid = new EvidenceReel(demoReels[0]);
  await valid.validate();
  assert.equal(valid.endorsements, 0);
  for (const changes of [
    { fps: -1 }, { fps: Infinity }, { verticalRecoilDeg: 181 },
    { syncOffsetMs: NaN }, { endorsements: -1 }, { endorsements: 1.5 },
    { videoUrl: 'javascript:alert(1)' }, { player: 'unknown' },
    { title: '' }, { verificationStatus: 'verified' }
  ]) await assert.rejects(new EvidenceReel({ ...demoReels[0], ...changes }).validate());
});

test('signature model declares compound uniqueness and validates hash', async () => {
  assert.ok(AppealSignature.schema.indexes().some(([keys, options]) =>
    keys.reelId === 1 && keys.voterHash === 1 && options.unique === true));
  await assert.rejects(new AppealSignature({ voterHash: 'client-uid' }).validate());
});

test('invalid ObjectIds are rejected before any database request', async () => {
  for (const path of ['/bad', '/bad/telemetry']) {
    await request(app).get('/api/v2/reels' + path).expect(400);
  }
  await request(app).patch('/api/v2/reels/bad/endorse').expect(400);
});

test('unsigned/tampered identities and body-supplied UIDs cannot endorse', async () => {
  const path = '/api/v2/reels/507f1f77bcf86cd799439011/endorse';
  await request(app).patch(path).expect(401);
  await request(app).patch(path).set('Cookie', 'hw01_demo_voter=forged.invalid').expect(401);
  await request(app).patch(path).send({ uid: 'attacker', voterHash: 'forged' }).expect(400);
  await request(app).patch(path).set('Origin', 'https://attacker.example').expect(403);
});

test('disabled demo mode refuses writes without a configured authenticated identity', async () => {
  const disabled = createApp({ ...config, demoIdentityEnabled: false });
  await request(disabled).patch('/api/v2/reels/507f1f77bcf86cd799439011/endorse').expect(503);
});

test('invalid JSON and unknown routes produce safe JSON errors', async () => {
  const response = await request(app).patch('/api/v2/reels/507f1f77bcf86cd799439011/endorse')
    .set('Content-Type', 'application/json').send('{').expect(400);
  assert.equal(typeof response.body.error, 'string');
  assert.equal(response.body.stack, undefined);
  await request(app).get('/unknown').expect(404);
});
