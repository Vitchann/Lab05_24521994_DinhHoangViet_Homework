import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createMessageFanout } from '../src/services/change-stream.js';

test('Change Stream reconnects after error and closes active streams on shutdown', async () => {
  const streams = [];
  const Message = { watch() {
    const stream = new EventEmitter();
    stream.close = async () => { stream.closed = true; stream.emit('close'); };
    streams.push(stream);
    return stream;
  } };
  const fanout = createMessageFanout({ Message, pusher: { trigger: async () => {}, authenticate: () => ({}) }, wait: async () => {} });
  await fanout.start();
  await fanout.start();
  assert.equal(streams.length, 1);
  streams[0].emit('error', new Error('temporary stream failure'));
  const deadline = Date.now() + 1000;
  while (streams.length < 2 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(streams.length, 2);
  assert.equal(streams[0].closed, true);
  await fanout.close();
  assert.equal(streams[1].closed, true);
});
