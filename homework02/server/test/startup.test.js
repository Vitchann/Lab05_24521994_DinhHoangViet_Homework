import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

const serverDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function findAvailablePort() {
  const probe = createServer();
  await new Promise((resolveListen, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolveListen);
  });
  const { port } = probe.address();
  await new Promise((resolveClose) => probe.close(resolveClose));
  return port;
}

test('server entrypoint connects to configured MongoDB and serves its health route', async () => {
  const mongo = await MongoMemoryServer.create();
  const port = await findAvailablePort();
  const child = spawn(process.execPath, ['--env-file-if-exists=.env', 'src/server.js'], {
    cwd: serverDirectory,
    windowsHide: true,
    env: {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
      NODE_ENV: 'test',
      PORT: String(port),
      CLIENT_ORIGIN: 'http://127.0.0.1:5173',
      MONGODB_URI: mongo.getUri(),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  child.stderr.setEncoding('utf8').on('data', (chunk) => { output += chunk; });

  try {
    const deadline = Date.now() + 10000;
    let response;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(`Server exited before listening: ${output}`);
      try {
        response = await fetch(`http://127.0.0.1:${port}/api/health`);
        break;
      } catch {
        await delay(100);
      }
    }
    assert.ok(response, `Server did not become available: ${output}`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    if (child.exitCode === null) {
      child.kill();
      await Promise.race([
        new Promise((resolveClose) => child.once('close', resolveClose)),
        delay(3000),
      ]);
    }
    await mongo.stop();
  }
});
