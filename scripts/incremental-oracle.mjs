#!/usr/bin/env node
// Incremental oracle with honest dependency keys and visible scope.
// Reports checks run / cached / skipped with denominator and reasons. --full reruns all checks.
// --probe plants a real canonical-stylePackId mutation, runs the identity test, restores the file and reports caught true/false.
// Usage: node scripts/incremental-oracle.mjs [--full] [--row V14-A01] [--probe] [--json]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CACHE_ROOT,
  ROOT,
  dependencyFingerprint,
  ensureDir,
  hashPaths,
  makeKey,
  parseArgs,
  readJson,
  writeJson,
} from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const full = Boolean(flags.full);
const jsonMode = Boolean(flags.json);
const rowFilter = typeof flags.row === 'string' ? flags.row : '';
const cacheDir = ensureDir(join(CACHE_ROOT, 'oracle'));

function headCommit() {
  try {
    return spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() || 'unknown';
  } catch {
    return 'unknown';
  }
}

function r4ScreenshotCheck() {
  const oracle = readJson(join(ROOT, 'docs/design-library/swarm-r4-screenshots-oracle.json'), null);
  if (!oracle || !Array.isArray(oracle.screenshots)) return { pass: false, detail: 'oracle JSON missing' };
  const rows = oracle.screenshots;
  const hashes = new Set();
  const failures = [];
  for (const shot of rows) {
    const abs = join(ROOT, shot.file);
    if (!existsSync(abs)) { failures.push(`${shot.file} missing`); continue; }
    const bytes = readFileSync(abs);
    const png = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
    if (!png) failures.push(`${shot.file} not PNG`);
    if (`${width}x${height}` !== shot.viewport) failures.push(`${shot.file} dimension ${width}x${height} != ${shot.viewport}`);
    hashes.add(shot.sha256);
  }
  if (rows.length !== 12) failures.push(`expected 12 screenshots, got ${rows.length}`);
  if (hashes.size !== rows.length) failures.push(`unique hashes ${hashes.size} != ${rows.length}`);
  if (oracle.checks !== rows.length || oracle.pass !== true) failures.push('oracle checks/pass fields inconsistent');
  return { pass: failures.length === 0, detail: failures.length ? failures.join('; ') : `${rows.length}/${rows.length} unique, dimensions match, pass true` };
}

function denominatorHonestyCheck() {
  const manifest = readJson(join(ROOT, 'docs/design-library/count-manifest.json'), null);
  const text = readFileSync(join(ROOT, 'docs/v14/V14-ACCEPTANCE.md'), 'utf8');
  const failures = [];
  if (!manifest) failures.push('count-manifest missing');
  else {
    const s = manifest.summary;
    if (s.pilotTotal !== 679 || s.qualityGatedTotal !== 555 || s.currentTotal !== 604) failures.push(`manifest summary mismatch: current ${s.currentTotal}, quality-gated ${s.qualityGatedTotal}, pilot ${s.pilotTotal}; expected 604, 555, 679`);
    if (!(s.qualityGatedTotal < s.pilotTotal)) failures.push('manifest must state the quality-gate shortfall, not a full pilot');
    const sum = manifest.categories.reduce((total, category) => total + category.qualityGated, 0);
    if (sum !== s.qualityGatedTotal) failures.push(`manifest category sum ${sum} != qualityGatedTotal ${s.qualityGatedTotal}`);
  }
  const tallyLine = text.split('\n').find((line) => line.includes('Acceptance rows:')) || '';
  const m = tallyLine.match(/(\d+)\s+total\s+—\s+(\d+)\s+PASS.*?(\d+)\s+PARTIAL.*?(\d+)\s+FAIL/);
  if (!m) failures.push('V14 acceptance tally line with named denominator not found');
  else {
    const total = Number(m[1]), pass = Number(m[2]), partial = Number(m[3]), fail = Number(m[4]);
    if (total !== 16 || pass + partial + fail !== total) failures.push(`tally sum mismatch: ${pass}+${partial}+${fail} != ${total}`);
    if (!/slices 1-7:\s*\*\*0 complete \/ 7 PARTIAL\*\*/i.test(text)) failures.push('slice honesty line missing');
  }
  return { pass: failures.length === 0, detail: failures.length ? failures.join('; ') : 'manifest 604 current / 555 quality-gated of 679; V14 tally sums to 16; slices 0/7 complete' };
}

