'use strict';

const express = require('express');
const { greeting, timePayload } = require('./lib');

function createApp() {
  const app = express();

  app.get('/time', (_req, res) => res.json(timePayload()));

  // e.g. /greet/world -> "Hello, World!"
  app.get('/greet/:name', (req, res) => res.json({ message: greeting(req.params.name) }));

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  return app;
}

module.exports = { createApp };
