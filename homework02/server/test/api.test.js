import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { EvidenceReel } from '../src/models/EvidenceReel.js';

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

test('read APIs return HTTP 429 after 100 requests from one client within a minute', async () => {
  let lastResponse;
  for (let i = 0; i < 101; i += 1) {
    lastResponse = await request(app).get('/api/v2/reels?limit=1');
  }
  assert.equal(lastResponse.status, 429);
  assert.equal(lastResponse.body.error.code, 'RATE_LIMITED');
});
