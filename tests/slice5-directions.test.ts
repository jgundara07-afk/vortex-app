// Slice 5 / D2-03, D2-04, D2-05 contracts: Safe/Bold/Wild visual directions,
// direction controls, section 16 custom composition and carried copy fixes.
// Written before implementation. Built from Vortex rules. No model lane ran.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import {
  DIRECTION_FIXTURES,
  DIRECTION_CATEGORIES,
  acceptAll,
  banTrait,
  buildDirectionStudio,
  changeOneCategory,
  compareView,
  createDirectionStudio,
  feedbackDirection,
  fixtureInput,
  lessLikeThis,
  mixCategory,
  moreLikeThis,
  regenerateAxis,
  regenerateUnlocked,
  rejectDirection,
  resetToRecommended,
  resolveAxis,
  searchAxis,
  stateHash,
  toggleLock,
  undoDirection,
  useDirection,
  visualPreviewModel,
  type DirectionCategory,
  type DirectionStudioState,
} from '../src/designLibrary/slice5Directions.ts';
import { buildDirections } from '../src/compiler/directions.ts';

const root = join(import.meta.dirname, '..');
const barberAnswers = {
  idea: 'a calm booking app for a barber shop with open times',
  build: 'a calm booking app for a barber shop with open times',
  who: 'People booking beard trims at one barber shop',
  features: 'Pick a service, see open times and book a slot.',
  look: 'calm, warm paper, no neon',
  success: 'A booking takes under a minute.',
  antiVision: 'No neon, no clutter.',
  skill: 'Beginner',
  time: 'one day',
  name: 'Chair & Comb',
  anythingElseSpecific: 'Nothing else.',
};
const barberInput = () => ({ idea: barberAnswers.idea, answers: barberAnswers });

describe('Slice 5 / D2-03: Safe, Bold and Wild visual directions on named archetypes', () => {
  it('builds Safe, Bold and Wild for all 7 acceptance fixtures with same content and distinct design', () => {
    expect(DIRECTION_FIXTURES).toHaveLength(7);
    for (const fixture of DIRECTION_FIXTURES) {
      const studio = createDirectionStudio(fixtureInput(fixture.id));
      expect(studio.directions, fixture.id).toHaveLength(3);
      expect(studio.directions.map((d) => d.tier)).toEqual(['Safe', 'Bold', 'Wild']);
      expect(new Set(studio.directions.map((d) => d.packId)).size, fixture.id).toBe(3);
      expect(studio.archetype, fixture.id).toBe(fixture.archetype);
      const contents = studio.directions.map((d) => JSON.stringify(d.content));
      expect(new Set(contents).size, `${fixture.id} shared content`).toBe(1);
      const previews = studio.directions.map((d) => visualPreviewModel(d));
      expect(new Set(previews.map((p) => JSON.stringify(p.tokens))).size, `${fixture.id} token sets`).toBe(3);
      expect(new Set(previews.map((p) => `${p.geometry}|${p.fontFamily}|${p.borderWidth}`)).size, `${fixture.id} visual style`).toBeGreaterThanOrEqual(2);
      if (fixture.mustIncludePackId) expect(studio.directions.some((d) => d.packId === fixture.mustIncludePackId), `${fixture.id} includes ${fixture.mustIncludePackId}`).toBe(true);
      expect(studio.directions[0].recommended, fixture.id).toBe(true);
      for (const direction of studio.directions) {
        const haystack = `${direction.name} ${direction.summary} ${direction.reason} ${direction.tradeoff} ${JSON.stringify(direction.tokens)} ${JSON.stringify(direction.content)}`.toLowerCase();
        for (const ban of fixture.bans) expect(haystack, `${fixture.id}: ${direction.packId} leaks ${ban}`).not.toContain(ban.toLowerCase());
      }
    }
  });

  it('uses six named product archetypes, not one booking mock for everything', () => {
    const archetypes = DIRECTION_FIXTURES.map((fixture) => fixture.archetype);
    expect(new Set(archetypes)).toEqual(new Set(['game-quest-map', 'music-library-player', 'booking-flow', 'finance-dashboard', 'children-learning', 'analog-synth-tool']));
    for (const fixture of DIRECTION_FIXTURES) {
      const studio = createDirectionStudio(fixtureInput(fixture.id));
      for (const direction of studio.directions) expect(direction.content.productTitle.length).toBeGreaterThan(1);
    }
  });

  it('has visual preview markup and copy rules: no text-only cards, no choose-your-aesthetic wording, section 16 starting points labelled', () => {
    const panel = readFileSync(join(root, 'src/v2/DirectionStudioPanel.tsx'), 'utf8');
    for (const hook of [
      'data-testid="direction-studio"',
      'data-testid="direction-preview"',
      'data-archetype=',
      'data-tier=',
      'data-testid="accept-all"',
      'data-testid="use-this-direction"',
      'data-testid="mix-by-category"',
      'data-testid="change-one-category"',
      'data-testid="lock-axis"',
      'data-testid="reject-direction"',
      'data-testid="ban-trait"',
      'data-testid="more-like-this"',
      'data-testid="less-like-this"',
      'data-testid="regenerate-axis"',
      'data-testid="regenerate-unlocked"',
      'data-testid="direction-search"',
      'data-testid="compare-toggle"',
      'data-testid="undo-direction"',
      'data-testid="reset-recommended"',
      'data-testid="save-custom-aesthetic"',
      'data-testid="closest-starting-point"',
    ]) expect(panel, hook).toContain(hook);
    expect(panel.toLowerCase()).not.toContain('choose your aesthetic');
    expect(panel).toContain('Closest starting point');
    expect(panel).not.toContain('Why recommended:');
  });
});

