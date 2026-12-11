import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';

try {
  await connectDatabase(env.mongoUri);
  const server = createApp().listen(env.port, '127.0.0.1', () => {
    console.info(`Homework 02 API listening on http://127.0.0.1:${env.port}`);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(async () => {
      const mongoose = await import('mongoose');
      await mongoose.default.disconnect();
      process.exit(0);
    }));
  }
} catch (error) {
  console.error(`API startup failed: ${error.message}`);
  process.exitCode = 1;
}
