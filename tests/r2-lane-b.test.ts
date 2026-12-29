// R2 Lane B contracts: P0-2 novel base, P1-4 preview contrast/trade-off, P1-5 beginner density.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileFlow } from '../src/compiler/index.ts';
import {
  composeHybrid,
  createDirectionStudio,
  directionCompilePatch,
  fixtureInput,
  setCustomAxis,
  DIRECTION_FIXTURES,
  previewContrastFailures,
} from '../src/designLibrary/slice5Directions.ts';

function hybridStudio() {
  const base = createDirectionStudio({ ...fixtureInput('calm-booking'), preferredPackId: undefined });
  return composeHybrid(base, [
    { name: 'minimal-utility', weight: 60 },
    { name: 'editorial-paper', weight: 25 },
    { name: 'pixel-16bit', weight: 15 },
  ]);
}

describe('R2 Lane B / P0-2: novel base has no canonical selectedPackId or stylePackId', () => {
  it('a 60/25/15 hybrid stores no canonical selectedPackId and keeps the start pack as a labelled suggestion only', () => {
    const hybrid = hybridStudio();
    expect(hybrid.selectedPackId).toBe('novel-composition');
    expect(hybrid.selectedPackId).not.toBe('minimal-utility');
    expect(hybrid.selectedPackId).not.toBe('editorial-paper');
    expect(hybrid.startingPackId).toBe('minimal-utility');
    expect(hybrid.grounding.origin).toBe('hybrid');
  });

  it('compiles no canonical stylePackId and derives typography, layout, material, motion and effects from weighted sources', () => {
    const input = { ...fixtureInput('calm-booking'), preferredPackId: undefined };
    const hybrid = hybridStudio();
    const patch = directionCompilePatch(hybrid);
    expect(patch.stylePackId).toBeUndefined();
    expect('stylePackId' in patch).toBe(false);
    const cb = patch.customComposition.composedBase!;
    expect(cb.axisSources?.typography).toContain('minimal-utility 60%');
    expect(cb.axisSources?.layout).toContain('editorial-paper 25%');
    expect(cb.axisSources?.material).toContain('editorial-paper 25%');
    expect(cb.axisSources?.motion).toContain('pixel-16bit 15%');
    expect(cb.axisSources?.effects).toContain('minimal-utility 60%');
    expect(cb.typography.length).toBeGreaterThan(0);
    expect(cb.layout.length).toBeGreaterThan(0);
    expect(cb.material.length).toBeGreaterThan(0);
    expect(cb.motion.length).toBeGreaterThan(0);
    expect(cb.effects.length).toBeGreaterThan(0);
    const { graph } = compileFlow({ ...input, ...patch });
    expect(graph.design.packId).toBe('novel-composition');
    expect(graph.design.aestheticId).toBe('novel-composition');
    expect(graph.design.aestheticId).not.toBe('minimal-utility');
    expect(graph.outputs.inferenceJson).toContain('novel-composition');
    expect(graph.outputs.promptMd).toContain('Custom composition (hybrid)');
    expect(graph.outputs.promptMd).toContain('typography from weighted influence minimal-utility 60%');
    expect(graph.outputs.promptMd).not.toContain('Style pack: minimal-utility');
  });

  it('custom axis values override non-palette sources and keep custom provenance in the composed base', () => {
    const input = { ...fixtureInput('calm-booking'), preferredPackId: undefined };
    const hybrid = setCustomAxis(setCustomAxis(hybridStudio(), 'typography', 'Cormorant Garamond', ['OFL']), 'material', 'Raw clay plaster', ['chalk']);
    const patch = directionCompilePatch(hybrid);
    const cb = patch.customComposition.composedBase!;
    expect(cb.axisSources?.typography).toContain('custom axis typography: Cormorant Garamond');
    expect(cb.typography.some((role) => role.font === 'Cormorant Garamond')).toBe(true);
    expect(cb.axisSources?.material).toContain('custom axis material: Raw clay plaster');
    expect(cb.material[0]).toBe('Raw clay plaster');
    expect(patch.customComposition.customValues.some((item) => item.axis === 'typography' && item.provenance === 'custom')).toBe(true);
    const { graph } = compileFlow({ ...input, ...patch });
    expect(graph.outputs.promptMd).toContain('Raw clay plaster');
    expect(graph.design.packId).toBe('novel-composition');
  });

  it('mutation probe: a patch that reintroduces a canonical stylePackId fails the novel leak invariant', () => {
    const hybrid = hybridStudio();
    const patch = directionCompilePatch(hybrid);
    const { graph } = compileFlow({ ...fixtureInput('calm-booking'), preferredPackId: undefined, ...patch });
    const novelLeak = (p: { stylePackId?: string }, d: { packId: string }) => p.stylePackId ?? (d.packId !== 'novel-composition' ? d.packId : null);
    expect(novelLeak(patch, graph.design)).toBeNull();
    // Planted mutation: canonical stylePackId injected into the novel patch.
    const mutated = { ...patch, stylePackId: 'minimal-utility' };
    expect(novelLeak(mutated, graph.design)).toBe('minimal-utility');
  });

  it('reference-led and custom-aesthetic novel states also avoid canonical selectedPackId', () => {
    const base = createDirectionStudio({ ...fixtureInput('calm-booking'), preferredPackId: undefined });
    expect(base.selectedPackId).toBe('novel-composition');
    expect(base.startingPackId).toBe(base.directions[0].packId);
    const patch = directionCompilePatch(base);
    expect(patch.stylePackId).toBeUndefined();
    expect(patch.customComposition.composedBase).toBeDefined();
  });
});