describe('Slice 5 / D2-04: direction controls state machine', () => {
  const initial = () => createDirectionStudio(barberInput());
  const category: DirectionCategory = 'palette';

  it('supports Accept all, Use this direction and Change one category without restarting the flow', () => {
    const studio = initial();
    const used = useDirection(studio, studio.directions[2].packId);
    expect(used.selectedPackId).toBe(studio.directions[2].packId);
    const accepted = acceptAll(studio);
    expect(accepted.accepted).toBe(true);
    expect(accepted.selectedPackId).toBe(studio.directions.find((d) => d.recommended)!.packId);
    const choice = changeOneCategory(studio, 'typography', 'typography:editorial-georgia');
    expect(choice.overrides.typography?.optionId).toBe('typography:editorial-georgia');
    expect(choice.selectedPackId).toBe(studio.selectedPackId);
    expect(resolveAxis(choice, 'typography').optionId).toBe('typography:editorial-georgia');
  });

  it('Mix changes only the selected category and keeps every other category resolved value', () => {
    const studio = initial();
    const before = Object.fromEntries(DIRECTION_CATEGORIES.map((cat) => [cat, resolveAxis(studio, cat).optionId]));
    const source = studio.directions[2];
    const mixed = mixCategory(studio, 'effects', source.packId);
    expect(mixed.overrides.effects?.sourcePackId).toBe(source.packId);
    for (const cat of DIRECTION_CATEGORIES) {
      if (cat === 'effects') continue;
      expect(resolveAxis(mixed, cat).optionId, cat).toBe(before[cat]);
    }
    expect(mixed.selectedPackId).toBe(studio.selectedPackId);
  });

  it('Lock survives Regenerate one axis and Regenerate unlocked, and locked category rejects change', () => {
    let studio = initial();
    studio = toggleLock(studio, 'typography');
    const lockedValue = resolveAxis(studio, 'typography').optionId;
    const one = regenerateAxis(studio, 'typography');
    expect(resolveAxis(one, 'typography').optionId).toBe(lockedValue);
    expect(one.lastNote).toMatch(/locked/i);
    const unlocked = regenerateUnlocked(studio);
    expect(resolveAxis(unlocked, 'typography').optionId).toBe(lockedValue);
    expect(unlocked.locks).toContain('typography');
    const blocked = changeOneCategory(studio, 'typography', 'typography:editorial-georgia');
    expect(resolveAxis(blocked, 'typography').optionId).toBe(lockedValue);
    expect(blocked.lastNote).toMatch(/locked/i);
  });

  it('Reject removes a direction/trait from later recommendations and Ban trait filters search', () => {
    const studio = initial();
    const rejectedPack = studio.directions[1].packId;
    const rejected = rejectDirection(studio, rejectedPack);
    expect(rejected.rejectedPacks).toContain(rejectedPack);
    expect(rejected.selectedPackId).not.toBe(rejectedPack);
    expect(regenerateUnlocked(rejected).directions.some((d) => d.packId === rejectedPack)).toBe(false);
    const banned = banTrait(studio, 'brutalist');
    expect(banned.bannedTraits).toContain('brutalist');
    expect(searchAxis(banned, 'aesthetic', 'brutalist').some((option) => option.optionId === 'aesthetics:brutalist')).toBe(false);
  });

  it('More and Less rerank without resetting locked choices; feedback records trait penalties', () => {
    let studio = initial();
    studio = toggleLock(studio, 'layout');
    const lockedLayout = resolveAxis(studio, 'layout').optionId;
    const target = studio.directions[2].packId;
    const more = moreLikeThis(studio, target);
    expect(more.weights[target]).toBe(1);
    expect(resolveAxis(more, 'layout').optionId).toBe(lockedLayout);
    expect(more.directions[2].score).toBeGreaterThan(studio.directions[2].score);
    const less = lessLikeThis(more, target);
    expect(less.weights[target]).toBe(0);
    expect(resolveAxis(less, 'layout').optionId).toBe(lockedLayout);
    const fed = feedbackDirection(less, target, 'wrong-era');
    expect(fed.feedback.some((item) => item.packId === target && item.kind === 'wrong-era')).toBe(true);
    expect(resolveAxis(fed, 'layout').optionId).toBe(lockedLayout);
  });

  it('Undo restores the exact prior state and Reset to recommended returns clean recommended state', () => {
    const studio = initial();
    const afterChoice = changeOneCategory(studio, 'typography', 'typography:editorial-georgia');
    expect(stateHash(afterChoice)).not.toBe(stateHash(studio));
    const undone = undoDirection(afterChoice);
    expect(stateHash(undone)).toBe(stateHash(studio));
    const changed = moreLikeThis(toggleLock(studio, 'palette'), studio.directions[2].packId);
    const reset = resetToRecommended(changed);
    expect(reset.weights).toEqual({});
    expect(reset.locks).toEqual([]);
    expect(reset.selectedPackId).toBe('novel-composition');
    expect(reset.startingPackId).toBe(studio.directions.find((d) => d.recommended)!.packId);
    expect(reset.overrides).toEqual({});
  });

  it('Search respects bans, rejected traits and locks; Compare uses identical content and three directions', () => {
    let studio = initial();
    studio = banTrait(toggleLock(studio, 'typography'), 'brutalist');
    const found = searchAxis(studio, 'typography', '');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((option) => option.locked === studio.locks.includes('typography') || !option.locked)).toBe(true);
    expect(searchAxis(studio, 'aesthetic', 'pixel').every((option) => option.optionId !== 'aesthetics:brutalist')).toBe(true);
    const compared = compareView(studio);
    expect(compared).toHaveLength(3);
    expect(new Set(compared.map((d) => JSON.stringify(d.content))).size).toBe(1);
    expect(studio.accepted).toBe(false);
  });

  it('Beginner Accept-all auto-fills every category and stays inside the action budget', () => {
    const studio = initial();
    const accepted = acceptAll(studio);
    expect(accepted.accepted).toBe(true);
    expect(accepted.autoFilled.length).toBeGreaterThanOrEqual(14);
    expect(accepted.autoFilled.every((item) => item.value && item.label)).toBe(true);
    expect(accepted.stepsTaken).toBeLessThanOrEqual(3);
  });
});

describe('Slice 5 carried copy fixes', () => {
  it('weight line no longer says weights are not passed to Gate 2 and shared signals are not repeated identically', () => {
    const graph = compileFlow(barberInput()).graph;
    const directions = buildDirections(graph).directions;
    for (const direction of directions) {
      expect(direction.ranking.summary).not.toMatch(/not passed to Gate 2/);
      expect(direction.ranking.weightSummary ?? '').not.toMatch(/not passed/i);
    }
  });

  it('direction previews are visual product screens, not text-only cards', () => {
    const studio = createDirectionStudio(barberInput());
    const preview = studio.directions[0].preview;
    expect(preview.kind).toBe('archetype-render');
    expect(preview.blocks.length).toBeGreaterThanOrEqual(5);
    expect(preview.tokens.length).toBeGreaterThanOrEqual(5);
    expect(preview.content.screenTitle.length).toBeGreaterThan(2);
  });
});
