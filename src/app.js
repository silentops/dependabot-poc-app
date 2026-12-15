'use strict';

const express = require('express');
const _ = require('lodash');
const dayjs = require('dayjs');

function createApp() {
  const app = express();

  // Current time as epoch seconds and ISO string.
  app.get('/time', (_req, res) => {
    const now = dayjs();
    res.json({ epoch: now.unix(), iso: now.toISOString() });
  });

  // Greeting using a lodash helper, e.g. /greet/world -> "Hello, World!"
  app.get('/greet/:name', (req, res) => {
    res.json({ message: `Hello, ${_.capitalize(req.params.name)}!` });
  });

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  return app;
}

module.exports = { createApp };
