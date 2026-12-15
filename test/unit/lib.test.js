'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const dayjs = require('dayjs');
const { greeting, timePayload } = require('../../src/lib');

test('greeting capitalises the first letter and lower-cases the rest', () => {
  assert.equal(greeting('world'), 'Hello, World!');
  assert.equal(greeting('WORLD'), 'Hello, World!');
});

test('timePayload reports epoch seconds and the matching ISO string', () => {
  const now = dayjs('2026-12-15T10:00:00Z');
  const body = timePayload(now);
  assert.equal(body.epoch, Date.UTC(2026, 11, 15, 10) / 1000);
  assert.equal(body.iso, '2026-12-15T10:00:00.000Z');
});

test('timePayload defaults to the current time', () => {
  const before = Math.floor(Date.now() / 1000);
  const { epoch } = timePayload();
  assert.ok(epoch >= before && epoch <= before + 2);
});
