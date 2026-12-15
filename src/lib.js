'use strict';

const _ = require('lodash');
const dayjs = require('dayjs');

/** "world" -> "Hello, World!" */
function greeting(name) {
  return `Hello, ${_.capitalize(name)}!`;
}

/** Current time as epoch seconds and an ISO string. `now` is injectable for tests. */
function timePayload(now = dayjs()) {
  return { epoch: now.unix(), iso: now.toISOString() };
}

module.exports = { greeting, timePayload };
