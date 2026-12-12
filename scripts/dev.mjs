import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const workerDir = resolve(root, 'BACKEND');
const workerPort = 8790;
const processes = [];
let stopping = false;

function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of processes) child.kill();
  process.exitCode = exitCode;
}

function start(name, entry, args, cwd) {
  const child = spawn(process.execPath, [entry, ...args], {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });
  processes.push(child);
  child.on('error', (error) => {
    console.error(`${name}: ${error.message}`);
    stopAll(1);
  });
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`${name} terminó (${code ?? 'sin código'}).`);
      stopAll(code || 1);
    }
  });
  return child;
}

process.on('SIGINT', () => stopAll());
process.on('SIGTERM', () => stopAll());

start(
  'Worker',
  resolve(workerDir, 'node_modules/wrangler/bin/wrangler.js'),
  ['dev', '--port', String(workerPort)],
  workerDir,
);

async function waitForWorker() {
  for (let attempt = 0; attempt < 100 && !stopping; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${workerPort}/health`, {
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const body = await response.json();
        if (body.status === 'ok' && body.runtime === 'cloudflare-workers') return true;
      }
    } catch {
      // Wait for Wrangler to finish starting.
    }
    await new Promise((done) => setTimeout(done, 300));
  }
  return false;
}

if (await waitForWorker()) {
  start(
    'Vite',
    resolve(root, 'node_modules/vite/bin/vite.js'),
    ['--port', '3000', '--host', '0.0.0.0'],
    root,
  );
} else if (!stopping) {
  console.error('El Worker no respondió con JSON en /health. Revisá BACKEND/.dev.vars y la salida de Wrangler.');
  stopAll(1);
}
