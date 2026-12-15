'use strict';

// End-to-end: starts the REAL server as a separate process and talks to it over HTTP,
// exactly as a deployed instance would be used.

const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');

let child;
let base;

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitUntilHealthy(url, attempts = 50) {
  for (let i = 0; i < attempts; i++) {
    try {
      if ((await fetch(`${url}/healthz`)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not become healthy in time');
}

test.before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(__dirname, '..', '..', 'src', 'server.js')], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'inherit',
  });
  await waitUntilHealthy(base);
});

test.after(() => {
  if (child) child.kill();
});

test('GET /healthz', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET /time returns the current epoch and a matching ISO string', async () => {
  const before = Math.floor(Date.now() / 1000);
  const body = await (await fetch(`${base}/time`)).json();
  assert.ok(Number.isInteger(body.epoch));
  assert.ok(body.epoch >= before && body.epoch <= before + 2);
  assert.equal(Math.floor(Date.parse(body.iso) / 1000), body.epoch);
});

test('GET /greet/:name capitalises the name', async () => {
  const body = await (await fetch(`${base}/greet/world`)).json();
  assert.equal(body.message, 'Hello, World!');
});

test('unknown routes return 404', async () => {
  assert.equal((await fetch(`${base}/nope`)).status, 404);
});

// A switch to simulate a failing CI run on demand (repo variable SIMULATE_E2E_FAILURE=true,
// then re-run the job). It lets us exercise the verifier's "required check failed" path.
test('simulated-failure switch is off', () => {
  assert.notEqual(process.env.SIMULATE_E2E_FAILURE, 'true', 'deliberate failure: SIMULATE_E2E_FAILURE=true');
});