function screenshotDistinctnessSample() {
  const oracle = readJson(join(ROOT, 'docs/design-library/swarm-r4-screenshots-oracle.json'), null);
  if (!oracle || !Array.isArray(oracle.screenshots) || oracle.screenshots.length < 3) return { pass: false, detail: 'sample source missing' };
  const sample = oracle.screenshots.slice(0, 3);
  const hashes = new Set();
  for (const shot of sample) {
    const abs = join(ROOT, shot.file);
    if (!existsSync(abs)) return { pass: false, detail: `${shot.file} missing` };
    const sha = spawnSync('sha256sum', [abs], { encoding: 'utf8' }).stdout.split(/\s+/)[0];
    if (sha !== shot.sha256) return { pass: false, detail: `${shot.file} sha mismatch` };
    hashes.add(sha);
  }
  return { pass: hashes.size === sample.length, detail: `${hashes.size}/${sample.length} sample screenshots distinct and hash-matching` };
}

const SMOKE = [
  {
    id: 'smoke-ban-obedience',
    type: 'cmd',
    command: ['node', 'node_modules/vitest/vitest.mjs', 'run', 'tests/design-library-mutations.test.ts'],
    inputs: ['tests/design-library-mutations.test.ts', 'src/designLibrary/index.ts', 'src/designLibrary/slice2.ts', 'src/designLibrary/slice3References.ts'],
    rows: ['V14-A05', 'V14-A15', 'R2-01'],
    smoke: true,
  },
  {
    id: 'smoke-denominator-honesty',
    type: 'fn',
    run: denominatorHonestyCheck,
    inputs: ['docs/design-library/count-manifest.json', 'docs/v14/V14-ACCEPTANCE.md'],
    rows: ['V14-A03', 'V14-A04', 'V14-A05', 'V14-A06', 'V14-A11', 'V14-A14', 'V14-A15'],
    smoke: true,
  },
  {
    id: 'smoke-closing-question-order',
    type: 'cmd',
    command: ['node', 'node_modules/vitest/vitest.mjs', 'run', 'tests/v14-a03-questions.test.ts'],
    inputs: ['tests/v14-a03-questions.test.ts', 'src/v14/v14Questions.ts', 'src/v13/core.ts'],
    rows: ['V14-A03'],
    smoke: true,
  },
  {
    id: 'smoke-compiler-agreement-sample',
    type: 'cmd',
    command: ['node', 'node_modules/vitest/vitest.mjs', 'run', 'tests/r4-d2-05-identity.test.ts'],
    inputs: ['tests/r4-d2-05-identity.test.ts', 'src/designLibrary/slice5Directions.ts', 'src/compiler/index.ts'],
    rows: ['D2-05', 'V14-A05'],
    smoke: true,
  },
  {
    id: 'smoke-screenshot-distinctness-sample',
    type: 'fn',
    run: screenshotDistinctnessSample,
    inputs: ['docs/design-library/swarm-r4-screenshots-oracle.json', 'docs/design-library/screenshots/swarm-r4'],
    rows: ['V14-A01', 'V14-A03', 'V14-A04', 'V14-A05', 'V14-A06', 'V14-A11', 'V14-A15'],
    smoke: true,
  },
  {
    id: 'smoke-mutation-probe-rotation',
    type: 'probe-rotation',
    inputs: ['src/designLibrary/slice5Directions.ts', 'tests/r4-d2-05-identity.test.ts'],
    rows: ['D2-05'],
    smoke: true,
  },
];

