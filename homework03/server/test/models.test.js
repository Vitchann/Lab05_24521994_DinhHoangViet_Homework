import test from 'node:test';
import assert from 'node:assert/strict';
import { Message } from '../src/models/Message.js';
import { ROOM_LIST } from '../src/models/Room.js';

test('two room definitions and message identity/text validation are stable', async () => {
  assert.equal(ROOM_LIST.length, 2);
  await assert.rejects(Message.create({ roomId: 'not-a-room', senderUid: '', senderName: '', text: '' }), { name: 'ValidationError' });
});
