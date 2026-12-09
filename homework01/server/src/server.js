import mongoose from 'mongoose';
import { loadConfig } from './config/env.js';
import { connectDatabase, supportsTransactions } from './config/database.js';
import { createApp } from './app.js';

try {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);
  if (!await supportsTransactions()) {
    console.warn('MongoDB has no transaction support. Reads work; endorsements will fail with HTTP 503.');
  }
  const server = createApp(config).listen(config.port, () => {
    console.log('Telemetry Reels API listening on port ' + config.port);
  });
  server.on('error', async () => {
    console.error('HTTP server failed to start');
    await mongoose.disconnect();
    process.exitCode = 1;
  });
  function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exitCode = 0;
    });
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  // Keep URI credentials and database error details out of console output.
  console.error('Startup failed. Check environment configuration and MongoDB availability.');
  await mongoose.disconnect();
  process.exitCode = 1;
}
