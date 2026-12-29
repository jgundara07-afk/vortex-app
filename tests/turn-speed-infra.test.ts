import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { screenshotKey, testKey } from '../scripts/cache-lib.mjs';

const ROOT = process.cwd();
const script = (name: string) => join(ROOT, 'scripts', name);
const runNode = (name: string, args: string[] = [], env: Record<string, string> = {}) =>
  execFileSync(process.execPath, [script(name), ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 20 * 1024 * 1024 });

function lastJsonLine(stdout: string, prefix: string): Record<string, unknown> {
  const line = stdout.trim().split('\n').reverse().find((item) => item.startsWith(prefix));
  if (!line) throw new Error(`Missing ${prefix} in output: ${stdout.slice(-400)}`);
  return JSON.parse(line.slice(prefix.length)) as Record<string, unknown>;
}

describe('turn-speed context packet', () => {
  it('has schema, heads, active delta, six open rows with required fields, compressed closed rows, settled decisions, repo map, evidence and cache indexes', () => {
    const ctx = JSON.parse(readFileSync(join(ROOT, 'docs/context/TURN-CONTEXT.json'), 'utf8'));
    expect(ctx.schemaVersion).toBe(1);
    expect(ctx.vortexAppHead).toMatch(/^[0-9a-f]{40}$/);
    expect(ctx.vortexAppHeadShort).toBe(ctx.vortexAppHead.slice(0, 7));
    expect(ctx.vaultActiveDeltaCommit).toBe('bf57e372ae7ea171ea3a574a7f9bb1a61eba4704');
    expect(ctx.activeDeltas[0].file).toBe('Freebuff messages/Vortex/DELTA-TURN-SPEED.md');
    expect(ctx.activeDeltas[0].sections.map((s: { section: string }) => s.section)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', 'Acceptance']);
    expect(ctx.doNotReadUnlessCited.length).toBeGreaterThanOrEqual(4);
    expect(ctx.openRows.map((r: { rowId: string }) => r.rowId)).toEqual(['V14-A02', 'V14-A09', 'V14-A10', 'V14-A12', 'V14-A13']);
    for (const row of ctx.openRows) {
      for (const key of ['rowId', 'source', 'section', 'requirement', 'denominator', 'state', 'files', 'testIds', 'screenshotIds', 'blocker', 'lane', 'lastEvidenceCommit']) {
        expect(row[key], `${row.rowId}.${key}`).toBeDefined();
      }
      expect(row.state).toBe('PARTIAL');
      expect(row.requirement.length).toBeGreaterThan(20);
    }
    const closed = ctx.closedRows.join('\n');
    for (const id of ['V14-A01', 'V14-A03', 'V14-A04', 'V14-A05', 'V14-A06', 'V14-A07', 'V14-A08', 'V14-A11', 'V14-A14', 'V14-A15', 'V14-A16', 'R2-01', 'S2-21', 'D2-11', 'D2-05']) expect(closed).toContain(id);
    expect(closed).toContain('S2-21 PARTIAL');
    expect(closed).toContain('D2-11 PARTIAL');
    expect(ctx.settledDecisions.join('\n')).toContain('No V15');
    expect(ctx.settledDecisions.join('\n')).toContain('no emoji in UI');
    expect(ctx.settledDecisions.join('\n')).toContain('11 PASS / 5 PARTIAL / 0 FAIL');
    expect(ctx.lanes.map((lane: { id: string }) => lane.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'V']);
    expect(ctx.integrator).toContain('orchestrator');
    expect(ctx.sharedFiles.some((f: { path: string }) => f.path === 'src/v2/Slice2App.tsx')).toBe(true);
    expect(ctx.repoMap.entryPoints.length).toBeGreaterThan(0);
    expect(ctx.repoMap.testCommands.length).toBeGreaterThan(2);
    expect(ctx.repoMap.oracleCommands.length).toBeGreaterThan(3);
    expect(ctx.repoMap.screenshotRoutes.length).toBe(10);
    expect(ctx.evidenceIndex.latestCheckpoint).toBe('docs/design-library/SWARM-CHECKPOINT-R7.md');
    expect(existsSync(join(ROOT, ctx.evidenceIndex.latestCheckpoint))).toBe(true);
    expect(ctx.evidenceIndex.partialReasons['V14-A01']).toBeUndefined();
    expect(ctx.evidenceIndex.partialReasons['V14-A02']).toContain('live');
    expect(ctx.cacheIndex.tests.keySchema).toContain('sourceDigest');
    expect(ctx.cacheIndex.screenshots.keySchema).toContain('route');
    expect(ctx.cacheIndex.oracle.invalidation).toContain('Smoke set');
    expect(readFileSync(join(ROOT, 'docs/context/TURN-CONTEXT.md'), 'utf8')).toContain('Open rows (5)');
  });
});

describe('artifact generators', () => {
  it('generates a row packet and verifier packet without builder pass claims', () => {
    const packet = runNode('gen-row-packet.mjs', ['--row', 'V14-A02', '--planned', 'Strengthen slash adapter local-preview proof']);
    expect(packet).toContain('# Row packet — V14-A02');
    expect(packet).toContain('Strengthen slash adapter local-preview proof');
    expect(packet).toContain('## Verifier prompt');
    expect(packet).toContain('## Receipt fields required in the row commit');
    expect(packet).toContain('No generic filler, no emoji in UI');
    const verifier = runNode('gen-verifier-packet.mjs', ['--row', 'V14-A02,V14-A09']);
    expect(verifier).toContain('Builder reasoning: EXCLUDED by construction');
    expect(verifier).toContain('Builder pass claims / completion percentages: EXCLUDED by construction');
    expect(verifier).toContain('| V14-A02 |');
    expect(verifier).toContain('| V14-A09 |');
    expect(verifier).not.toContain('| V14-A01 |');
    expect(verifier).not.toContain('V14-A03');
    expect(verifier).not.toContain('10 PASS / 6 PARTIAL');
    expect(verifier).toContain('Strongest-counterexample prompt');
  });

  it('generates a token-only accessible screen scaffold and rejects generic/emoji input', () => {
    const out = runNode('gen-screen.mjs', ['--name', 'BuildSummary', '--title', 'Local builds', '--purpose', 'Show recent local builds', '--route', '/?screen=test&demo=1', '--testid', 'v14-test']);
    expect(out).toContain('export default function BuildSummary()');
    expect(out).toContain('data-testid="v14-test"');
    expect(out).toContain('data-shot-route="/?screen=test&demo=1"');
    expect(out).toContain('data-shot-viewports="1440x900 375x812"');
    expect(out).toContain('aria-label=');
    expect(out).toContain('onKeyDown=');
    expect(out).toContain('prefers-reduced-motion');
    expect(out).toContain('var(--s0-surface)');
    expect(out).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    const bad = spawnSync(process.execPath, [script('gen-screen.mjs'), '--name', 'Bad', '--title', 'Hello 😀', '--purpose', 'x', '--route', '/', '--testid', 'x'], { cwd: ROOT, encoding: 'utf8' });
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain('Emoji is banned');
    const missing = spawnSync(process.execPath, [script('gen-screen.mjs'), '--name', 'Bad'], { cwd: ROOT, encoding: 'utf8' });
    expect(missing.status).toBe(2);
  });

  it('generates component recipe, oracle fixture and screenshot manifest with real hashes', () => {
    const recipe = JSON.parse(runNode('gen-component-recipe.mjs', ['--name', 'Track row', '--category', 'components', '--archetype', 'music-library-player']));
    expect(recipe.id).toBe('custom-component:track-row');
    expect(recipe.tokens.length).toBeGreaterThanOrEqual(5);
    expect(recipe.states).toEqual(['default', 'hover', 'focus-visible', 'active', 'disabled']);
    expect(recipe.doNot).toContain('no emoji');
    expect(recipe.screenshotHook.viewports).toEqual(['1440x900', '375x812']);
    expect(recipe.compilerFields.recipeId).toBe(recipe.id);

    const fixture = JSON.parse(runNode('gen-oracle-fixture.mjs', ['--name', 'Galaxy music', '--brief', 'a private galaxy music library', '--archetype', 'music-library-player']));
    expect(fixture.id).toBe('fixture:galaxy-music');
    expect(fixture.signals.length).toBeGreaterThanOrEqual(3);
    expect(fixture.bans).toContain('no emoji in UI');
    expect(fixture.expectedGraph.compositionMode).toBe('novel-composition');
    expect(fixture.forbiddenOutputs.length).toBeGreaterThanOrEqual(3);
    expect(fixture.mutationProbes.length).toBeGreaterThanOrEqual(3);

    const manifest = JSON.parse(runNode('gen-screenshot-manifest.mjs', ['--dir', 'docs/design-library/screenshots/swarm-r4', '--oracle', 'docs/design-library/swarm-r4-screenshots-oracle.json']));
    expect(manifest.count).toBe(12);
    expect(manifest.entries).toHaveLength(12);
    for (const entry of manifest.entries) {
      expect(entry.file).toMatch(/\.png$/);
      expect(entry.route).toContain('?screen=');
      expect(entry.viewport).toMatch(/^(1440x900|375x812)$/);
      expect(entry.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(entry.perceptualHash).toMatch(/^[0-9a-f]{16}$/);
      expect(entry.requirementIds.length).toBeGreaterThan(0);
      expect(entry.commit).toMatch(/^[0-9a-f]{7,40}$/);
    }
    expect(new Set(manifest.entries.map((e: { sha256: string }) => e.sha256)).size).toBe(12);
  });

  it('generates the nine-field efficiency receipt with targets and rows/hour comparison', () => {
    const facts = {
      lanes: [{
        lane: 'G', wallClockStart: '04:20', wallClockEnd: '05:00', activeMinutes: 40, idleMinutes: 0, idleCause: '',
        rowsAttempted: 4, rowsClosed: 4, rowsPartial: 0, rowsFailed: 0, rowsBlocked: 0, singleRowCommits: 4, combinedCommits: 0, mergeCommits: 0,
        commitsPerRow: ['abc123'], startupMinutes: 3, citedSections: ['TURN-CONTEXT.json'], fullSpecRereads: 0, fullSpecReason: '',
        testsRun: 2, testsCached: 8, testsTotal: 10, fullSuiteRuns: 1, fullSuiteReason: 'checkpoint', slowestCommands: 'vitest 60s; build 10s; e2e 90s',
        screenshotsCaptured: 2, screenshotsReused: 10, screenshotsTotal: 12, oracleRun: 5, oracleCached: 7, oracleSkipped: 1, oracleTotal: 13, oracleSkippedReason: 'probe only with --probe',
        verifierLagMinutes: 2, verifierConcurrentRows: 4, verifierEndLoadedRows: 0, verifierNote: 'started from first row packet',
        reworkReopened: 0, probesSurvived: 0, cacheInvalidations: 0, mergeConflicts: 0, mergeResolutionMinutes: 0, reworkNote: '', nextRows: ['V14-A01', 'V14-A02'],
      }],
      serialBaselineRowsPerHour: 5.3,
      nextSpeedFix: 'Keep smoke tests single-process and reuse cached non-smoke oracles',
    };
    const receipt = runNode('gen-receipt.mjs', ['--facts', JSON.stringify(facts)]);
    for (const field of ['Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5', 'Field 6', 'Field 7', 'Field 8', 'Field 9']) expect(receipt).toContain(field);
    expect(receipt).toContain('rows/hour');
    expect(receipt).toContain('serial baseline 5.30');
    expect(receipt).toContain('Targets check');
    expect(receipt).toContain('Next speed fix');
    expect(receipt).toContain('80.0%');
  });
});

describe('cache keys and cached tools', () => {
  it('changes test and screenshot keys when inputs, source hashes, env or browser metadata change', () => {
    const a = testKey({ files: ['package.json'], env: { CI: '0' }, command: ['vitest', 'run', 'x'] });
    const b = testKey({ files: ['package.json'], env: { CI: '0' }, command: ['vitest', 'run', 'x'] });
    const c = testKey({ files: ['package.json'], env: { CI: '1' }, command: ['vitest', 'run', 'x'] });
    expect(a.key).toBe(b.key);
    expect(a.key).not.toBe(c.key);
    const tmp = join(ROOT, 'docs/context/__hash_probe.tmp');
    try {
      writeFileSync(tmp, 'alpha');
      const h1 = testKey({ files: [tmp] });
      writeFileSync(tmp, 'beta');
      const h2 = testKey({ files: [tmp] });
      expect(h1.key).not.toBe(h2.key);
    } finally {
      rmSync(tmp, { force: true });
    }
    const s1 = screenshotKey({ route: '/?screen=home&demo=1', viewport: '1440x900', fixtureId: 'galaxy', state: 'home', sourceFiles: ['package.json'], fontFiles: ['package.json'], browserVersion: 'Chromium 140', deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const s2 = screenshotKey({ route: '/?screen=home&demo=1', viewport: '1440x900', fixtureId: 'galaxy', state: 'home', sourceFiles: ['package.json'], fontFiles: ['package.json'], browserVersion: 'Chromium 140', deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const s3 = screenshotKey({ route: '/?screen=home&demo=1', viewport: '1440x900', fixtureId: 'galaxy', state: 'home', sourceFiles: ['package.json'], fontFiles: ['package.json'], browserVersion: 'Chromium 141', deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    expect(s1.key).toBe(s2.key);
    expect(s1.key).not.toBe(s3.key);
    expect(s1.why).toContain('route');
  });

  it('cached-test records miss then honest hit with key, run commit, duration and why, and supports quarantine', () => {
    const cacheDir = join(ROOT, '.cache', 'turn-speed-infra-test');
    rmSync(cacheDir, { recursive: true, force: true });
    mkdirSync(cacheDir, { recursive: true });
    const env = { VORTEX_CACHE_DIR: cacheDir };
    const makeArgs = (extra: string[] = []) => [
      '--files', 'src/designLibrary/slice5Directions.ts,tests/r4-d2-05-identity.test.ts',
      '--tests', 'tests/r4-d2-05-identity.test.ts',
      ...extra,
      '--json', '--', 'node', 'node_modules/vitest/vitest.mjs', 'run', 'tests/r4-d2-05-identity.test.ts',
    ];
    const args = makeArgs();
    const miss = lastJsonLine(runNode('cached-test.mjs', args, env), 'CACHED_TEST_RESULT ');
    expect(miss.cached).toBe(false);
    expect(miss.pass).toBe(true);
    expect(String(miss.key)).toMatch(/^[0-9a-f]{64}$/);
    const hit = lastJsonLine(runNode('cached-test.mjs', args, env), 'CACHED_TEST_RESULT ');
    expect(hit.cached).toBe(true);
    expect(hit.key).toBe(miss.key);
    expect(hit.originalRunCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(Number(hit.originalDurationMs)).toBeGreaterThanOrEqual(0);
    expect(String(hit.whyKeyMatches)).toContain('built from current file hashes');
    const changed = lastJsonLine(runNode('cached-test.mjs', makeArgs(['--env', 'VORTEX_PROBE=1']), env), 'CACHED_TEST_RESULT ');
    expect(changed.cached).toBe(false);
    expect(changed.key).not.toBe(miss.key);

    // Quarantine: a matching test in QUARANTINE.json must rerun fresh and never be cached.
    const qPath = join(ROOT, 'docs/context/QUARANTINE.json');
    const original = readFileSync(qPath, 'utf8');
    try {
      const q = JSON.parse(original);
      q.rows = [{ rowId: 'V14-Q-PROBE', test: 'tests/r4-d2-05-identity.test.ts', reason: 'flaky probe fixture', reruns: 2 }];
      writeFileSync(qPath, JSON.stringify(q, null, 2));
      const quarantined = lastJsonLine(runNode('cached-test.mjs', makeArgs(['--row', 'V14-Q-PROBE']), env), 'CACHED_TEST_RESULT ');
      expect(quarantined.quarantined).toBe(true);
      expect(quarantined.cached).toBe(false);
      expect(quarantined.whyKeyMatches).toContain('not cacheable');
    } finally {
      writeFileSync(qPath, original);
    }
  }, 60_000);

  it('cached-screenshot validates metadata proof and invalidates on key change', () => {
    const cacheDir = join(ROOT, '.cache', 'turn-speed-shot-test');
    rmSync(cacheDir, { recursive: true, force: true });
    mkdirSync(cacheDir, { recursive: true });
    const env = { VORTEX_CACHE_DIR: cacheDir };
    const args = [
      '--route', '/?screen=home&demo=1', '--viewport', '1440x900', '--fixture', 'galaxy-music-library', '--state', 'home-cache-probe',
      '--sources', 'src/v14/r4-home.css', '--fonts', 'package.json', '--browser-version', 'Chromium 140', '--device-scale', '1', '--reduced-motion', 'no-preference',
      '--file', 'docs/design-library/screenshots/swarm-r4/desktop/a01-home-1440x900.png', '--requirement', 'V14-A01',
    ];
    const miss = lastJsonLine(runNode('cached-screenshot.mjs', args, env), 'SCREENSHOT_CACHE_RESULT ');
    expect(miss.cached).toBe(false);
    expect(miss.width).toBe(1440);
    expect(miss.height).toBe(900);
    const hit = lastJsonLine(runNode('cached-screenshot.mjs', args, env), 'SCREENSHOT_CACHE_RESULT ');
    expect(hit.cached).toBe(true);
    expect(hit.key).toBe(miss.key);
    expect(hit.originalCommit).toMatch(/^[0-9a-f]{7,40}$/);
    const changed = lastJsonLine(runNode('cached-screenshot.mjs', [...args, '--browser-version', 'Chromium 141'], env), 'SCREENSHOT_CACHE_RESULT ');
    expect(changed.cached).toBe(false);
    expect(changed.key).not.toBe(miss.key);
    expect(existsSync(join(cacheDir, 'screenshots'))).toBe(true);
  }, 30_000);
});

describe('incremental oracle', () => {
  it('reports run/cached/skipped denominator and catches the planted canonical-stylePackId mutation', () => {
    const sourcePath = join(ROOT, 'src/designLibrary/slice5Directions.ts');
    const beforeSource = readFileSync(sourcePath, 'utf8');
    const first = lastJsonLine(runNode('incremental-oracle.mjs', ['--json']), 'INCREMENTAL_ORACLE_RESULT ');
    expect(first.pass).toBe(true);
    expect(first.total).toBe(14);
    expect(first.denominator).toBe('14 oracle checks (6 smoke + 8 incremental)');
    expect(Number(first.run) + Number(first.cached) + Number(first.skipped)).toBe(14);
    expect(Number(first.skipped)).toBe(1);
    const checks = first.checks as Array<{ id: string; status: string; reason: string }>;
    expect(checks.find((c) => c.id === 'smoke-mutation-probe-rotation')?.status).toBe('skipped');
    expect(checks.find((c) => c.id === 'smoke-mutation-probe-rotation')?.reason).toContain('probe');
    expect(checks.filter((c) => c.status === 'cached').every((c) => c.reason.includes('key matches'))).toBe(true);

    const second = lastJsonLine(runNode('incremental-oracle.mjs', ['--json']), 'INCREMENTAL_ORACLE_RESULT ');
    expect(second.pass).toBe(true);
    expect(Number(second.cached)).toBeGreaterThanOrEqual(7);
    expect(Number(second.run)).toBeLessThanOrEqual(5);
    expect(Number(second.run) + Number(second.cached) + Number(second.skipped)).toBe(14);

    const probeOut = lastJsonLine(runNode('incremental-oracle.mjs', ['--probe', '--json']), 'INCREMENTAL_ORACLE_RESULT ');
    const probe = probeOut.probe as { caught: boolean; id: string; restored: boolean };
    expect(probe.id).toBe('canonical-stylePackId-leak');
    expect(probe.caught).toBe(true);
    expect(probe.restored).toBe(true);
    expect(probeOut.pass).toBe(true);
    expect(readFileSync(sourcePath, 'utf8')).toBe(beforeSource);
  }, 120_000);
});
