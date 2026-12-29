// Slice 6 contracts. Core modules landed before this file; see docs/design-library/fail-first-slice6.txt.
import { describe, expect, it } from 'vitest';
import { buildAllCurrentOptions, buildCountManifest, buildSlice6Options, validateOptionCatalog, validateSlice6Catalog, SLICE6_COUNTS, SLICE6_COMPONENT_SEEDS, SLICE6_IMAGERY_SEEDS } from '../src/designLibrary/index.ts';

describe('Slice 6 / D2-07 component and imagery recipes', () => {
  it('has 60 component recipes and 30 imagery/icon styles with full quality-gated records', () => {
    const all = buildAllCurrentOptions();
    const slice6 = buildSlice6Options();
    expect(SLICE6_COMPONENT_SEEDS).toHaveLength(SLICE6_COUNTS.components);
    expect(SLICE6_IMAGERY_SEEDS).toHaveLength(SLICE6_COUNTS.imagery);
    expect(slice6.filter((o) => o.category === 'components')).toHaveLength(60);
    expect(slice6.filter((o) => o.category === 'imagery')).toHaveLength(30);
    const validation = validateSlice6Catalog(slice6);
    expect(validation.failures).toEqual([]);
    expect(validation.pass).toBe(true);
    const catalog = validateOptionCatalog(all);
    expect(catalog.duplicateIds).toEqual([]);
    expect(catalog.nearDuplicateFailures).toEqual([]);
    expect(catalog.qualityGateFailures.filter((f) => f.id.startsWith('components:') || f.id.startsWith('imagery:'))).toEqual([]);
    for (const option of slice6) {
      expect(option.rights.exportable).toBe(true);
      expect(option.tokens.length).toBeGreaterThanOrEqual(6);
      expect(option.nearestNeighbor.difference).toContain(option.name);
      expect(option.preview.kind).toBe('procedural');
      expect(option.preview.archetype).toMatch(/^(game-quest-map|music-library-player|booking-flow|finance-dashboard|children-learning|analog-synth-tool)$/);
    }
    expect(new Set(slice6.map((o) => o.preview.asset)).size).toBe(90);
    expect(new Set(slice6.map((o) => o.preview.archetype)).size).toBe(6);
    expect(new Set(slice6.map((o) => o.distinctTrait)).size).toBe(90);
  });

  it('manifest reaches 728 current records and 589/679 quality-gated while components/imagery await their visual gate', () => {
    const manifest = buildCountManifest();
    expect(manifest.summary.currentTotal).toBe(728);
    expect(manifest.summary.qualityGatedTotal).toBe(589);
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.duplicateIds).toEqual([]);
    expect(manifest.nearDuplicateFailures).toEqual([]);
    const byCategory = Object.fromEntries(manifest.categories.map((c) => [c.id, c]));
    expect(byCategory.components.current).toBe(60);
    expect(byCategory.components.qualityGated).toBe(0);
    expect(byCategory.imagery.current).toBe(30);
    expect(byCategory.imagery.qualityGated).toBe(0);
    for (const category of manifest.categories.filter((c) => c.id !== 'components' && c.id !== 'imagery')) expect(category.qualityGated, category.id).toBeGreaterThan(0);
    expect(manifest.categories.reduce((sum, c) => sum + c.qualityGated, 0)).toBe(589);
    expect(manifest.categories.find((c) => c.id === 'components')!.qualityGated).toBe(0);
    expect(manifest.categories.find((c) => c.id === 'imagery')!.qualityGated).toBe(0);
  });
});
