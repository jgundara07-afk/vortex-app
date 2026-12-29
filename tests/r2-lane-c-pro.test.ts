// R2 Lane C contracts: P1-6 Pro axis previews show their own trait; P1-5 Pro detail behind details.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PRO_AXES,
  createProAxesState,
  proAxisOptions,
  proAxisPreview,
  proAxisTraitFailures,
  setProAxis,
} from '../src/designLibrary/slice6ProAxes.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('R2 P1-6 Pro axis preview traits', () => {
  it('Frosted Glass renders as frosted glass: blur, translucency and highlight edge, not a generic card', () => {
    let state = createProAxesState();
    const frosted = proAxisOptions('material').find((option) => /frosted glass/i.test(option.name));
    expect(frosted, 'Frosted Glass option exists').toBeTruthy();
    state = setProAxis(state, 'material', frosted!.id);
    const preview = proAxisPreview(state, 'material');
    expect(preview.name).toBe('Frosted Glass');
    expect(preview.trait.key).toBe('material:frosted-glass');
    expect(preview.trait.backdropFilter).toContain('blur(');
    expect(preview.trait.surfaceOpacity).toBeLessThan(1);
    expect(preview.trait.highlight).toBeTruthy();
    expect(preview.trait.signature).not.toMatch(/generic/i);
    expect(proAxisTraitFailures(preview)).toEqual([]);
  });

  it('every one of the 14 Pro axes previews its own trait recognizably on its named archetype', () => {
    const state = createProAxesState();
    for (const axis of PRO_AXES) {
      const preview = proAxisPreview(state, axis.id);
      expect(preview.trait.axis, axis.id).toBe(axis.id);
      expect(preview.trait.key, axis.id).toContain(`${axis.id}:`);
      expect(preview.trait.signature.trim().length, axis.id).toBeGreaterThan(8);
      expect(preview.trait.effect.trim().length, axis.id).toBeGreaterThan(3);
      expect(proAxisTraitFailures(preview), axis.id).toEqual([]);
    }
    // Each axis produces a different trait family, not one generic card.
    const keys = PRO_AXES.map((axis) => proAxisPreview(state, axis.id).trait.key.split(':')[0]);
    expect(new Set(keys).size).toBe(14);
  });

  it('mutation: replacing a preview with a generic card fails the trait assertion', () => {
    let state = createProAxesState();
    const frosted = proAxisOptions('material').find((option) => /frosted glass/i.test(option.name))!;
    state = setProAxis(state, 'material', frosted.id);
    const real = proAxisPreview(state, 'material');
    const generic = {
      ...real,
      trait: { axis: 'material' as const, key: 'generic', label: 'Generic card', signature: 'generic card', effect: 'generic' },
      visual: { ...real.visual, backdropFilter: undefined, surfaceOpacity: undefined, highlight: undefined },
    };
    const failures = proAxisTraitFailures(generic);
    expect(failures.join(' ')).toMatch(/generic|frosted|blur/i);
    // Also a frosted-glass option stripped of blur/translucency must fail.
    const stripped = { ...real, trait: { ...real.trait, backdropFilter: undefined, surfaceOpacity: 1, highlight: undefined } };
    expect(proAxisTraitFailures(stripped).join(' ')).toMatch(/frosted|blur/i);
  });

  it('Pro panel renders the trait element with its key and frosted visual style hooks', () => {
    const panel = read('src/v2/ProAxesPanel.tsx');
    expect(panel).toContain('data-testid="pro-axis-trait"');
    expect(panel).toContain('data-trait-key');
    expect(panel).toContain('backdropFilter');
    expect(panel).toContain('surfaceOpacity');
    expect(panel).toContain('proAxisTraitFailures');
    const css = read('src/v2/slice6.css');
    expect(css).toMatch(/s6-pro__trait/);
    expect(css).toMatch(/backdrop-filter/);
  });
});
