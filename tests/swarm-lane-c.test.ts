// Swarm Lane C contracts: planted duplicate recolor gate, curated OFL typography with loading cost,
// palette preset range order, Pro axis editability/mutation safety and denominator wall UI.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildAllCurrentOptions,
  buildCountManifest,
  buildPalettePresets,
  buildSlice2Options,
  typographySpecimen,
  validateOptionCatalog,
} from '../src/designLibrary/index.ts';
import { createProAxesState, proAxesSelections, setProAxis, PRO_AXES, proAxisOptions } from '../src/designLibrary/slice6ProAxes.ts';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('Swarm Lane C gates', () => {
  it('dedupe gate rejects a planted recolor duplicate even with new id, name, trait and preview asset', () => {
    const all = buildAllCurrentOptions();
    const source = all.find((option) => option.id === 'components:modal-dialog')!;
    expect(source).toBeDefined();
    const planted = {
      ...source,
      id: 'components:modal-dialog-recolor-copy',
      name: 'Modal Dialog Recolor Copy',
      distinctTrait: 'A completely reworded trait that hides the same anatomy behind a new accent colour.',
      preview: { ...source.preview, asset: 'procedural://components/modal-dialog-recolor-copy' },
      tokens: source.tokens.map((token) => token.replace('recipe: modal-dialog', 'recipe: modal-dialog-recolor-copy')),
    };
    const catalog = validateOptionCatalog([...all, planted]);
    expect(catalog.pass).toBe(false);
    expect(catalog.nearDuplicateFailures.join(' ')).toContain('modal-dialog-recolor-copy');
  });

  it('all 40 typography pairings use curated OFL web fonts with weights, licence and real loading cost', () => {
    const pairings = buildSlice2Options().filter((option) => option.category === 'typography');
    expect(pairings).toHaveLength(40);
    for (const option of pairings) {
      const specimen = typographySpecimen(option.id)!;
      expect(specimen, option.id).toBeDefined();
      expect(specimen.licence, option.id).toMatch(/SIL Open Font License 1\.1/);
      expect(specimen.weights, option.id).toMatch(/display \d+(?:\/\d+)?/);
      expect(specimen.weights, option.id).not.toMatch(/undefined/);
      expect(specimen.loadingCost, option.id).toMatch(/^[1-9]\d* KB/);
      expect(option.tokens.join(' | '), option.id).toMatch(/weights:/);
      expect(option.tokens.join(' | '), option.id).toMatch(/SIL Open Font License 1\.1/);
      expect(option.tokens.join(' | '), option.id).not.toMatch(/system fonts only/);
    }
    const distinctFamilies = new Set(pairings.map((option) => typographySpecimen(option.id)!.displayFont));
    expect(distinctFamilies.size).toBeGreaterThanOrEqual(20);
  });

  it('palette preset order interleaves families and lightness so the first 12 show range', () => {
    const presets = buildPalettePresets();
    expect(presets).toHaveLength(100);
    const first12 = presets.slice(0, 12);
    expect(new Set(first12.map((preset) => preset.family)).size).toBeGreaterThanOrEqual(6);
    const lightness = first12.map((preset) => {
      const hex = preset.colors.ground.replace('#', '');
      return (parseInt(hex.slice(0, 2), 16) + parseInt(hex.slice(2, 4), 16) + parseInt(hex.slice(4, 6), 16)) / 3;
    });
    expect(Math.max(...lightness) - Math.min(...lightness)).toBeGreaterThan(100);
  });

  it('every one of the 14 Pro axes can be edited and refuses silent mutation when frozen', () => {
    for (const axis of PRO_AXES) {
      const state = createProAxesState();
      const options = proAxisOptions(axis.id);
      const alternate = options.find((option) => option.id !== state.choices[axis.id].optionId)!;
      expect(alternate, axis.id).toBeDefined();
      const frozen = Object.freeze({ ...state, choices: Object.freeze({ ...state.choices }) });
      const next = setProAxis(frozen as typeof state, axis.id, alternate.id);
      expect(next.choices[axis.id].optionId, axis.id).toBe(alternate.id);
      for (const other of PRO_AXES) {
        if (other.id !== axis.id) expect(next.choices[other.id].optionId, `${axis.id} touched ${other.id}`).toBe(state.choices[other.id].optionId);
      }
      expect(proAxesSelections(next)).toHaveLength(14);
      expect(frozen.choices[axis.id].optionId).toBe(state.choices[axis.id].optionId);
    }
  });

  it('component and imagery records carry distinct anatomy tokens, previews and no repeated plain effect', () => {
    const slice6 = buildAllCurrentOptions().filter((option) => option.category === 'components' || option.category === 'imagery');
    expect(slice6.filter((option) => option.category === 'components')).toHaveLength(60);
    expect(slice6.filter((option) => option.category === 'imagery')).toHaveLength(30);
    const effects = slice6.map((option) => `${option.category}|${option.plainEffect.split(': ').slice(1).join(': ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`);
    expect(new Set(effects).size).toBe(90);
    expect(validateOptionCatalog(slice6).pass).toBe(true);
  });

  it('one palette engine only: reference pack and design engine import colour math from slice4Palettes', () => {
    const compiler = read('src/compiler/palette.ts');
    const referencePack = read('src/designLibrary/referencePack.ts');
    const designEngine = read('src/v2/designEngine.ts');
    expect(compiler).toContain("from '../designLibrary/slice4Palettes.ts'");
    expect(referencePack).toContain("import { hexToRgb } from './slice4Palettes.ts'");
    expect(referencePack).not.toMatch(/function hexToRgb/);
    expect(designEngine).toContain("from '../designLibrary/slice4Palettes.ts'");
    expect(designEngine).not.toMatch(/function luminance/);
    expect(designEngine).not.toMatch(/function srgb/);
  });

  it('manifest per-category denominators are exact and sum to the summary', () => {
    const manifest = buildCountManifest();
    const byId = Object.fromEntries(manifest.categories.map((category) => [category.id, category]));
    expect(byId.components.pilot).toBe(60);
    expect(byId.components.current).toBe(60);
    expect(byId.components.qualityGated).toBe(60);
    expect(byId.imagery.pilot).toBe(30);
    expect(byId.imagery.current).toBe(30);
    expect(byId.imagery.qualityGated).toBe(30);
    expect(byId.palettes.pilot).toBe(100);
    expect(byId.palettes.current).toBe(113);
    expect(byId.palettes.qualityGated).toBe(100);
    for (const category of manifest.categories) {
      expect(category.qualityGated, category.id).toBeLessThanOrEqual(category.current);
      expect(category.pilot, category.id).toBeGreaterThan(0);
    }
    expect(manifest.categories.reduce((sum, category) => sum + category.current, 0)).toBe(manifest.summary.currentTotal);
    expect(manifest.categories.reduce((sum, category) => sum + category.pilot, 0)).toBe(manifest.summary.pilotTotal);
    expect(manifest.summary.pilotTotal).toBe(679);
  });

  it('denominator wall is behind Pro details with one plain line, driven by manifest counts', () => {
    const panel = read('src/v2/DesignLibraryPanel.tsx');
    expect(panel).toContain('data-testid="library-plain-summary"');
    expect(panel).toContain('data-testid="library-denominator-details"');
    expect(panel).toContain('<details');
    expect(panel).not.toMatch(/Library truth after Slice 4: 589 quality-gated options of 679/);
    const manifest = buildCountManifest();
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.categories.reduce((sum, category) => sum + category.qualityGated, 0)).toBe(manifest.summary.qualityGatedTotal);
  });
});
