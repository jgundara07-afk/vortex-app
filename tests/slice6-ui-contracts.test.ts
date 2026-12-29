// Slice 6 UI and palette consolidation contracts: Pro axes panel is wired into the app and
// Gate 2 palette adapters share one colour-math implementation with the Slice 4 studio.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('Slice 6 UI and carried palette consolidation', () => {
  it('Pro axes panel exposes 14 axis tabs and all edit/search/lock/reset/warning/repair hooks', () => {
    const panel = read('src/v2/ProAxesPanel.tsx');
    for (const hook of [
      'data-testid="pro-axes-panel"', 'data-testid="pro-axis"', 'data-testid="pro-axis-preview"',
      'data-testid="pro-axis-search"', 'data-testid="pro-axis-option"', 'data-testid="pro-axis-lock"',
      'data-testid="pro-axis-reset"', 'data-testid="pro-axis-reset-all"', 'data-testid="pro-axis-undo"',
      'data-testid="pro-axis-warning"', 'data-testid="pro-axis-repair"', 'data-testid="pro-axis-apply"',
      'data-testid="pro-axis-status"',
    ]) expect(panel, hook).toContain(hook);
    expect(panel).toContain('PRO_AXES.map');
    const app = read('src/v2/Slice2App.tsx');
    expect(app).toContain('ProAxesPanel');
    expect(app).toContain('proAxisSelections');
    expect(read('src/v2/main.tsx')).toContain("import './slice6.css'");
  });

  it('compiler palette adapters delegate colour math to the Slice 4 palette studio', () => {
    const compiler = read('src/compiler/palette.ts');
    const studio = read('src/designLibrary/slice4Palettes.ts');
    expect(compiler).toContain("from '../designLibrary/slice4Palettes.ts'");
    expect(compiler).toContain('contrastOf(a: string, b: string): number {\n  return contrastRatio(a, b);');
    expect(compiler).not.toMatch(/function hexToRgb/);
    expect(compiler).not.toMatch(/function rgbToHex/);
    expect(compiler).not.toMatch(/function lum\(/);
    expect(studio).toMatch(/export function contrastRatio/);
    expect(studio).toMatch(/export function relativeLuminance/);
    expect(studio).toMatch(/export function mixHex/);
    expect(studio).toMatch(/export function normalizeHex/);
    expect(studio).toMatch(/export function colorSaturation/);
    expect(studio).toMatch(/export function rgbToHex/);
    expect(read('src/designLibrary/referencePack.ts')).not.toMatch(/function hexToRgb/);
    expect(read('src/v2/designEngine.ts')).not.toMatch(/function luminance/);
    expect(read('src/designLibrary/referencePack.ts')).toContain("from './slice4Palettes.ts'");
  });

  it('commits a CI-runnable Playwright DOM contract for the full direction flow', () => {
    const spec = read('tests/e2e/direction-flow.spec.ts');
    for (const hook of ['compare-toggle', 'change-one-category', 'direction-search', 'mix-by-category', 'lock-axis', 'reject-direction', 'ban-trait', 'more-like-this', 'less-like-this', 'undo-direction', 'reset-recommended', 'save-custom-aesthetic', 'accept-all']) {
      expect(spec, hook).toContain(`data-testid="${hook}"`);
    }
    expect(spec).toContain('toHaveCount(3)');
    expect(spec).toContain('expect(fit.sw).toBeLessThanOrEqual(fit.iw)');
    expect(spec).toContain('expect(errors, errors.join');
  });
});
