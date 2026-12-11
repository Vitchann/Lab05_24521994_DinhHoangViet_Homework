import { createServer } from 'node:http';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { getFirebaseAuth } from './services/firebase-auth.js';
import { getPusher } from './services/pusher.js';
import { createMessageFanout } from './services/change-stream.js';
import { Message } from './models/Message.js';

let server;
let fanout;
try {
  await connectDatabase();
  const pusher = getPusher();
  fanout = createMessageFanout({ Message, pusher, logError: (message) => console.error(message) });
  await fanout.start();
  const app = createApp({ verifyIdToken: (token) => getFirebaseAuth().verifyIdToken(token), pusher, clientOrigin: env.clientOrigin });
  server = createServer(app).listen(env.port, '0.0.0.0', () => console.log(`HW03 API listening on ${env.port}`));
} catch (error) {
  console.error('Startup failed. Check server environment and MongoDB replica-set availability.');
  process.exitCode = 1;
}

async function shutdown() {
  await fanout?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  process.exit(0);
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