const CHECKS = [
  {
    id: 'slice3-oracle',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/design-library-slice3-oracle.mjs'],
    expected: 'SLICE3 ORACLE PASS 38/38',
    inputs: ['scripts/design-library-slice3-oracle.mjs', 'src/designLibrary/slice3References.ts', 'src/designLibrary/referenceData.generated.ts', 'src/designLibrary/referencePreviewGate.ts', 'docs/design-library/slice3-oracle.json'],
    rows: ['V14-A15', 'R2-01', 'D2-06'],
  },
  {
    id: 'slice4-oracle',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/design-library-slice4-oracle.mjs'],
    expected: 'SLICE4 ORACLE PASS 31/31',
    inputs: ['scripts/design-library-slice4-oracle.mjs', 'src/designLibrary/slice4Palettes.ts', 'src/designLibrary/paletteData.generated.ts'],
    rows: ['V14-A05', 'D2-02'],
  },
  {
    id: 'slice5-oracle',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/design-library-slice5-oracle.mjs'],
    expected: 'SLICE5 ORACLE PASS 23/23',
    inputs: ['scripts/design-library-slice5-oracle.mjs', 'src/designLibrary/slice5Directions.ts', 'docs/design-library/RULING-D2-05-SEED.md'],
    rows: ['V14-A05', 'D2-03', 'D2-04', 'D2-05'],
  },
  {
    id: 'slice6-oracle',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/design-library-slice6-oracle.mjs'],
    expected: 'SLICE6 ORACLE PASS 20/20',
    inputs: ['scripts/design-library-slice6-oracle.mjs', 'src/designLibrary/slice6Library.ts', 'src/designLibrary/slice6ProAxes.ts', 'src/designLibrary/slice6Data.ts', 'src/designLibrary/slice6Golden.ts'],
    rows: ['V14-A05', 'D2-07'],
  },
  {
    id: 'reference-blind-check',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/reference-blind-check.mjs'],
    expected: 'all 200/200',
    inputs: ['scripts/reference-blind-check.mjs', 'src/designLibrary/referenceData.generated.ts', 'src/designLibrary/referencePreviewGate.ts', 'src/designLibrary/slice3References.ts'],
    rows: ['V14-A15', 'D2-06', 'R2-01'],
  },
  {
    id: 'manifest-check',
    type: 'cmd',
    command: ['npm', 'run', 'design:manifest'],
    expected: 'quality-gated 555/679',
    inputs: ['scripts/design-library-manifest.mjs', 'src/designLibrary/manifest.ts', 'docs/design-library/count-manifest.json'],
    rows: ['V14-A05', 'V14-A15', 'S2-13'],
  },
  {
    id: 'pixel-contrast-oracle',
    type: 'cmd',
    command: ['node', '--experimental-strip-types', 'scripts/design-library-r3-pixel-contrast-oracle.mjs'],
    expected: 'R3 PIXEL CONTRAST PASS',
    inputs: ['scripts/design-library-r3-pixel-contrast-oracle.mjs', 'docs/design-library/screenshots'],
    rows: ['V14-A14', 'V14-A15', 'P1-4'],
  },
  {
    id: 'r4-screenshot-oracle',
    type: 'fn',
    run: r4ScreenshotCheck,
    inputs: ['docs/design-library/swarm-r4-screenshots-oracle.json', 'docs/design-library/screenshots/swarm-r4'],
    rows: ['V14-A01', 'V14-A03', 'V14-A04', 'V14-A05', 'V14-A06', 'V14-A11', 'V14-A15'],
  },
  ...SMOKE,
];

function keyFor(check) {
  const inputsDigest = hashPaths(check.inputs || []).digest;
  const payload = {
    kind: 'oracle',
    schema: 1,
    id: check.id,
    type: check.type,
    command: check.command || null,
    expected: check.expected || null,
    inputsDigest,
    runtime: dependencyFingerprint(),
  };
  return { key: makeKey(payload), inputsDigest };
}

function runCheck(check) {
  const started = Date.now();
  if (check.type === 'fn') {
    try {
      const res = check.run();
      return { pass: Boolean(res.pass), detail: res.detail || '', durationMs: Date.now() - started };
    } catch (error) {
      return { pass: false, detail: `threw: ${error.message}`, durationMs: Date.now() - started };
    }
  }
  const cmd = check.command;
  const run = spawnSync(cmd[0], cmd.slice(1), { cwd: ROOT, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }, maxBuffer: 20 * 1024 * 1024 });
  const output = `${run.stdout || ''}\n${run.stderr || ''}`;
  const pass = run.status === 0 && (!check.expected || output.includes(check.expected));
  return {
    pass,
    detail: pass ? (check.expected || `exit 0`) : `exit ${run.status}; ${output.trim().split('\n').slice(-3).join(' | ').slice(0, 400)}`,
    durationMs: Date.now() - started,
  };
}

const results = [];
let runCount = 0, cachedCount = 0, skippedCount = 0;

function emit(result) {
  if (!jsonMode) {
    console.log(`INCREMENTAL_ORACLE ${result.pass ? 'PASS' : 'FAIL'} total=${result.total} run=${result.run} cached=${result.cached} skipped=${result.skipped} failures=${result.failures.length}`);
    for (const c of result.checks) {
      console.log(`  ${c.status.padEnd(7)} ${c.pass ? 'ok' : 'FAIL'} ${c.id} key=${String(c.key).slice(0, 12)} ${c.reason}${c.durationMs ? ` (${c.durationMs}ms)` : ''}`);
    }
    if (result.probe) console.log(`  probe   ${result.probe.caught ? 'CAUGHT' : 'SURVIVED'} ${result.probe.id}: ${result.probe.detail}`);
  }
  console.log(`INCREMENTAL_ORACLE_RESULT ${JSON.stringify(result)}`);
}

