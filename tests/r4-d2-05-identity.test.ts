import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import { createDirectionStudio, directionCompilePatch, fixtureInput } from '../src/designLibrary/slice5Directions.ts';

function canonicalLeak(patch: { stylePackId?: string }, design: { packId: string }): string | null {
  return patch.stylePackId ?? (design.packId !== 'novel-composition' ? design.packId : null);
}

describe('R4 Lane D ruling: D2-05 seed identity independent of starting suggestion', () => {
  it('changing the starting suggestion does not change the novel composition identity', () => {
    const baseInput = { ...fixtureInput('calm-booking'), preferredPackId: undefined };
    const first = createDirectionStudio({ ...baseInput, preferredPackId: undefined });
    const second = createDirectionStudio({ ...baseInput, preferredPackId: 'editorial-paper' });
    expect(first.selectedPackId).toBe('novel-composition');
    expect(second.selectedPackId).toBe('novel-composition');
    expect(first.startingPackId).not.toBe(second.startingPackId);
    expect(first.startingPackId).toBe('minimal-utility');
    expect(second.startingPackId).toBe('editorial-paper');

    const patchA = directionCompilePatch(first);
    const patchB = directionCompilePatch(second);
    expect('stylePackId' in patchA).toBe(false);
    expect('stylePackId' in patchB).toBe(false);
    expect(patchA.customComposition.composedBase?.startingSuggestion).not.toBe(patchB.customComposition.composedBase?.startingSuggestion);

    const graphA = compileFlow({ ...baseInput, ...patchA }).graph;
    const graphB = compileFlow({ ...baseInput, ...patchB }).graph;
    expect(graphA.design.packId).toBe('novel-composition');
    expect(graphB.design.packId).toBe('novel-composition');
    expect(graphA.design.aestheticId).toBe('novel-composition');
    expect(graphB.design.aestheticId).toBe('novel-composition');
    expect(canonicalLeak(patchA, graphA.design)).toBeNull();
    expect(canonicalLeak(patchB, graphB.design)).toBeNull();
    expect(graphA.outputs.inferenceJson).toContain('novel-composition');
    expect(graphB.outputs.inferenceJson).toContain('novel-composition');
    expect(graphA.outputs.promptMd).not.toContain('Style pack: minimal-utility');
    expect(graphB.outputs.promptMd).not.toContain('Style pack: editorial-paper');
  });

  it('does not claim the seed axes are canonical values: non-palette fallback sources stay labelled as starting-suggestion assumptions', () => {
    const baseInput = { ...fixtureInput('calm-booking'), preferredPackId: undefined };
    const studio = createDirectionStudio({ ...baseInput, preferredPackId: undefined });
    const patch = directionCompilePatch(studio);
    const cb = patch.customComposition.composedBase!;
    expect(cb.axisSources?.typography).toMatch(/starting suggestion|weighted influence|custom axis/);
    expect(cb.axisSources?.layout).toMatch(/starting suggestion|weighted influence|custom axis/);
    expect(cb.axisSources?.material).toMatch(/starting suggestion|weighted influence|custom axis/);
    expect(cb.axisSources?.motion).toMatch(/starting suggestion|weighted influence|custom axis/);
    expect(cb.axisSources?.effects).toMatch(/starting suggestion|weighted influence|custom axis/);
    expect(patch.customComposition.novelComposition).toBe(true);
  });
});
