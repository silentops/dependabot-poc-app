#!/usr/bin/env node
'use strict';

// Fails only on vulnerabilities a change INTRODUCES. Compares two `npm audit --json`
// reports (base branch vs PR) and exits 1 when the PR adds an advisory at or above the
// severity threshold. A whole-tree `npm audit` gate would be red forever on a project
// with old dependencies and would block every bump, including the ones that fix things.
//
// Usage: node scripts/audit-diff.js <base-audit.json> <head-audit.json> [minSeverity]
// Exit:  0 no new advisories at/above threshold, 1 new advisories, 2 unusable input
//        (fail closed: an audit that could not run must never pass).

const fs = require('node:fs');

const RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };
// An unrecognised severity is treated as worse than critical, so it blocks.
const rank = (severity) => RANK[severity] ?? Number.MAX_SAFE_INTEGER;

/** Parse an `npm audit --json` document, rejecting anything that is not a real report. */
function parseReport(text) {
  let report;
  try {
    report = JSON.parse(text);
  } catch {
    throw new Error('audit output is not valid JSON');
  }
  if (report === null || typeof report !== 'object' || Array.isArray(report)) {
    throw new Error('audit output is not a JSON object');
  }
  if (report.error) {
    throw new Error(`npm audit failed: ${report.error.summary || report.error.code || 'unknown error'}`);
  }
  if (report.vulnerabilities === null || typeof report.vulnerabilities !== 'object') {
    throw new Error('audit output has no "vulnerabilities" object');
  }
  return report;
}

/** Map of advisory id -> advisory. `via` also holds plain strings (transitive package names). */
function advisories(report) {
  const found = new Map();
  for (const vuln of Object.values(report.vulnerabilities)) {
    for (const via of vuln.via ?? []) {
      if (via !== null && typeof via === 'object' && via.source !== undefined) {
        found.set(String(via.source), {
          id: String(via.source),
          name: via.name ?? vuln.name,
          severity: via.severity,
          title: via.title ?? '',
          url: via.url ?? '',
        });
      }
    }
  }
  return found;
}

/** Advisories present in `head` but not `base`, at or above `minSeverity`. */
function newAdvisories(base, head, minSeverity = 'high') {
  if (!(minSeverity in RANK)) {
    throw new Error(`unknown severity threshold "${minSeverity}"`);
  }
  const before = advisories(base);
  return [...advisories(head).values()].filter(
    (a) => !before.has(a.id) && rank(a.severity) >= RANK[minSeverity],
  );
}

function main(argv) {
  const [basePath, headPath, threshold = 'high'] = argv;
  if (!basePath || !headPath) {
    console.error('usage: audit-diff.js <base-audit.json> <head-audit.json> [minSeverity]');
    return 2;
  }
  let added;
  try {
    const base = parseReport(fs.readFileSync(basePath, 'utf8'));
    const head = parseReport(fs.readFileSync(headPath, 'utf8'));
    added = newAdvisories(base, head, threshold);
  } catch (err) {
    console.error(`vulnerability-diff cannot decide: ${err.message}`);
    return 2;
  }
  if (added.length === 0) {
    console.log(`No new advisories at or above "${threshold}".`);
    return 0;
  }
  console.error(`This change introduces ${added.length} advisory(ies) at or above "${threshold}":`);
  for (const a of added) {
    console.error(`  [${a.severity}] ${a.name}: ${a.title} ${a.url}`);
  }
  return 1;
}

module.exports = { parseReport, advisories, newAdvisories };

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}
