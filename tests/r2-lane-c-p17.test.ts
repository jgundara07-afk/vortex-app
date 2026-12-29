// R2 Lane C P1-7: one test denominator in checkpoint claims; old conflicting snapshot is marked historical.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('R2 P1-7 denominator consistency', () => {
  it('old Slice 5/6 checkpoint no longer claims two different test denominators', () => {
    const old = read('docs/design-library/SLICE5-6-CHECKPOINT.md');
    expect(old).toContain('Superseded');
    expect(old).not.toContain('57 files / 544 tests');
    expect(old).not.toContain('56 test files passed, 537 tests passed');
  });

  it('R1 swarm checkpoint Build Receipt claims one denominator and never labels Playwright CLI as passed', () => {
    const r1 = read('docs/design-library/SWARM-CHECKPOINT-R1.md');
    const receipt = r1.slice(r1.indexOf('## Build Receipt'), r1.indexOf('## Disclosed limits'));
    expect(receipt).toContain('60 files / 572 tests passed');
    expect(receipt).not.toContain('537');
    expect(receipt).not.toContain('544');
    expect(receipt).toMatch(/test:e2e.*exit 1 before tests|NOT RUN/);
    expect(receipt).not.toMatch(/test:e2e.*passed/i);
  });
});
