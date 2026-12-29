import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const manifest = JSON.parse(readFileSync(join(ROOT, 'docs/context/LANE-CACHE.json'), 'utf8')) as {
  schemaVersion: number;
  rule: string;
  entries: Array<{ id: string; kind: string; lanes: string[]; tests?: string; file?: string }>;
};
const script = readFileSync(join(ROOT, 'scripts/lane-cache.mjs'), 'utf8');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };

describe('R6 lane cache defaults and pre-warm', () => {
  it('routes every lane test and screenshot through the cached wrappers', () => {
    expect(pkg.scripts['lane:start']).toContain('lane-cache.mjs start');
    expect(pkg.scripts['lane:check']).toContain('lane-cache.mjs check');
    expect(script).toContain("'scripts/cached-test.mjs'");
    expect(script).toContain("'scripts/cached-screenshot.mjs'");
    expect(script).toContain('LANE_CACHE_PREWARM');
    expect(script).toContain('LANE_CACHE_RATE');
    expect(script).toContain('hitRate >= minRate');
    expect(manifest.rule).toContain('Warm-up misses are reported separately and are never counted as hits');
  });

  it('has test entries for every active lane and real file paths or planned A10 files', () => {
    const ids = manifest.entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    const testEntries = manifest.entries.filter((entry) => entry.kind === 'test');
    expect(testEntries.length).toBeGreaterThanOrEqual(6);
    const lanes = new Set(testEntries.flatMap((entry) => entry.lanes));
    for (const lane of ['A', 'D', 'F', 'G']) expect(lanes.has(lane), `lane ${lane}`).toBe(true);
    for (const entry of testEntries) {
      expect(entry.tests, entry.id).toBeTruthy();
      expect(entry.tests).toMatch(/^tests\/.+\.test\.ts$/);
    }
  });
});
