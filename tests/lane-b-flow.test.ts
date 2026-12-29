// Lane B swarm audit: end-to-end Slice 5 flow deterministic transitions, user simulations,
// property tests for locks and rejected traits, section 16 novel base composition, and
// keyboard/reduced-motion and closing-question order contracts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import { ANSWER_IDS, QUESTION_LABELS } from '../src/compiler/signals.ts';
import { QUESTION_IDS } from '../src/v2/designEngine.ts';
import { buildReferenceRecords } from '../src/designLibrary/slice3References.ts';
import {
  DIRECTION_CATEGORIES,
  DIRECTION_FIXTURES,
  acceptAll,
  axisOptions,
  banTrait,
  changeOneCategory,
  composeHybrid,
  createDirectionStudio,
  directionCompilePatch,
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
  saveCustomAesthetic,
  searchAxis,
  setCustomAxis,
  stateHash,
  toggleLock,
  undoDirection,
  useDirection,
  visualPreviewModel,
  type DirectionCategory,
} from '../src/designLibrary/slice5Directions.ts';

const root = join(import.meta.dirname, '..');
const source = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('Lane B user simulations on the real model', () => {
  it('beginner Accept-all never browses 679 options and auto-fills all 14 categories in one step', () => {
    const studio = createDirectionStudio(fixtureInput('calm-booking'));
    expect(studio.accepted).toBe(false);
    expect(studio.stepsTaken).toBe(0);
    expect(studio.directions).toHaveLength(3);
    expect(DIRECTION_CATEGORIES).toHaveLength(14);
    const accepted = acceptAll(studio);
    expect(accepted.accepted).toBe(true);
    expect(accepted.stepsTaken).toBe(1);
    expect(accepted.autoFilled).toHaveLength(14);
    expect(accepted.autoFilled.map((item) => item.label)).toEqual([...DIRECTION_CATEGORIES]);
    expect(accepted.directions).toHaveLength(3);
    for (const item of accepted.autoFilled) expect(item.value.length).toBeGreaterThan(2);
    const panel = source('src/v2/DirectionStudioPanel.tsx');
    expect(panel).toContain('data-testid="accept-all"');
    expect(panel).not.toMatch(/679 options|browse all 679|choose your aesthetic/i);
  });

  it('pixel direction uses the game quest/map archetype, pixel pack and never leaks Galaxy Night or PlayStation', () => {
    const studio = createDirectionStudio(fixtureInput('pixel-learning-game'));
    expect(studio.archetype).toBe('game-quest-map');
    expect(studio.directions).toHaveLength(3);
    expect(studio.directions.some((direction) => direction.packId === 'pixel-16bit')).toBe(true);
    const contents = studio.directions.map((direction) => JSON.stringify(direction.content));
    expect(new Set(contents).size).toBe(1);
    expect(JSON.parse(contents[0]).screenTitle).toBe('Quest map');
    const haystack = JSON.stringify(studio.directions).toLowerCase();
    expect(haystack).not.toContain('galaxy night');
    expect(haystack).not.toContain('playstation');
    expect(haystack).not.toContain('space grotesk');
    for (const direction of studio.directions) {
      const preview = visualPreviewModel(direction);
      expect(preview.archetype).toBe('game-quest-map');
      expect(preview.previewKind ?? preview.geometry).toBeTruthy();
    }
  });

  it('Galaxy red-black-beige music identity stays on the music player archetype with red, black and beige tokens', () => {
    const studio = createDirectionStudio(fixtureInput('red-black-beige-music-app'));
    expect(studio.archetype).toBe('music-library-player');
    expect(studio.directions.some((direction) => direction.packId === 'red-black-beige')).toBe(true);
    const chosen = studio.directions.find((direction) => direction.packId === 'red-black-beige')!;
    const content = JSON.parse(JSON.stringify(chosen.content));
    expect(content.screenTitle).toBe('Listening room');
    expect(JSON.stringify(chosen.content)).toContain('Track 1');
    const haystack = JSON.stringify(studio.directions).toLowerCase();
    for (const ban of ['purple', 'neon', 'galaxy']) expect(haystack).not.toContain(ban);
    const hexes = chosen.tokens.map((token) => token.hex.toLowerCase());
    expect(hexes.some((hex) => /^#[0-9a-f]{6}$/.test(hex))).toBe(true);
  });

  it('reference-led palette extraction uses only colour-only role traits and names the role', () => {
    const records = buildReferenceRecords();
    const colourRef = records.find((record) => record.roles.includes('colour-only'))!;
    const layoutRef = records.find((record) => record.id !== colourRef.id && record.roles.includes('layout-only'))!;
    const input = { ...fixtureInput('calm-booking'), referenceSelections: [{ id: colourRef.id, role: 'colour-only' }, { id: layoutRef.id, role: 'layout-only' }] };
    const studio = createDirectionStudio(input);
    expect(studio.grounding.origin).toBe('reference-led');
    expect(studio.grounding.referenceTraitAssignments).toEqual([
      { referenceId: colourRef.id, role: 'colour-only', fields: ['colour'] },
      { referenceId: layoutRef.id, role: 'layout-only', fields: ['layout'] },
    ]);
    const patch = directionCompilePatch(studio);
    const { graph } = compileFlow({ ...input, ...patch });
    const design = graph.design as unknown as { referenceComposition?: { fields: Record<string, string[]> }; customComposition?: { composedBase?: { paletteSource?: string } } };
    expect(design.referenceComposition!.fields.colour.join(' ')).toContain(colourRef.name);
    expect(design.referenceComposition!.fields.colour.join(' ')).not.toContain(layoutRef.name);
    expect(design.referenceComposition!.fields.layout.join(' ')).toContain(layoutRef.name);
    expect(design.referenceComposition!.fields.layout.join(' ')).not.toContain(colourRef.name);
    // Composed base records the colour-only reference as the palette source.
    expect(design.customComposition?.composedBase?.paletteSource).toContain(colourRef.id);
  });

  it('reference roles base, accent and reject compose with reject excluded from palette and traits', () => {
    const records = buildReferenceRecords();
    const base = records.find((record) => record.roles.includes('base'))!;
    const accent = records.find((record) => record.id !== base.id && record.roles.includes('accent'))!;
    const reject = records.find((record) => record.id !== base.id && record.id !== accent.id)!;
    const input = { ...fixtureInput('calm-booking'), preferredPackId: undefined, referenceSelections: [{ id: base.id, role: 'base' }, { id: accent.id, role: 'accent' }, { id: reject.id, role: 'reject' }] };
    const studio = createDirectionStudio(input);
    expect(studio.grounding.origin).toBe('reference-led');
    const patch = directionCompilePatch(studio);
    const { graph } = compileFlow({ ...input, ...patch });
    const design = graph.design as unknown as { referenceComposition?: { fields: Record<string, string[]>; reject: string[] }; customComposition?: { composedBase?: { paletteSource?: string } } };
    expect(design.referenceComposition?.reject).toContain(reject.id);
    expect(JSON.stringify(design.referenceComposition?.fields)).not.toContain(reject.name);
    expect(design.customComposition?.composedBase?.paletteSource).toContain(base.id);
    expect(design.customComposition?.composedBase?.paletteSource).toContain(accent.id);
    expect(design.customComposition?.composedBase?.paletteSource).not.toContain(reject.id);
    expect(graph.design.packId).toBe('novel-composition');
  });

  it('contradiction resolution: an explicit ban beats a contradictory look want and never leaks into directions', () => {
    const input = {
      idea: 'a calm booking app for a barber shop with open times',
      answers: {
        idea: 'a calm booking app for a barber shop with open times',
        build: 'a calm booking app for a barber shop with open times',
        who: 'People booking beard trims',
        features: 'Pick a service, see open times and book a slot.',
        look: 'make it neon purple with Galaxy Night cards',
        success: 'A booking takes under a minute.',
        antiVision: 'No neon, no purple, no Galaxy Night.',
        skill: 'Beginner',
        time: 'one day',
        name: 'Chair & Comb',
        anythingElseSpecific: 'Nothing else.',
      },
    };
    const studio = createDirectionStudio(input);
    const accepted = acceptAll(studio);
    const acceptedDirection = accepted.directions.find((direction) => direction.packId === accepted.selectedPackId)!;
    expect(acceptedDirection).toBeTruthy();
    const haystack = JSON.stringify(studio.directions.map((direction) => ({ name: direction.name, summary: direction.summary, reason: direction.reason, tokens: direction.tokens, content: direction.content }))).toLowerCase();
    expect(haystack).not.toContain('neon');
    expect(haystack).not.toContain('purple');
    expect(haystack).not.toContain('galaxy night');
  });

  it('closing question order is name second-to-last and anything-else-specific last', () => {
    expect(ANSWER_IDS.slice(-2)).toEqual(['name', 'anythingElseSpecific']);
    expect(QUESTION_LABELS.name).toMatch(/name/i);
    expect(QUESTION_LABELS.anythingElseSpecific).toMatch(/anything else/i);
    expect(QUESTION_IDS.slice(-2)).toEqual(['name', 'specifics']);
    // R4 A03: browser flow uses the exact nine V14 questions; name moved to readback.
    const app = source('src/v2/Slice2App.tsx');
    expect(app).toContain('V14_QUESTION_IDS');
    expect(app).toContain('V14_QUESTIONS[qIndex]');
  });
});

describe('Lane B deterministic state transitions', () => {
  it('every named control transition is deterministic and state-hash stable on replay', () => {
    const run = () => {
      let s = createDirectionStudio(fixtureInput('calm-booking'));
      const other = s.directions[1].packId;
      s = toggleLock(s, 'palette');
      s = mixCategory(s, 'effects', other);
      const source = s.directions[2].packId;
      s = changeOneCategory(s, 'typography', axisOptions(s, 'typography')[0].optionId);
      s = moreLikeThis(s, source);
      s = lessLikeThis(s, source);
      s = feedbackDirection(s, source, 'wrong-era');
      s = feedbackDirection(s, source, 'wrong-colors');
      s = feedbackDirection(s, source, 'wrong-type');
      s = feedbackDirection(s, source, 'wrong-layout');
      s = feedbackDirection(s, source, 'wrong-motion');
      s = regenerateAxis(s, 'effects');
      s = regenerateUnlocked(s);
      s = rejectDirection(s, s.directions.find((d) => !d.recommended)!?.packId ?? '');
      s = banTrait(s, 'brutalist');
      s = undoDirection(s);
      s = resetToRecommended(s);
      return s;
    };
    const a = run();
    const b = run();
    expect(stateHash(a)).toBe(stateHash(b));
    expect(a.locks).toEqual([]);
    expect(a.selectedPackId).toBe('novel-composition');
    expect(a.startingPackId).toBe(a.directions.find((d) => d.recommended)!.packId);
    expect(a.directions.find((d) => d.recommended)).toBeTruthy();
  });

  it('undo restores the exact prior state for each control and compare keeps identical content', () => {
    const start = createDirectionStudio(fixtureInput('finance-terminal'));
    const steps = [
      (s: typeof start) => toggleLock(s, 'typography'),
      (s: typeof start) => mixCategory(s, 'palette', s.directions[1].packId),
      (s: typeof start) => moreLikeThis(s, s.directions[2].packId),
      (s: typeof start) => banTrait(s, 'brutalist'),
      (s: typeof start) => useDirection(s, s.directions[1].packId),
    ];
    for (const step of steps) {
      const next = step(start);
      const back = undoDirection(next);
      expect(stateHash(back)).toBe(stateHash(start));
    }
    const contents = start.directions.map((direction) => JSON.stringify(direction.content));
    expect(new Set(contents).size).toBe(1);
    expect(start.archetype).toBe('finance-dashboard');
  });
});

describe('Lane B property tests: lock preservation and rejected-trait suppression', () => {
  it('locked axes stay exact across 60 seeded mixed transitions (regenerate, mix, change, more/less, feedback)', () => {
    let seed = 123456789;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    const categories = DIRECTION_CATEGORIES;
    let state = createDirectionStudio(fixtureInput('analog-synth-tool'));
    state = toggleLock(state, 'palette');
    state = toggleLock(state, 'typography');
    const lockedPalette = JSON.stringify(resolveAxis(state, 'palette'));
    const lockedTypography = JSON.stringify(resolveAxis(state, 'typography'));
    for (let i = 0; i < 60; i++) {
      const category = categories[Math.floor(rnd() * categories.length)];
      const target = state.directions[Math.floor(rnd() * state.directions.length)];
      const action = Math.floor(rnd() * 7);
      if (action === 0) state = regenerateUnlocked(state);
      else if (action === 1) state = regenerateAxis(state, category);
      else if (action === 2) state = mixCategory(state, category, target.packId);
      else if (action === 3) state = changeOneCategory(state, category, category === 'palette' ? 'pack:palette:none' : axisOptions(state, category)[0]?.optionId ?? 'pack:x:none');
      else if (action === 4) state = moreLikeThis(state, target.packId);
      else if (action === 5) state = lessLikeThis(state, target.packId);
      else state = feedbackDirection(state, target.packId, 'wrong-era');
      expect(state.locks, `step ${i}`).toContain('palette');
      expect(state.locks, `step ${i}`).toContain('typography');
      expect(JSON.stringify(resolveAxis(state, 'palette')), `palette after ${i}`).toBe(lockedPalette);
      expect(JSON.stringify(resolveAxis(state, 'typography')), `typography after ${i}`).toBe(lockedTypography);
    }
  });

  it('rejected directions and banned traits stay suppressed across repeated search, change and regenerate transitions', () => {
    let state = createDirectionStudio(fixtureInput('pixel-learning-game'));
    const rejectedPack = state.directions.find((direction) => direction.packId !== 'pixel-16bit')!.packId;
    state = rejectDirection(state, rejectedPack);
    state = banTrait(state, 'brutalist');
    expect(state.rejectedPacks).toContain(rejectedPack);
    expect(state.bannedTraits.map((t) => t.toLowerCase())).toContain('brutalist');
    for (let i = 0; i < 25; i++) {
      state = regenerateUnlocked(state);
      expect(state.directions.some((direction) => direction.packId === rejectedPack), `rejected pack reintroduced at ${i}`).toBe(false);
      const search = searchAxis(state, 'layout', 'brutalist');
      expect(search.every((option) => !`${option.name} ${option.plainEffect} ${option.tokens.join(' ')}`.toLowerCase().includes('brutalist')), `banned trait in search at ${i}`).toBe(true);
      const choices = axisOptions(state, 'layout');
      expect(choices.every((option) => !`${option.name} ${option.plainEffect}`.toLowerCase().includes('brutalist')), `banned trait in choices at ${i}`).toBe(true);
    }
  });
});

describe('Lane B section 16 novel base composition (D2-05 gap)', () => {
  it('a novel description brief compiles a composed base with no canonical stylePackId and no canonical aesthetic identity', () => {
    const input = {
      ...fixtureInput('calm-booking'),
      preferredPackId: undefined,
      idea: 'a calm booking app for a barber shop with open times',
      answers: { ...fixtureInput('calm-booking').answers, look: 'sun-warmed terracotta and ink paper studio, nothing like a shipped preset' },
    };
    const studio = createDirectionStudio(input);
    expect(studio.grounding.origin).toBe('description-led');
    const patch = directionCompilePatch(studio);
    expect(patch.customComposition.novelComposition).toBe(true);
    expect(patch.stylePackId).toBeUndefined();
    expect(patch.customComposition.composedBase, 'composed base must exist for novel origin').toBeTruthy();
    const { graph } = compileFlow({ ...input, ...patch });
    expect(graph.design.packId).toBe('novel-composition');
    expect(graph.design.aestheticId).toBe('novel-composition');
    expect(graph.design.aestheticName).toBe('Custom composition (description-led)');
    expect(graph.design.fallbackLabel).toMatch(/closest starting suggestion only/i);
    expect(graph.design.fallbackLabel).not.toMatch(/^pixel|^minimal utility|^editorial paper/i);
    expect(graph.design.picks.cardId).toBe('novel-composition');
    const prompt = graph.outputs.promptMd;
    expect(prompt).not.toMatch(/^Style pack: (minimal-utility|editorial-paper|pixel-16bit|dark-calm|bright-playful|brutalist|handmade|cinematic|retro-computer|swiss-editorial|analog-hardware|red-black-beige|avalanche-ink)\b/m);
    expect(prompt).toContain('Custom composition');
    expect(prompt).toMatch(/closest canonical starting suggestion only/i);
  });

  it('a weighted hybrid compiles its composed base from weighted influences and keeps locks, bans and custom values', () => {
    const base = createDirectionStudio({ ...fixtureInput('calm-booking'), preferredPackId: undefined });
    let hybrid = composeHybrid(base, [
      { name: 'minimal-utility', weight: 60 },
      { name: 'editorial-paper', weight: 25 },
      { name: 'pixel-16bit', weight: 15 },
    ]);
    hybrid = toggleLock(hybrid, 'typography');
    hybrid = setCustomAxis(hybrid, 'material', 'Sun-warmed raw clay plaster', ['#C97B4A']);
    const patch = directionCompilePatch(hybrid);
    expect(patch.customComposition.composedBase).toBeTruthy();
    const { graph } = compileFlow({ ...fixtureInput('calm-booking'), preferredPackId: undefined, ...patch });
    expect(graph.design.packId).toBe('novel-composition');
    expect(graph.design.aestheticName).toBe('Custom composition (hybrid)');
    expect(JSON.stringify(graph.design.customComposition?.composedBase)).toContain('minimal-utility');
    expect(JSON.stringify(graph.outputs)).toContain('Sun-warmed raw clay plaster');
    expect(graph.design.customComposition?.influences.map((i) => Math.round(i.weight * 100))).toEqual([60, 25, 15]);
  });

  it('explicit preset start keeps the canonical pack (no novel base override)', () => {
    const input = { ...fixtureInput('calm-booking'), stylePackId: 'minimal-utility' };
    const studio = createDirectionStudio(input);
    expect(studio.grounding.origin).toBe('preset');
    const patch = directionCompilePatch(studio);
    expect(patch.customComposition.novelComposition).toBe(false);
    const { graph } = compileFlow({ ...input, ...patch });
    expect(graph.design.packId).toBe('minimal-utility');
  });
});

describe('Lane B keyboard and reduced-motion contracts', () => {
  it('direction controls use native focusable elements and reduced-motion CSS disables preview animation', () => {
    const panel = source('src/v2/DirectionStudioPanel.tsx');
    const css = source('src/v2/slice5.css');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('animation: none');
    expect(panel).toContain('role="toolbar"');
    expect(panel).toContain('aria-label="Direction controls"');
    expect(panel).toContain('onKeyDown={onToolbarKeyDown}');
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) expect(panel).toContain(`'${key}'`);
    // Controls are native buttons/selects/inputs, not clickable divs.
    const clickDivs = panel.match(/<div[^>]*onClick=/g) ?? [];
    expect(clickDivs).toHaveLength(0);
    for (const testid of ['accept-all', 'use-this-direction', 'mix-by-category', 'change-one-category', 'lock-axis', 'reject-direction', 'ban-trait', 'more-like-this', 'less-like-this', 'regenerate-axis', 'regenerate-unlocked', 'compare-toggle', 'undo-direction', 'reset-recommended']) {
      expect(panel, `control ${testid}`).toContain(`data-testid="${testid}"`);
    }
  });
});
