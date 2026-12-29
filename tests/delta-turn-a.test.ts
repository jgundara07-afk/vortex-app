// Delta turn A contracts: verifier-independent preview trait assertions and inspectable ranking.
// Written before implementation. Built from Vortex rules. No model lane ran.
import { describe, expect, it } from 'vitest';
import {
  AESTHETIC_TRAIT_SPECS,
  SLICE2_ADVERSARIAL_BRIEFS,
  SLICE2_BRIEFS,
  SLICE2_EVAL_BRIEFS,
  SLICE2_HELD_OUT_BRIEFS,
  aestheticTraitAssertions,
  aestheticTraitSpec,
  buildSlice2Options,
  findOption,
  rankAesthetics,
  slice2RuleFailures,
} from '../src/designLibrary/index.ts';
import { buildInferenceJson, compileFlow } from '../src/compiler/index.ts';
import type { DesignOption } from '../src/designLibrary/schema.ts';
import { failedRenderedAestheticTraitAssertions, renderedAestheticTraitAssertions } from '../src/designLibrary/aestheticPreviewGate.ts';
import { aestheticPreviewTree } from '../src/designLibrary/aestheticPreviewTree.ts';

const optionById = (id: string): DesignOption => findOption(id)!;

describe('Delta turn A / D2-02: aesthetic preview trait fidelity', () => {
  it('owns a trait spec for all 50 aesthetics and passes named trait assertions on every preview', () => {
    const aesthetics = buildSlice2Options().filter((option) => option.category === 'aesthetics');
    expect(aesthetics).toHaveLength(50);
    expect(Object.keys(AESTHETIC_TRAIT_SPECS).sort()).toEqual(aesthetics.map((option) => option.id.split(':')[1]).sort());
    for (const option of aesthetics) {
      const spec = aestheticTraitSpec(option.id);
      expect(spec, option.id).toBeDefined();
      expect(spec!.requiredTraits.length, option.id).toBeGreaterThanOrEqual(3);
      expect(spec!.layout.length, option.id).toBeGreaterThan(2);
      const assertions = aestheticTraitAssertions(option);
      expect(assertions.length, option.id).toBeGreaterThanOrEqual(3);
      expect(assertions.filter((assertion) => !assertion.pass), option.id).toEqual([]);
      expect(slice2RuleFailures(option), option.id).toEqual([]);
    }
  });

  it('gives the defining traits named assertions: pixel grid, editorial columns, brutalist edges, hardware knobs', () => {
    const pixel = aestheticTraitAssertions(optionById('aesthetics:pixel-arcade'));
    for (const id of ['pixel-grid', 'integer-scale', 'limited-palette', 'sprite-shapes']) {
      expect(pixel.find((assertion) => assertion.id === id)?.pass, `pixel ${id}`).toBe(true);
    }
    const editorial = aestheticTraitAssertions(optionById('aesthetics:editorial-broadsheet'));
    for (const id of ['column-structure', 'type-hierarchy']) {
      expect(editorial.find((assertion) => assertion.id === id)?.pass, `editorial ${id}`).toBe(true);
    }
    const brutalist = aestheticTraitAssertions(optionById('aesthetics:brutalist-web'));
    for (const id of ['raw-blocks', 'hard-edges']) {
      expect(brutalist.find((assertion) => assertion.id === id)?.pass, `brutalist ${id}`).toBe(true);
    }
    const hardware = aestheticTraitAssertions(optionById('aesthetics:analog-synth'));
    for (const id of ['panel-language', 'knob-language', 'label-language']) {
      expect(hardware.find((assertion) => assertion.id === id)?.pass, `hardware ${id}`).toBe(true);
    }
  });

  it('gates rendered preview traits, so a preview tree that loses its defining traits fails', () => {
    const aesthetics = buildSlice2Options().filter((option) => option.category === 'aesthetics');
    for (const option of aesthetics) {
      const tree = aestheticPreviewTree(option);
      const rendered = renderedAestheticTraitAssertions(option, tree);
      expect(rendered.length, option.id).toBeGreaterThanOrEqual(4);
      expect(rendered.filter((assertion) => !assertion.pass), option.id).toEqual([]);
    }
    const pixel = optionById('aesthetics:pixel-arcade');
    const blank = { tag: 'div', className: 'dl-ae' };
    const failures = failedRenderedAestheticTraitAssertions(pixel, blank).join(' | ');
    expect(failures).toMatch(/rendered-layout/);
    expect(failures).toMatch(/rendered-content/);
    expect(failures).toMatch(/rendered-pixel/);
    const droppedGrid = aestheticPreviewTree(pixel);
    const inner = droppedGrid.children?.[0];
    if (inner && typeof inner !== 'string') inner.dataTrait = undefined;
    expect(failedRenderedAestheticTraitAssertions(pixel, droppedGrid).join(' | ')).toMatch(/rendered-pixel/);
  });

  it('removes an aesthetic from quality gate when any named trait assertion fails', () => {
    const cases: Array<{ id: string; mutate: (option: DesignOption) => DesignOption; expectFailure: RegExp }> = [
      {
        id: 'pixel-grid',
        mutate: (option) => ({ ...option, tokens: option.tokens.filter((token) => !/^preview-grid-step:/i.test(token)) }),
        expectFailure: /pixel-grid|integer-scale|sprite-shapes/i,
      },
      {
        id: 'editorial-columns',
        mutate: (option) => ({ ...option, tokens: option.tokens.filter((token) => !/^preview-columns:/i.test(token)) }),
        expectFailure: /column-structure/i,
      },
      {
        id: 'brutalist-edges',
        mutate: (option) => ({ ...option, tokens: option.tokens.map((token) => (/^geometry:/i.test(token) ? 'geometry: soft' : token)) }),
        expectFailure: /hard-edges|raw-blocks/i,
      },
      {
        id: 'analog-knobs',
        mutate: (option) => ({ ...option, tokens: option.tokens.filter((token) => !/^preview-knobs:/i.test(token)) }),
        expectFailure: /knob-language|panel-language/i,
      },
      {
        id: 'missing-trait-list',
        mutate: (option) => ({ ...option, tokens: option.tokens.filter((token) => !/^preview-traits:/i.test(token)) }),
        expectFailure: /preview-traits/i,
      },
      {
        id: 'wrong-layout',
        mutate: (option) => ({ ...option, tokens: option.tokens.map((token) => (/^preview-layout:/i.test(token) ? 'preview-layout: minimal' : token)) }),
        expectFailure: /preview-layout|layout/i,
      },
    ];
    for (const item of cases) {
      const base = optionById(item.id === 'editorial-columns' ? 'aesthetics:editorial-broadsheet' : item.id === 'brutalist-edges' ? 'aesthetics:brutalist-web' : item.id === 'analog-knobs' ? 'aesthetics:analog-synth' : 'aesthetics:pixel-arcade');
      const mutated = item.mutate(base);
      const failures = slice2RuleFailures(mutated).join(' | ');
      expect(failures, `${item.id}: ${failures}`).toMatch(item.expectFailure);
    }
  });
});

