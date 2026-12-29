import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const script = (name: string) => join(ROOT, 'scripts', name);
const manifest = JSON.parse(readFileSync(join(ROOT, 'docs/context/LANE-CACHE.json'), 'utf8')) as {
  schemaVersion: number;
  rule: string;
  entries: Array<{ id: string; kind: string; lanes: string[]; tests?: string; file?: string }>;
};
const wrapper = readFileSync(join(ROOT, 'scripts/lane-cache.mjs'), 'utf8');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };

describe('R6 lane cache defaults and pre-warm', () => {
  it('routes every lane test and screenshot through the cached wrappers', () => {
    expect(pkg.scripts['lane:start']).toContain('lane-cache.mjs start');
    expect(pkg.scripts['lane:check']).toContain('lane-cache.mjs check');
    expect(wrapper).toContain("'scripts/cached-test.mjs'");
    expect(wrapper).toContain("'scripts/cached-screenshot.mjs'");
    expect(wrapper).toContain('LANE_CACHE_PREWARM');
    expect(wrapper).toContain('LANE_CACHE_RATE');
    expect(wrapper).toContain('hitRate >= minRate');
    expect(manifest.rule).toContain('Warm-up misses are reported separately and are never counted as hits');
  });

  it('has test entries for every active lane and real test paths', () => {
    const ids = manifest.entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    const testEntries = manifest.entries.filter((entry) => entry.kind === 'test');
    expect(testEntries.length).toBeGreaterThanOrEqual(9);
    const lanes = new Set(testEntries.flatMap((entry) => entry.lanes));
    for (const lane of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) expect(lanes.has(lane), `lane ${lane}`).toBe(true);
    for (const entry of testEntries) {
      expect(entry.tests, entry.id).toBeTruthy();
      expect(entry.tests).toMatch(/^tests\/.+\.test\.ts$/);
    }
  });

  it('pre-warms a real key, then reuses it with an end-to-end start and check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-lane-cache-'));
    try {
      const tempManifest = join(dir, 'lane-cache.json');
      writeFileSync(
        tempManifest,
        JSON.stringify({
          schemaVersion: 1,
          entries: [
            {
              id: 'tiny-pass',
              kind: 'test',
              lanes: ['T'],
              files: 'scripts/lane-cache.mjs',
              tests: 'tests/r6-lane-cache.test.ts',
              row: 'R6-SPEED-CACHE',
              command: ['node', '-e', 'process.exit(0)'],
            },
          ],
        }),
        'utf8',
      );
      const env = { ...process.env, VORTEX_CACHE_DIR: join(dir, 'cache') };
      const run = (phase: string, extra: string[] = []) =>
        execFileSync(process.execPath, [script('lane-cache.mjs'), phase, '--lane', 'T', '--manifest', tempManifest, ...extra], {
          cwd: ROOT,
          encoding: 'utf8',
          env,
        });
      const cold = run('start');
      expect(cold).toContain('LANE_CACHE_PREWARM lane=T');
      expect(cold).toContain('0 hits/1 misses');
      const warm = run('check', ['--min-rate', '0.6']);
      expect(warm).toContain('LANE_CACHE CHECK lane=T kind=test id=tiny-pass HIT');
      expect(warm).toContain('ratePass=true');
      const rateFile = JSON.parse(readFileSync(join(dir, 'cache', 'hit-rate-T.json'), 'utf8')) as {
        tests: { hits: number; requested: number; hitRate: number; keys: Array<{ key: string; cached: boolean }> };
      };
      expect(rateFile.tests.hits).toBe(1);
      expect(rateFile.tests.requested).toBe(1);
      expect(rateFile.tests.hitRate).toBe(1);
      expect(rateFile.tests.keys[0].cached).toBe(true);
      expect(rateFile.tests.keys[0].key).toMatch(/^[0-9a-f]{64}$/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
