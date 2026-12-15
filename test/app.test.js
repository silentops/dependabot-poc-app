'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

function withServer(fn) {
  return new Promise((resolve, reject) => {
    const server = createApp().listen(0, async () => {
      try {
        await fn(`http://127.0.0.1:${server.address().port}`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

test('GET /time returns a current epoch', () =>
  withServer(async (base) => {
    const before = Math.floor(Date.now() / 1000);
    const body = await (await fetch(`${base}/time`)).json();
    assert.ok(Number.isInteger(body.epoch));
    assert.ok(body.epoch >= before && body.epoch <= before + 2);
  }));

test('GET /greet/:name capitalises the name', () =>
  withServer(async (base) => {
    const body = await (await fetch(`${base}/greet/world`)).json();
    assert.equal(body.message, 'Hello, World!');
  }));

test('GET /healthz', () =>
  withServer(async (base) => {
    const body = await (await fetch(`${base}/healthz`)).json();
    assert.deepEqual(body, { status: 'ok' });
  }));
