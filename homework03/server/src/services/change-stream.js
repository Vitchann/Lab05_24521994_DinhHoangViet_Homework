import { ROOM_IDS } from '../models/Room.js';

const retryDelays = [500, 1000, 2000, 4000, 8000];

export function createMessageFanout({ Message, pusher, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), logError = () => {} }) {
  let active = false;
  let stream;
  let resumeToken;
  let retryTask;

  async function connect(attempt = 0) {
    if (!active) return;
    try {
      stream = Message.watch([{ $match: { operationType: 'insert', 'fullDocument.roomId': { $in: ROOM_IDS } } }], resumeToken ? { resumeAfter: resumeToken } : {});
      stream.on('change', (change) => {
        resumeToken = change._id;
        const message = change.fullDocument;
        if (!message || !ROOM_IDS.includes(message.roomId)) return;
        const payload = {
          _id: String(message._id), roomId: message.roomId, senderUid: message.senderUid,
          senderName: message.senderName, role: message.role, text: message.text,
          createdAt: message.createdAt, updatedAt: message.updatedAt,
        };
        deliver(`private-room-${message.roomId}`, payload);
      });
      stream.on('error', (error) => {
        logError('MongoDB message stream stopped.', error);
        scheduleReconnect(attempt);
      });
      stream.on('close', () => {
        if (active && !retryTask) scheduleReconnect(attempt);
      });
    } catch (error) {
      logError('MongoDB message stream could not start.', error);
      scheduleReconnect(attempt);
    }
  }

  function scheduleReconnect(attempt) {
    if (!active || retryTask) return;
    const delay = retryDelays[Math.min(attempt, retryDelays.length - 1)];
    const failedStream = stream;
    retryTask = (async () => {
      await wait(delay);
      if (!active) {
        retryTask = null;
        return;
      }
      if (failedStream && stream === failedStream) {
        await failedStream.close().catch(() => {});
        stream = undefined;
      }
      retryTask = null;
      if (active) await connect(Math.min(attempt + 1, retryDelays.length - 1));
    })();
  }

  async function deliver(channel, payload) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await pusher.trigger(channel, 'chat-message', payload);
        return;
      } catch (error) {
        if (attempt === 2) logError('Pusher message delivery failed after retries.', error);
        else await wait(250 * (attempt + 1));
      }
    }
  }

  return {
    async start() {
      if (active) return;
      active = true;
      await connect();
    },
    async close() {
      active = false;
      if (stream) await stream.close();
      await retryTask;
      stream = undefined;
    },
  };
}
