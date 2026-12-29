// R3 Lane C: pixel contrast assertion from rendered screenshots.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

describe('R3 Lane C: pixel contrast oracle from screenshots', () => {
  it('passes pixel sampling for all three tiers and rejects a low-contrast synthetic fixture', () => {
    execFileSync(process.execPath, ['scripts/design-library-r3-pixel-contrast-oracle.mjs'], { cwd: root, stdio: 'pipe' });
    const oracle = JSON.parse(readFileSync(join(root, 'docs/design-library/r3-pixel-contrast-oracle.json'), 'utf8'));
    expect(oracle.pass).toBe(true);
    expect(oracle.screenshots).toBe(6);
    expect(oracle.textBoxes).toBe(72);
    expect(oracle.failedTextBoxes).toBe(0);
    expect(oracle.syntheticLowContrastRejected).toBe(true);
    expect(oracle.tiers.map((tier) => [tier.tier, tier.pass, tier.samples])).toEqual([
      ['Safe', true, 24],
      ['Bold', true, 24],
      ['Wild', true, 24],
    ]);
    for (const tier of oracle.tiers) expect(tier.minRatio).toBeGreaterThanOrEqual(4.5);
    expect(oracle.scope.toLowerCase()).toContain('not a full wcag audit');
    expect(oracle.scope.toLowerCase()).toContain('not a live-browser e2e pass');
  });
});
