import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import express from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { EvidenceReel } from '../src/models/EvidenceReel.js';
import { CommunityAppealDraft } from '../src/models/CommunityAppealDraft.js';

process.env.DEMO_IDENTITY_SECRET = 'test_only_secret_do_not_use_outside_tests_0123456789';
process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');
const { seedEvidenceReels } = await import('../scripts/seed.js');

let mongo;
let app;
let fixtureIds;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await EvidenceReel.deleteMany({});
  await CommunityAppealDraft.deleteMany({});
  const documents = await EvidenceReel.create([
    {
      title: 'Simulated Himass reel',
      description: 'Synthetic fixture only.',
      player: 'Himass',
      tournamentStage: 'Group stage',
      verificationStatus: 'simulated',
      telemetry: { fps: 60 },
    },
    {
      title: 'Unverified TanVuu reel',
      description: 'No source is available.',
      player: 'TanVuu',
      tournamentStage: 'Final',
      verificationStatus: 'unverified',
    },
  ]);
  fixtureIds = documents.map((document) => document.id);
});

test('GET reels returns pagination and filters by player and stage', async () => {
  const response = await request(app).get('/api/v2/reels?player=Himass&tournamentStage=Group%20stage');
  assert.equal(response.status, 200);
  assert.equal(response.body.total, 1);
  assert.equal(response.body.items[0].player, 'Himass');
  assert.equal(response.body.items[0].verificationStatus, 'simulated');
  assert.ok(response.body.items[0].createdAt);
});

test('invalid reel ObjectId returns HTTP 400', async () => {
  const response = await request(app).get('/api/v2/reels/not-an-object-id');
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_ID');
});

test('unknown reel returns HTTP 404 for detail and telemetry', async () => {
  const unknownId = new mongoose.Types.ObjectId().toString();
  const [detail, telemetry] = await Promise.all([
    request(app).get(`/api/v2/reels/${unknownId}`),
    request(app).get(`/api/v2/reels/${unknownId}/telemetry`),
  ]);
  assert.equal(detail.status, 404);
  assert.equal(telemetry.status, 404);
});

test('telemetry response states missing telemetry/source as unknown', async () => {
  const response = await request(app).get(`/api/v2/reels/${fixtureIds[1]}/telemetry`);
  assert.equal(response.status, 200);
  assert.equal(response.body.item.verificationStatus, 'unverified');
  assert.equal(response.body.item.telemetry.fps, null);
  assert.equal(response.body.item.provenance.sourceUrl, null);
});

test('invalid and unsupported query parameters return HTTP 400', async () => {
  const invalidPage = await request(app).get('/api/v2/reels?page=0');
  const unknown = await request(app).get('/api/v2/reels?isAdmin=true');
  assert.equal(invalidPage.status, 400);
  assert.equal(unknown.status, 400);
});

test('ban timeline never invents missing official records', async () => {
  const response = await request(app).get('/api/v2/ban-timeline?player=Himass');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.items, []);
  assert.equal(response.body.total, 0);
});

test('appeal draft requires a server-issued session and an explicit same-origin approval', async () => {
  const origin = 'http://127.0.0.1:5173';
  const noSession = await request(app).post('/api/v2/appeal-drafts')
    .set('Origin', origin).set('X-Human-Consent', 'approved')
    .send({ title: 'A draft', body: 'This body is long enough for the draft contract.' });
  assert.equal(noSession.status, 401);

  const agent = request.agent(app);
  const session = await agent.get('/api/v2/demo-session');
  assert.equal(session.status, 200);
  assert.match(session.headers['set-cookie'][0], /HttpOnly/i);
  assert.match(session.headers['set-cookie'][0], /SameSite=Strict/i);

  const noConsent = await agent.post('/api/v2/appeal-drafts').set('Origin', origin)
    .send({ title: 'A draft', body: 'This body is long enough for the draft contract.' });
  assert.equal(noConsent.status, 403);
  assert.equal(await CommunityAppealDraft.countDocuments(), 0);

  const created = await agent.post('/api/v2/appeal-drafts')
    .set('Origin', origin).set('X-Human-Consent', 'approved')
    .send({ title: 'A sourced draft', body: 'This draft text is unverified and requires human review.', evidenceReelIds: [fixtureIds[0]] });
  assert.equal(created.status, 201);
  assert.equal(created.body.item.claims[0].verificationStatus, 'unverified');
  assert.equal(created.body.item.createdByHash, undefined);

  const ownDrafts = await agent.get('/api/v2/appeal-drafts');
  assert.equal(ownDrafts.body.items.length, 1);
  const otherAgent = request.agent(app);
  await otherAgent.get('/api/v2/demo-session');
  const otherDrafts = await otherAgent.get('/api/v2/appeal-drafts');
  assert.equal(otherDrafts.body.items.length, 0);
});

test('draft API rejects a cross-origin write and unknown evidence IDs', async () => {
  const agent = request.agent(app);
  await agent.get('/api/v2/demo-session');
  const wrongOrigin = await agent.post('/api/v2/appeal-drafts')
    .set('Origin', 'https://attacker.example').set('X-Human-Consent', 'approved')
    .send({ title: 'A valid title', body: 'This body is long enough for the draft contract.' });
  assert.equal(wrongOrigin.status, 403);
  const unknownEvidence = await agent.post('/api/v2/appeal-drafts')
    .set('Origin', 'http://127.0.0.1:5173').set('X-Human-Consent', 'approved')
    .send({ title: 'A valid title', body: 'This body is long enough for the draft contract.', evidenceReelIds: ['abcdefabcdefabcdefabcdef'] });
  assert.equal(unknownEvidence.status, 400);
});

test('seed creates only simulated fixtures and repeat runs do not duplicate or overwrite them', async () => {
  await EvidenceReel.deleteMany({});
  const created = await seedEvidenceReels();
  assert.equal(created, 2);
  const seeded = await EvidenceReel.findOne({ player: 'Himass' });
  assert.equal(seeded.verificationStatus, 'simulated');
  await EvidenceReel.updateOne({ _id: seeded._id }, { $set: { description: 'Locally reviewed annotation.' } });
  await seedEvidenceReels();
  assert.equal(await EvidenceReel.countDocuments(), 2);
  const preserved = await EvidenceReel.findById(seeded._id);
  assert.equal(preserved.description, 'Locally reviewed annotation.');
});

test('read APIs return HTTP 429 after 100 requests from one client within a minute', async () => {
  const { createReadRateLimit } = await import('../src/middleware/read-rate-limit.js');
  const limiterApp = express();
  limiterApp.use(createReadRateLimit());
  limiterApp.get('/read', (_request, response) => response.sendStatus(200));
  const client = request(limiterApp);
  for (let i = 0; i < 100; i += 1) assert.equal((await client.get('/read')).status, 200);
  const limited = await client.get('/read');
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'RATE_LIMITED');
});