describe('R2 Lane B / P1-5: beginner density and detail behind Pro', () => {
  it('beginner surface keeps one primary action, Change per category and Make my own; mix, lock and counts sit behind Pro', () => {
    // Live-verdict redesign: mix/lock moved from the beginner strip into Pro details.
    const panel = readFileSync(join(import.meta.dirname, '..', 'src/v2/DirectionStudioPanel.tsx'), 'utf8');
    const beginnerStart = panel.indexOf('data-testid="beginner-surface"');
    const proStart = panel.indexOf('<details className="s5-pro" data-testid="direction-pro-details">');
    expect(beginnerStart).toBeGreaterThan(-1);
    expect(proStart).toBeGreaterThan(beginnerStart);
    const beginner = panel.slice(beginnerStart, proStart);
    expect(beginner).toContain('data-testid="accept-all"');
    expect(beginner).toContain('data-testid="change-one-category"');
    expect(beginner).toContain('data-testid="custom-entry"');
    expect(beginner).not.toContain('data-testid="mix-by-category"');
    expect(beginner).not.toContain('data-testid="lock-axis"');
    const views = panel.slice(panel.indexOf("panelMode === 'compare' ? ("));
    for (const hook of ['use-this-direction', 'reject-direction', 'more-like-this', 'less-like-this']) expect(views, hook).toContain(`data-testid="${hook}"`);
    const pro = panel.slice(proStart, panel.indexOf("panelMode === 'compare' ? ("));
    for (const advanced of ['creation-paths', 'weighted-influences', 'hybrid-composer', 'direction-search', 'ban-trait', 'custom-aesthetic-panel', 'mix-by-category', 'lock-axis', 'direction-feedback']) {
      expect(pro, `${advanced} behind Pro`).toContain(advanced);
    }
    const cardPro = views.slice(views.indexOf('data-testid="direction-card-pro"'));
    expect(cardPro).toContain('direction-score');
    expect(pro).not.toContain('data-testid="accept-all"');
    expect(beginner).not.toContain('data-testid="direction-score"');
    expect(beginner).not.toContain('weighted-influences');
  });
});

describe('R2 Lane B / P1-4: preview text contrast and tier trade-off copy', () => {
  it('all three tiers on all seven fixtures pass contrast assertions for body, labels and CTA', () => {
    for (const fixture of DIRECTION_FIXTURES) {
      const studio = createDirectionStudio(fixtureInput(fixture.id));
      for (const direction of studio.directions) {
        expect(direction.preview.contrast.inkOnGround, `${fixture.id} ${direction.tier} ink/ground`).toBeGreaterThanOrEqual(4.5);
        expect(direction.preview.contrast.inkOnSurface, `${fixture.id} ${direction.tier} ink/surface`).toBeGreaterThanOrEqual(4.5);
        expect(direction.preview.contrast.softOnSurface, `${fixture.id} ${direction.tier} soft/surface`).toBeGreaterThanOrEqual(4.5);
        expect(direction.preview.contrast.ctaTextOnAccent, `${fixture.id} ${direction.tier} cta/accent`).toBeGreaterThanOrEqual(4.5);
        expect(previewContrastFailures(direction)).toEqual([]);
      }
    }
  });

  it('each trade-off describes its own tier and Bold never calls itself safest or quickest', () => {
    for (const fixture of DIRECTION_FIXTURES) {
      const studio = createDirectionStudio(fixtureInput(fixture.id));
      const byTier = Object.fromEntries(studio.directions.map((direction) => [direction.tier, direction]));
      expect(byTier.Safe.tradeoff, `${fixture.id} Safe`).toMatch(/^Safe tier/);
      expect(byTier.Bold.tradeoff, `${fixture.id} Bold`).toMatch(/^Bold tier/);
      expect(byTier.Wild.tradeoff, `${fixture.id} Wild`).toMatch(/^Wild tier/);
      expect(byTier.Bold.tradeoff, `${fixture.id} Bold copy`).not.toMatch(/safest|quickest|least surprising/i);
      expect(byTier.Wild.tradeoff, `${fixture.id} Wild copy`).not.toMatch(/safest|quickest/i);
    }
  });
});

export { DIRECTION_FIXTURES };
