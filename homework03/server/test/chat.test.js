import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { Message } from '../src/models/Message.js';
import { createApp } from '../src/app.js';
import { createMessageFanout } from '../src/services/change-stream.js';

let mongo;
let app;
const emitted = [];
const users = new Map([
  ['valid-member', { uid: 'trusted-uid', name: 'Verified Person' }],
  ['valid-admin', { uid: 'trusted-admin', name: 'Trusted Admin', admin: true }],
]);
const pusher = {
  authenticate(socketId, channelName) { return { auth: `signed:${socketId}:${channelName}` }; },
  async trigger(channelName, eventName, payload) { emitted.push({ channelName, eventName, payload }); },
};
const appUnderTest = () => app;

before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  app = createApp({ verifyIdToken: async (token) => {
    if (!users.has(token)) throw new Error('Invalid token');
    return users.get(token);
  }, pusher });
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Message.deleteMany({});
  emitted.length = 0;
});

test('room list requires a valid Firebase bearer token and contains two stable rooms', async () => {
  assert.equal((await request(appUnderTest()).get('/api/rooms')).status, 401);
  assert.equal((await request(appUnderTest()).get('/api/rooms').set('Authorization', 'Bearer expired')).status, 401);
  const response = await request(appUnderTest()).get('/api/rooms').set('Authorization', 'Bearer valid-member');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.items.map(({ roomId }) => roomId), ['community-appeal-hub', 'hen-ho-nhung-khong-yeu']);
});

test('message creation derives sender identity and role from the verified token', async () => {
  const response = await request(appUnderTest()).post('/api/rooms/community-appeal-hub/messages')
    .set('Authorization', 'Bearer valid-member')
    .send({ text: 'A normal room message', senderUid: 'attacker', senderName: 'Forged', role: 'admin' });
  assert.equal(response.status, 400);
  assert.equal(await Message.countDocuments(), 0);

  const created = await request(appUnderTest()).post('/api/rooms/community-appeal-hub/messages')
    .set('Authorization', 'Bearer valid-member').send({ text: 'A normal room message' });
  assert.equal(created.status, 201);
  assert.equal(created.body.item.senderUid, 'trusted-uid');
  assert.equal(created.body.item.senderName, 'Verified Person');
  assert.equal(created.body.item.role, 'member');
  assert.ok(created.body.item._id);
  assert.ok(created.body.item.createdAt);
});

test('invalid rooms, message bodies, query values and history access are rejected', async () => {
  const token = { Authorization: 'Bearer valid-member' };
  const invalidRoom = await request(appUnderTest()).get('/api/rooms/no-such-room/messages').set(token);
  const invalidPage = await request(appUnderTest()).get('/api/rooms/community-appeal-hub/messages?page=0').set(token);
  const invalidText = await request(appUnderTest()).post('/api/rooms/community-appeal-hub/messages').set(token).send({ text: '  ' });
  assert.equal(invalidRoom.status, 404);
  assert.equal(invalidPage.status, 400);
  assert.equal(invalidText.status, 400);
  assert.equal(await Message.countDocuments(), 0);
});

test('private channel auth verifies token and only signs an allowed room', async () => {
  const endpoint = '/api/pusher/auth';
  const body = { socket_id: '123.456', channel_name: 'private-room-community-appeal-hub' };
  assert.equal((await request(appUnderTest()).post(endpoint).send(body)).status, 401);
  assert.equal((await request(appUnderTest()).post(endpoint).set('Authorization', 'Bearer valid-member')
    .send({ ...body, channel_name: 'private-room-secret' })).status, 403);
  const allowed = await request(appUnderTest()).post(endpoint).set('Authorization', 'Bearer valid-member').type('form').send(body);
  assert.equal(allowed.status, 200);
  assert.match(allowed.body.auth, /private-room-community-appeal-hub/);
});

test('history is paginated and each response is scoped to its room', async () => {
  await Message.create([
    { roomId: 'community-appeal-hub', senderUid: 'u1', senderName: 'One', text: 'First' },
    { roomId: 'community-appeal-hub', senderUid: 'u2', senderName: 'Two', text: 'Second' },
    { roomId: 'hen-ho-nhung-khong-yeu', senderUid: 'u3', senderName: 'Three', text: 'Other room' },
  ]);
  const response = await request(appUnderTest()).get('/api/rooms/community-appeal-hub/messages?limit=1')
    .set('Authorization', 'Bearer valid-member');
  assert.equal(response.status, 200);
  assert.equal(response.body.total, 2);
  assert.equal(response.body.items.length, 1);
  assert.equal(response.body.items[0].roomId, 'community-appeal-hub');
});

test('one Change Stream fans out rapid inserts only to matching private room channels', async () => {
  const fanout = createMessageFanout({ Message, pusher });
  await fanout.start();
  await fanout.start();
  await Message.insertMany(Array.from({ length: 50 }, (_, index) => ({
    roomId: index % 2 ? 'community-appeal-hub' : 'hen-ho-nhung-khong-yeu',
    senderUid: 'verified-user', senderName: 'Verified User', text: `Message ${index}`,
  })));
  const deadline = Date.now() + 5000;
  while (emitted.length < 50 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 20));
  await fanout.close();
  assert.equal(emitted.length, 50);
  assert.ok(emitted.every((event) => event.eventName === 'chat-message'));
  assert.ok(emitted.every((event) => event.channelName === `private-room-${event.payload.roomId}`));
  assert.ok(emitted.every((event) => event.payload._id));
});

test('Change Stream retries a transient Pusher delivery failure', async () => {
  let attempts = 0;
  let delivered;
  const retryingPusher = {
    authenticate: pusher.authenticate,
    async trigger(channelName, eventName, payload) {
      attempts += 1;
      if (attempts < 3) throw new Error('temporary network failure');
      delivered = { channelName, eventName, payload };
    },
  };
  const fanout = createMessageFanout({ Message, pusher: retryingPusher, wait: async () => {} });
  await fanout.start();
  const [message] = await Message.create([{ roomId: 'community-appeal-hub', senderUid: 'u', senderName: 'Member', text: 'Retry me' }]);
  const deadline = Date.now() + 3000;
  while (!delivered && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 10));
  await fanout.close();
  assert.equal(attempts, 3);
  assert.equal(delivered.payload._id, String(message._id));
});
