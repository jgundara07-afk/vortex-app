#!/usr/bin/env node
// Lane cache wrapper: pre-warm and verify cached tests/screenshots with real keys.
// Usage:
//   node scripts/lane-cache.mjs start --lane G [--kind test|screenshot] [--min-rate 0.6]
//   node scripts/lane-cache.mjs check --lane G [--kind test|screenshot] [--min-rate 0.6]
// `start` fills missing keys (warm-up; misses are recorded separately).
// `check` must reuse cached keys; it writes .cache/hit-rate-<lane>.json with real keys and exits 1 on a miss below target or command failure.
import { appendFileSync, existsSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { CACHE_ROOT, ROOT, ensureDir, parseArgs, readJson, splitList, writeJson } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const [phase] = process.argv.slice(2);
const lane = String(flags.lane || '').toUpperCase();
if (!['start', 'check'].includes(phase) || !lane) {
  console.error('Usage: node scripts/lane-cache.mjs <start|check> --lane <id> [--kind test|screenshot] [--min-rate 0.6]');
  process.exit(2);
}
const manifestArg = String(flags.manifest || 'docs/context/LANE-CACHE.json');
const manifest = readJson(isAbsolute(manifestArg) ? manifestArg : join(ROOT, manifestArg), null);
if (!manifest || !Array.isArray(manifest.entries)) {
  console.error('Missing docs/context/LANE-CACHE.json with entries[]');
  process.exit(2);
}
const kindFilter = flags.kind ? String(flags.kind) : '';
const minRate = flags['min-rate'] !== undefined ? Number(flags['min-rate']) : 0.6;
const entries = manifest.entries.filter((entry) => {
  const lanes = Array.isArray(entry.lanes) ? entry.lanes.map((value) => String(value).toUpperCase()) : [String(entry.lane || '').toUpperCase()];
  return lanes.includes(lane) && (!kindFilter || entry.kind === kindFilter);
});
if (!entries.length) {
  console.error(`No lane-cache entries for lane ${lane}${kindFilter ? ` kind ${kindFilter}` : ''}`);
  process.exit(2);
}
const logPath = join(ensureDir(CACHE_ROOT), 'lane-cache-log.jsonl');
const events = [];

function runEntry(entry) {
  const started = Date.now();
  let args;
  if (entry.kind === 'test') {
    args = ['scripts/cached-test.mjs', '--json'];
    if (entry.files) args.push('--files', entry.files);
    if (entry.fixtures) args.push('--fixtures', entry.fixtures);
    if (entry.tests) args.push('--tests', entry.tests);
    if (entry.env) args.push('--env', Object.entries(entry.env).map(([k, v]) => `${k}=${v}`).join(','));
    if (entry.row) args.push('--row', entry.row);
    const cmd = Array.isArray(entry.command) ? entry.command : ['npx', 'vitest', 'run', ...splitList(entry.tests)];
    args.push('--', ...cmd);
  } else if (entry.kind === 'screenshot') {
    args = ['scripts/cached-screenshot.mjs', '--route', entry.route, '--viewport', entry.viewport, '--fixture', entry.fixture, '--state', entry.state, '--file', entry.file, '--requirement', entry.requirement || 'unassigned'];
    if (entry.sources) args.push('--sources', entry.sources);
    if (entry.fonts) args.push('--fonts', entry.fonts);
    if (entry['browser-version']) args.push('--browser-version', entry['browser-version']);
    if (entry['device-scale']) args.push('--device-scale', String(entry['device-scale']));
    if (entry['reduced-motion']) args.push('--reduced-motion', entry['reduced-motion']);
    if (entry['overflow-pass'] === false) args.push('--overflow-pass', 'false');
    if (entry.distinct === false) args.push('--distinct', 'false');
    if (entry['capture-cmd']) args.push('--capture-cmd', entry['capture-cmd']);
  } else {
    console.error(`Unknown entry kind: ${entry.kind}`);
    process.exit(2);
  }
  const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const lines = `${run.stdout || ''}\n${run.stderr || ''}`.trim().split('\n');
  const resultLine = lines.reverse().find((line) => line.startsWith('CACHED_TEST_RESULT ') || line.startsWith('SCREENSHOT_CACHE_RESULT '));
  let result = null;
  if (resultLine) {
    try {
      result = JSON.parse(resultLine.slice(resultLine.indexOf('{')));
    } catch {
      result = null;
    }
  }
  const event = {
    at: new Date().toISOString(),
    phase,
    lane,
    id: entry.id,
    kind: entry.kind,
    key: result?.key || null,
    cached: Boolean(result?.cached),
    quarantined: Boolean(result?.quarantined),
    pass: run.status === 0 && Boolean(result?.pass !== false),
    exitCode: run.status ?? 1,
    durationMs: Date.now() - started,
    whyKeyMatches: result?.whyKeyMatches || null,
    originalRunCommit: result?.originalRunCommit || null,
    originalDurationMs: result?.originalDurationMs || null,
  };
  appendFileSync(logPath, `${JSON.stringify(event)}\n`);
  events.push(event);
  console.log(`LANE_CACHE ${phase.toUpperCase()} lane=${lane} kind=${entry.kind} id=${entry.id} ${event.cached ? 'HIT' : 'MISS'} key=${event.key || 'none'} pass=${event.pass} ms=${event.durationMs}`);
  if (!event.pass) {
    console.error(`  command failed; stderr tail: ${(run.stderr || '').slice(-400)}`);
  }
  return event;
}

for (const entry of entries) runEntry(entry);

const byKind = (kind) => {
  const list = events.filter((event) => event.kind === kind);
  const hits = list.filter((event) => event.cached).length;
  const misses = list.filter((event) => !event.cached).length;
  return {
    requested: list.length,
    hits,
    misses,
    hitRate: list.length ? Number((hits / list.length).toFixed(4)) : 0,
    keys: list.map((event) => ({ id: event.id, key: event.key, cached: event.cached, originalRunCommit: event.originalRunCommit, whyKeyMatches: event.whyKeyMatches, durationMs: event.durationMs })),
  };
};
const summary = {
  at: new Date().toISOString(),
  phase,
  lane,
  minRate,
  tests: byKind('test'),
  screenshots: byKind('screenshot'),
  events,
};
const allPass = events.every((event) => event.pass);
const measuredKinds = ['test', 'screenshot'].filter((kind) => summary[`${kind}s`].requested > 0);
const ratePass = measuredKinds.every((kind) => summary[`${kind}s`].hitRate >= minRate);
if (phase === 'check') {
  const out = join(CACHE_ROOT, `hit-rate-${lane}.json`);
  writeJson(out, summary);
  console.log(`LANE_CACHE_RATE lane=${lane} tests=${summary.tests.hits}/${summary.tests.requested} (${(summary.tests.hitRate * 100).toFixed(1)}%) screenshots=${summary.screenshots.hits}/${summary.screenshots.requested} (${(summary.screenshots.hitRate * 100).toFixed(1)}%) target=${(minRate * 100).toFixed(0)}% allPass=${allPass} ratePass=${ratePass} file=${out}`);
  if (!allPass || !ratePass) process.exit(1);
} else {
  console.log(`LANE_CACHE_PREWARM lane=${lane} tests=${summary.tests.hits} hits/${summary.tests.misses} misses screenshots=${summary.screenshots.hits} hits/${summary.screenshots.misses} misses allPass=${allPass}`);
  if (!allPass) process.exit(1);
}
