import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { resolve } from 'node:path';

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

const port = await findAvailablePort();
const viteCli = resolve('node_modules/vite/bin/vite.js');
const child = spawn(process.execPath, [viteCli, '--host', '127.0.0.1', '--strictPort', '--port', String(port)], {
  windowsHide: true,
  env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
child.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
child.stderr.setEncoding('utf8').on('data', (chunk) => { output += chunk; });

try {
  const deadline = Date.now() + 10000;
  let response;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Vite exited before serving the client: ${output}`);
    try {
      response = await fetch(`http://127.0.0.1:${port}/`);
      break;
    } catch {
      await delay(100);
    }
  }
  if (!response?.ok) throw new Error(`Vite did not serve index.html: ${output}`);
  const html = await response.text();
  if (!html.includes('Evidence Copilot') || !html.includes('/src/main.jsx')) {
    throw new Error('The dev server did not return the Homework 02 React entrypoint.');
  }
  console.info(`Homework 02 client dev server smoke check passed on port ${port}.`);
} finally {
  if (child.exitCode === null) {
    child.kill();
    await new Promise((resolveClose) => child.once('close', resolveClose));
  }
}
