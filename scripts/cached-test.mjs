#!/usr/bin/env node
// Cached test runner with honest keys. Usage:
// node scripts/cached-test.mjs --files src/foo.ts,tests/foo.test.ts --fixtures docs/fixture.json --test tests/foo.test.ts [--env KEY=val] [--row V14-A01] [--force] -- npx vitest run tests/foo.test.ts
// A cached pass records key, original run commit, duration and why the key matches.
// Quarantined rows/tests from docs/context/QUARANTINE.json are always rerun and never cached.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import {
  CACHE_ROOT,
  ROOT,
  ensureDir,
  gitHead,
  isQuarantined,
  parseArgs,
  readJson,
  splitList,
  testKey,
  writeJson,
} from './cache-lib.mjs';

const { flags, rest } = parseArgs(process.argv.slice(2));
const command = rest.length ? rest : ['npx', 'vitest', 'run'];
const files = splitList(flags.files);
const fixtures = splitList(flags.fixtures);
const tests = splitList(flags.tests || flags.test);
const testFiles = splitList(flags['test-files']);
const envFlags = Object.fromEntries(
  splitList(flags.env).map((pair) => {
    const i = pair.indexOf('=');
    return i > 0 ? [pair.slice(0, i), pair.slice(i + 1)] : [pair, '1'];
  }),
);
const row = typeof flags.row === 'string' ? flags.row : '';
const force = Boolean(flags.force);
const jsonMode = Boolean(flags.json);
const cacheDir = ensureDir(join(CACHE_ROOT, 'tests'));
const keyInfo = testKey({ files, fixtures, testFiles, env: envFlags, command, testCode: tests });
const cachePath = join(cacheDir, `${keyInfo.key}.json`);
const quarantine = isQuarantined({ row, tests: [...tests, ...testFiles] });
const whyKeyMatches = `key ${keyInfo.key.slice(0, 16)} built from current file hashes (${keyInfo.why}); package-lock, node version, env flags and command all match`;

function emit(result) {
  if (!jsonMode) {
    console.log(`CACHED_TEST ${result.cached ? 'HIT' : 'MISS'} key=${result.key}${result.quarantined ? ' quarantined=true' : ''}`);
    if (result.cached) {
      console.log(`  originalRunCommit=${result.originalRunCommit} originalDurationMs=${result.originalDurationMs}`);
      console.log(`  whyKeyMatches=${result.whyKeyMatches}`);
    }
  }
  console.log(`CACHED_TEST_RESULT ${JSON.stringify(result)}`);
}

if (quarantine.quarantined) {
  const started = Date.now();
  const run = spawnSync(command[0], command.slice(1), { cwd: ROOT, stdio: jsonMode ? 'pipe' : 'inherit', encoding: 'utf8' });
  const result = {
    cached: false,
    quarantined: true,
    quarantineReasons: quarantine.reasons,
    key: keyInfo.key,
    command,
    pass: run.status === 0,
    exitCode: run.status ?? 1,
    durationMs: Date.now() - started,
    whyKeyMatches: 'not cacheable: quarantined',
  };
  emit(result);
  process.exit(result.exitCode);
}

const saved = readJson(cachePath, null);
if (!force && saved && saved.key === keyInfo.key && saved.pass === true) {
  emit({
    cached: true,
    quarantined: false,
    key: keyInfo.key,
    originalRunCommit: saved.runCommit,
    originalDurationMs: saved.durationMs,
    whyKeyMatches,
    command,
    pass: true,
    exitCode: 0,
    durationMs: 0,
  });
  process.exit(0);
}

const started = Date.now();
const run = spawnSync(command[0], command.slice(1), { cwd: ROOT, stdio: jsonMode ? 'pipe' : 'inherit', encoding: 'utf8' });
const durationMs = Date.now() - started;
const pass = run.status === 0;
const result = {
  cached: false,
  quarantined: false,
  key: keyInfo.key,
  command,
  pass,
  exitCode: run.status ?? 1,
  durationMs,
  whyKeyMatches: `miss: no cached pass for key ${keyInfo.key.slice(0, 16)} with matching inputs`,
};
if (pass) {
  writeJson(cachePath, {
    key: keyInfo.key,
    runCommit: (() => {
      try {
        return spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() || gitHead();
      } catch {
        return 'unknown';
      }
    })(),
    durationMs,
    command,
    pass: true,
    cachedAt: new Date().toISOString(),
    whyKeyMatches: keyInfo.why,
    inputs: keyInfo.inputs,
    runtime: keyInfo.runtime,
    row: row || null,
    tests,
  });
  result.storedAt = `${keyInfo.key}.json`;
} else if (jsonMode && run.stderr) {
  result.stderrTail = String(run.stderr).slice(-1200);
}
emit(result);
process.exit(result.exitCode);
