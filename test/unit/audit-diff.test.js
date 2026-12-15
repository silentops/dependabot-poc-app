'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseReport, advisories, newAdvisories } = require('../../scripts/audit-diff');

// Mirrors the shape of `npm audit --json`: `via` holds advisory objects or package names.
const adv = (source, severity, name = 'pkg') => ({ source, name, severity, title: `t${source}`, url: `u${source}` });
const report = (...vulns) => ({
  vulnerabilities: Object.fromEntries(vulns.map((v, i) => [`p${i}`, { name: `p${i}`, via: v }])),
});

test('a newly introduced high advisory is reported', () => {
  const base = report([adv(1, 'high')]);
  const head = report([adv(1, 'high')], [adv(2, 'high')]);
  assert.deepEqual(newAdvisories(base, head).map((a) => a.id), ['2']);
});

test('advisories that already existed on base are ignored', () => {
  const base = report([adv(1, 'critical')]);
  assert.deepEqual(newAdvisories(base, base), []);
});

test('a bump that FIXES advisories reports nothing', () => {
  assert.deepEqual(newAdvisories(report([adv(1, 'critical')]), { vulnerabilities: {} }), []);
});

test('severity below the threshold is ignored, at the threshold is reported', () => {
  const head = report([adv(2, 'low')], [adv(3, 'moderate')], [adv(4, 'high')]);
  const base = { vulnerabilities: {} };
  assert.deepEqual(newAdvisories(base, head, 'high').map((a) => a.id), ['4']);
  assert.deepEqual(newAdvisories(base, head, 'moderate').map((a) => a.id).sort(), ['3', '4']);
});

test('an unrecognised severity blocks rather than passes', () => {
  const head = report([adv(9, 'weird')]);
  assert.deepEqual(newAdvisories({ vulnerabilities: {} }, head, 'critical').map((a) => a.id), ['9']);
});

test('plain-string "via" entries (transitive names) are not advisories', () => {
  const head = report(['lodash'], [adv(5, 'high')]);
  assert.deepEqual([...advisories(head).keys()], ['5']);
});

test('an unknown threshold is an error', () => {
  assert.throws(() => newAdvisories({ vulnerabilities: {} }, { vulnerabilities: {} }, 'extreme'), /threshold/);
});

test('parseReport rejects anything that is not a usable report (fail closed)', () => {
  assert.throws(() => parseReport(''), /not valid JSON/);
  assert.throws(() => parseReport('not json'), /not valid JSON/);
  assert.throws(() => parseReport('[]'), /not a JSON object/);
  assert.throws(() => parseReport('null'), /not a JSON object/);
  assert.throws(() => parseReport('{}'), /no "vulnerabilities"/);
  assert.throws(() => parseReport(JSON.stringify({ error: { summary: 'ENOTFOUND registry' } })), /ENOTFOUND registry/);
});

test('parseReport accepts a clean report', () => {
  assert.deepEqual(parseReport('{"vulnerabilities":{}}').vulnerabilities, {});
});
