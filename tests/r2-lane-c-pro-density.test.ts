// R2 Lane C P1-5: Pro detail behind a details block.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('R2 P1-5 Pro density: counts and axis detail behind details', () => {
  it('Pro panel keeps edit preview/search/lock/reset/repair visible and puts counts/axis detail in a details block', () => {
    const panel = read('src/v2/ProAxesPanel.tsx');
    for (const hook of ['pro-axis-preview', 'pro-axis-search', 'pro-axis-option', 'pro-axis-lock', 'pro-axis-reset', 'pro-axis-repair', 'pro-axis-apply']) {
      expect(panel, hook).toContain(`data-testid="${hook}"`);
    }
    expect(panel).toContain('data-testid="pro-axis-details"');
    expect(panel).toContain('<details');
    expect(panel).toContain('<summary>Pro details');
    expect(panel).toContain('data-testid="pro-axis-plain"');
    const detailsAt = panel.indexOf('data-testid="pro-axis-details"');
    expect(panel.slice(detailsAt)).toContain('pro-axis-ban');
    expect(panel.slice(detailsAt)).toContain('s6-pro__tokens');
  });
});