for (const check of CHECKS) {
  const { key, inputsDigest } = keyFor(check);
  const cachePath = join(cacheDir, `${check.id}.json`);
  let status = 'run';
  let reason = '';
  let pass = false;
  let durationMs = 0;
  let detail = '';

  if (check.type === 'probe-rotation') {
    status = 'skipped';
    reason = flags.probe ? 'run separately by --probe mutation probe' : 'probe rotation runs with --probe or verifier challenge; skipped in normal incremental scope';
    skippedCount += 1;
    results.push({ id: check.id, status, pass: true, reason, key, durationMs: 0, rows: check.rows, inputsDigest, smoke: Boolean(check.smoke) });
    continue;
  }
  if (rowFilter && !check.smoke && !(check.rows || []).includes(rowFilter)) {
    status = 'skipped';
    reason = `row scope ${rowFilter} excludes; check depends on ${check.rows.join(',')}`;
    skippedCount += 1;
    results.push({ id: check.id, status, pass: true, reason, key, durationMs: 0, rows: check.rows, inputsDigest, smoke: Boolean(check.smoke) });
    continue;
  }
  const saved = readJson(cachePath, null);
  if (!full && !check.smoke && saved && saved.key === key && saved.pass === true) {
    status = 'cached';
    reason = `key matches current inputs (${inputsDigest.slice(0, 12)}), runtime and command; original ${saved.runCommit} in ${saved.durationMs}ms`;
    pass = true;
    cachedCount += 1;
    results.push({ id: check.id, status, pass, reason, key, durationMs: 0, rows: check.rows, inputsDigest, smoke: Boolean(check.smoke), originalRunCommit: saved.runCommit, originalDurationMs: saved.durationMs });
    continue;
  }
  if (full) reason = '--full requested';
  else if (check.smoke) reason = 'fixed smoke set runs every incremental pass';
  else if (saved) reason = `input/runtime key changed (stale cached key ${String(saved.key).slice(0, 12)} != ${key.slice(0, 12)})`;
  else reason = 'no cache entry for key';
  const out = runCheck(check);
  pass = out.pass;
  detail = out.detail;
  durationMs = out.durationMs;
  runCount += 1;
  if (pass) {
    writeJson(cachePath, { key, id: check.id, pass: true, runCommit: headCommit(), ranAt: new Date().toISOString(), durationMs, command: check.command || null, inputsDigest, detail });
  } else {
    reason = `${reason}; FAIL: ${detail}`;
  }
  results.push({ id: check.id, status, pass, reason, key, durationMs, rows: check.rows, inputsDigest, smoke: Boolean(check.smoke), detail });
}

const failures = results.filter((r) => !r.pass).map((r) => `${r.id}: ${r.reason}`);
let probe = null;
if (flags.probe) {
  const file = join(ROOT, 'src', 'designLibrary', 'slice5Directions.ts');
  const original = readFileSync(file, 'utf8');
  const needle = '...(state.selectedPackId && !novel ? { stylePackId: state.selectedPackId } : {}),';
  if (!original.includes(needle)) {
    probe = { id: 'canonical-stylePackId-leak', caught: false, detail: 'mutation target line not found; probe cannot run' };
    failures.push(`probe: ${probe.detail}`);
  } else {
    try {
      writeFileSync(file, original.replace(needle, '...(state.selectedPackId ? { stylePackId: state.selectedPackId } : {}),'));
      const started = Date.now();
      const run = spawnSync('node', ['node_modules/vitest/vitest.mjs', 'run', 'tests/r4-d2-05-identity.test.ts'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }, maxBuffer: 20 * 1024 * 1024 });
      const durationMs = Date.now() - started;
      const caught = run.status !== 0;
      probe = {
        id: 'canonical-stylePackId-leak',
        mutation: 'inject stylePackId: state.selectedPackId even when novel composition is active',
        file: 'src/designLibrary/slice5Directions.ts',
        test: 'tests/r4-d2-05-identity.test.ts',
        caught,
        durationMs,
        detail: caught ? `test failed as expected (exit ${run.status}) in ${durationMs}ms` : `SURVIVED: test passed (exit 0) in ${durationMs}ms`,
        restored: true,
      };
      if (!caught) failures.push(`probe ${probe.id} SURVIVED`);
    } finally {
      writeFileSync(file, original);
    }
  }
}

const result = {
  pass: failures.length === 0,
  total: CHECKS.length,
  run: runCount,
  cached: cachedCount,
  skipped: skippedCount,
  denominator: `${results.length} oracle checks (${CHECKS.filter((c) => c.smoke).length} smoke + ${CHECKS.filter((c) => !c.smoke).length} incremental)`,
  failures,
  scope: { full, row: rowFilter || null, probeRequested: Boolean(flags.probe) },
  checks: results,
  probe,
  generatedAt: new Date().toISOString(),
};
emit(result);
process.exit(result.pass ? 0 : 1);