describe('Delta turn A / D2-08: ranking reasons, held-out and adversarial briefs', () => {
  it('declares 7 named, 11 held-out and 7 adversarial briefs with stable ids', () => {
    expect(SLICE2_BRIEFS).toHaveLength(7);
    expect(SLICE2_HELD_OUT_BRIEFS).toHaveLength(11);
    expect(SLICE2_ADVERSARIAL_BRIEFS).toHaveLength(7);
    expect(SLICE2_EVAL_BRIEFS).toHaveLength(25);
    const ids = new Set(SLICE2_EVAL_BRIEFS.map((brief) => brief.id));
    expect(ids.size).toBe(25);
    for (const brief of SLICE2_HELD_OUT_BRIEFS) {
      expect(brief.group, brief.id).toBe('held-out');
      expect(brief.expectedTop, brief.id).toMatch(/^aesthetics:/);
    }
    for (const brief of SLICE2_ADVERSARIAL_BRIEFS) {
      expect(brief.group, brief.id).toBe('adversarial');
      expect(brief.brief.length, brief.id).toBeGreaterThan(20);
    }
  });

  it('ranks every named and held-out brief with expected top, zero ban leakage and complete reasons', () => {
    for (const brief of [...SLICE2_BRIEFS, ...SLICE2_HELD_OUT_BRIEFS]) {
      const ranked = rankAesthetics(brief.brief, { bans: brief.bans, limit: 3 });
      expect(ranked.length, brief.id).toBeGreaterThanOrEqual(2);
      expect(ranked[0].option.id, `${brief.id}: ${ranked.map((r) => r.option.id).join(', ')}`).toBe(brief.expectedTop);
      expect(new Set(ranked.map((row) => row.option.id)).size, brief.id).toBe(ranked.length);
      for (const row of ranked) {
        expect(row.reason.signals.length, `${brief.id} signals`).toBeGreaterThan(0);
        expect(row.reason.traitsMatched.length, `${brief.id} traits`).toBeGreaterThan(0);
        expect(row.reason.banFiltering.terms, `${brief.id} ban terms`).toEqual(brief.bans);
        expect(row.reason.banFiltering.leaked, `${brief.id} leaks`).toEqual([]);
        expect(row.reason.weightChanges, `${brief.id} weights`).toEqual([]);
        expect(row.reason.summary.length, `${brief.id} summary`).toBeGreaterThan(25);
        expect(row.reason.runnerUp, `${brief.id} runner-up`).toBeDefined();
        const haystack = `${row.option.name} ${row.option.distinctTrait} ${row.option.tokens.join(' ')}`.toLowerCase();
        for (const ban of brief.bans) expect(haystack.includes(ban.toLowerCase()), `${brief.id} ${row.option.id} leaks ${ban}`).toBe(false);
      }
    }
  });

  it('handles contradictory, ban-heavy, reference-led and novel-composition briefs with zero ban leakage', () => {
    for (const brief of SLICE2_ADVERSARIAL_BRIEFS) {
      const ranked = rankAesthetics(brief.brief, { bans: brief.bans, limit: 3 });
      expect(ranked.length, brief.id).toBeGreaterThanOrEqual(1);
      for (const row of ranked) {
        expect(row.reason.banFiltering.leaked, `${brief.id} ${row.option.id}`).toEqual([]);
        expect(row.reason.signals.length, brief.id).toBeGreaterThan(0);
        expect(row.reason.traitsMatched.length, brief.id).toBeGreaterThan(0);
        expect(row.reason.banFiltering.excludedCount, brief.id).toBeGreaterThan(0);
        const haystack = `${row.option.name} ${row.option.distinctTrait} ${row.option.tokens.join(' ')}`.toLowerCase();
        for (const ban of brief.bans) expect(haystack.includes(ban.toLowerCase()), `${brief.id} ${row.option.id} leaks ${ban}`).toBe(false);
      }
      if (brief.expectedTop) expect(ranked[0].option.id, brief.id).toBe(brief.expectedTop);
      if (brief.id === 'adversarial-novel-composition') {
        expect(ranked.every((row) => row.novelComposition)).toBe(true);
        expect(ranked.every((row) => row.closestStartingPoint)).toBe(true);
        expect(ranked.every((row) => /closest starting point/i.test(row.reason.summary))).toBe(true);
        expect(ranked.every((row) => !('aestheticId' in row))).toBe(true);
      }
    }
  });

  it('records trait-level More/Less weight changes and changes the score and order', () => {
    const brief = 'a calm editorial magazine with a serif headline';
    const base = rankAesthetics(brief, { bans: ['neon'], limit: 3 });
    const calmBase = base.find((row) => row.option.id === 'aesthetics:calm-booking');
    expect(calmBase, 'calm-booking should be in baseline top 3').toBeDefined();
    const boosted = rankAesthetics(brief, { bans: ['neon'], limit: 3, weights: { calm: 8 } });
    const calmBoosted = boosted.find((row) => row.option.id === 'aesthetics:calm-booking')!;
    expect(calmBoosted.score).toBeCloseTo(calmBase!.score + 8, 3);
    expect(calmBoosted.reason.weightChanges).toEqual([{ trait: 'calm', delta: 8 }]);
    expect(calmBoosted.reason.signals).toContain('weight +8 calm');
    expect(calmBoosted.reason.summary).toMatch(/More \/ Less weights: \+8 calm/);
    const lowered = rankAesthetics(brief, { bans: ['neon'], limit: 20, weights: { calm: -1 } });
    const calmLowered = lowered.find((row) => row.option.id === 'aesthetics:calm-booking')!;
    expect(calmLowered.score).toBeCloseTo(calmBase!.score - 1, 3);
    expect(calmLowered.reason.weightChanges).toEqual([{ trait: 'calm', delta: -1 }]);
    expect(base[0].reason.weightChanges).toEqual([]);
    expect(base[0].reason.runnerUp?.name).not.toBe(base[0].option.name);
  });

  it('carries ranking reasons on every Gate 2 direction card and in INFERENCE.json', () => {
    const compiled = compileFlow({
      idea: 'a calm booking app for a barber shop with open times',
      answers: {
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
      },
    });
    const inference = buildInferenceJson(compiled.graph);
    expect(inference.ranking.directions).toHaveLength(3);
    for (const direction of inference.ranking.directions) {
      expect(direction.signals.length, direction.name).toBeGreaterThan(0);
      expect(direction.traitsMatched.length, direction.name).toBeGreaterThan(0);
      expect(direction.banFiltering.excluded.length, direction.name).toBeGreaterThanOrEqual(0);
      expect(direction.banFiltering.terms.length, direction.name).toBeGreaterThan(0);
      expect(typeof direction.banFiltering.applied, direction.name).toBe('boolean');
      expect(Array.isArray(direction.weightChanges), direction.name).toBe(true);
      expect(direction.summary.length, direction.name).toBeGreaterThan(25);
      expect(direction.runnerUp?.name, direction.name).toBeTruthy();
    }
    expect(inference.ranking.directions.filter((direction) => direction.recommended)).toHaveLength(1);
    expect(inference.ranking.aestheticRanking.brief).toContain('barber');
    expect(inference.ranking.aestheticRanking.top.length).toBeGreaterThanOrEqual(1);
    for (const row of inference.ranking.aestheticRanking.top) {
      expect(row.reason.summary.length).toBeGreaterThan(25);
      expect(row.reason.banFiltering.leaked).toEqual([]);
    }
    expect(inference.ranking.aestheticRanking.top[0].id).toBe('aesthetics:calm-booking');
    expect(inference.ranking.weights).toEqual([]);
    const parsed = JSON.parse(compiled.graph.outputs.inferenceJson);
    expect(parsed.ranking.directions).toHaveLength(3);
    expect(parsed.ranking.directions[0].summary).toBeTruthy();
  });

  it('computes direction runner-up margins and filters non-colour bans with zero leakage', () => {
    const compiled = compileFlow({
      idea: 'a calm booking app for a barber shop with open times',
      answers: {
        idea: 'a calm booking app for a barber shop with open times',
        build: 'a calm booking app for a barber shop with open times',
        who: 'People booking beard trims at one barber shop',
        features: 'Pick a service, see open times and book a slot.',
        look: 'calm, warm paper, no playful, no neon',
        success: 'A booking takes under a minute.',
        antiVision: 'No playful, no neon.',
        skill: 'Beginner',
        time: 'one day',
        name: 'Chair & Comb',
        anythingElseSpecific: 'Nothing else.',
      },
    });
    const inference = buildInferenceJson(compiled.graph);
    const directions = inference.ranking.directions;
    expect(directions).toHaveLength(3);
    const allText = directions.map((direction) => direction.summary).join(' | ');
    expect(allText).toContain('More / Less weights: none (More/Less weights are passed to Gate 2 INFERENCE.json when set)');
    for (const direction of directions) {
      expect(direction.banFiltering.leaked, direction.name).toEqual([]);
      expect(direction.banFiltering.terms.join(' '), direction.name).toMatch(/playful/);
      expect(direction.runnerUp, direction.name).toBeDefined();
      expect(Number.isFinite(direction.runnerUp!.score), direction.name).toBe(true);
      expect(Number.isFinite(direction.runnerUp!.margin), direction.name).toBe(true);
      expect(direction.summary, direction.name).toMatch(/matches traits|cue\(s\)|ties/);
    }
    expect(directions.some((direction) => direction.banFiltering.excluded.some((excluded) => excluded.term === 'playful' && excluded.name === 'Bright playful'))).toBe(true);
    expect(directions.map((direction) => direction.name)).not.toContain('Bright playful');
  });

  it('marks a novel-composition compile as closest starting points without a forced canonical claim', () => {
    const novel = compileFlow({
      idea: 'a custom hybrid: 60 percent botanical apothecary, 25 percent Swiss editorial grid, 15 percent analog synth panel, glass garden for color only',
      answers: {
        idea: 'a custom hybrid: 60 percent botanical apothecary, 25 percent Swiss editorial grid, 15 percent analog synth panel, glass garden for color only',
        build: 'a custom hybrid: 60 percent botanical apothecary, 25 percent Swiss editorial grid, 15 percent analog synth panel, glass garden for color only',
        who: 'A small herbal studio',
        features: 'A project index and booking page.',
        look: 'botanical apothecary with Swiss grid and analog synth panel, no neon or pastel',
        success: 'Visitors understand the studio and book a consultation.',
        antiVision: 'No neon, no pastel.',
        skill: 'Beginner',
        time: 'one day',
        anythingElseSpecific: 'Nothing else.',
      },
    });
    const inference = buildInferenceJson(novel.graph);
    expect(inference.ranking.aestheticRanking.novelComposition).toBe(true);
    expect(inference.ranking.aestheticRanking.top.every((row) => row.closestStartingPoint)).toBe(true);
    expect(inference.ranking.aestheticRanking.top.every((row) => /closest starting point/i.test(row.reason.summary))).toBe(true);
    expect(inference.ranking.directions.every((direction) => direction.summary.length > 20)).toBe(true);
  });
});
