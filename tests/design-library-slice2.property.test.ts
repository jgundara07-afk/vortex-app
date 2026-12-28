// Slice 2 property checks and mutation probes. Deterministic, no model lane.
// Built from Vortex rules. No model lane ran.
import { describe, expect, it } from 'vitest';
import {
  SLICE2_BRIEFS,
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  buildSlice2Options,
  filterSlice2Options,
  findOption,
  previewSignature,
  rankAesthetics,
  searchSlice2Options,
  slice2RuleFailures,
  validateOptionCatalog,
  validateSlice2Catalog,
} from '../src/designLibrary/index.ts';
import { compileFlow } from '../src/compiler/index.ts';
import type { DesignOption } from '../src/designLibrary/schema.ts';

function prng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('Slice 2: property checks', () => {
  it('every category reaches its exact denominator with no gate failures and no duplicates', () => {
    const result = validateSlice2Catalog();
    expect(result.pass).toBe(true);
    expect(result.shortfalls).toEqual({});
    expect(result.total).toBe(289);
    expect(result.qualityGateFailures).toEqual([]);
    expect(result.passedCategories).toHaveLength(10);
    for (const category of SLICE2_CATEGORIES) {
      expect(result.counts[category]).toBe(SLICE2_COUNTS[category]);
    }
  });

  it('randomly sampled options keep a distinct trait, a real neighbor in the same category and a unique preview asset', () => {
    const rand = prng(20261228);
    const all = buildSlice2Options();
    const assets = new Set(all.map((option) => option.preview.asset));
    expect(assets.size).toBe(all.length);
    for (let i = 0; i < 120; i += 1) {
      const option = all[Math.floor(rand() * all.length)];
      expect(option.distinctTrait.length, option.id).toBeGreaterThan(20);
      expect(option.nearestNeighbor.difference, option.id).toContain(option.name);
      const neighbor = findOption(option.nearestNeighbor.id);
      expect(neighbor?.category, option.id).toBe(option.category);
      expect(neighbor?.distinctTrait, option.id).not.toBe(option.distinctTrait);
      expect(option.preview.archetype, option.id).toBe('calm-booking');
      expect(slice2RuleFailures(option), option.id).toEqual([]);
    }
  });

  it('random search and mood queries only return options from the requested category that match', () => {
    const rand = prng(679);
    const all = buildSlice2Options();
    for (let i = 0; i < 80; i += 1) {
      const category = SLICE2_CATEGORIES[Math.floor(rand() * SLICE2_CATEGORIES.length)];
      const categoryOptions = all.filter((option) => option.category === category);
      const sample = categoryOptions[Math.floor(rand() * categoryOptions.length)];
      const word = sample.name.split(/\s+/)[0].toLowerCase();
      const hits = searchSlice2Options(category, word);
      expect(hits.every((hit) => hit.category === category), category).toBe(true);
      expect(hits.length, `${category} ${word}`).toBeGreaterThan(0);
      const mood = sample.compatibility.mood[0];
      const filtered = filterSlice2Options(category, { mood, query: word });
      expect(filtered.every((hit) => hit.category === category && hit.compatibility.mood.includes(mood)), `${category} ${mood}`).toBe(true);
      expect(filtered.length).toBeLessThanOrEqual(hits.length);
    }
  });

  it('banned terms never appear in the top three for any brief, even when bans are added', () => {
    const rand = prng(404);
    const terms = ['neon', 'pastel', 'purple', 'cartoon', 'glass blur', 'photoreal'];
    for (const brief of SLICE2_BRIEFS) {
      for (let i = 0; i < 6; i += 1) {
        const extra = [terms[Math.floor(rand() * terms.length)]];
        const bans = [...new Set([...brief.bans, ...extra])];
        const ranked = rankAesthetics(brief.brief, { bans, limit: 3 });
        expect(ranked[0].option.id, brief.id).toBe(brief.expectedTop);
        expect(ranked).toHaveLength(3);
        const topText = ranked.map((row) => `${row.option.name} ${row.option.distinctTrait} ${row.option.tokens.join(' ')}`.toLowerCase()).join(' | ');
        for (const ban of bans) expect(topText, `${brief.id} leaks ${ban}`).not.toContain(ban.toLowerCase());
      }
    }
  });

  it('random library selections compile only what was chosen, with locks preserved and deterministic prompt output', () => {
    const rand = prng(289);
    const all = buildSlice2Options();
    for (let i = 0; i < 12; i += 1) {
      const count = 1 + Math.floor(rand() * 4);
      const picked = [...all].sort(() => rand() - 0.5).slice(0, count).map((option, index) => ({
        id: option.id, name: option.name, category: option.category, trait: option.distinctTrait, locked: index % 2 === 0,
      }));
      const input = {
        idea: 'a calm booking app for a barber shop',
        answers: { idea: 'a calm booking app for a barber shop', build: 'a calm booking app for a barber shop', who: 'Barber', features: 'Book a slot', look: 'calm paper', success: 'Booking saved', antiVision: 'No neon', skill: 'Beginner', time: 'one weekend', anythingElseSpecific: '' },
        librarySelections: picked,
      };
      const first = compileFlow(input).graph;
      const second = compileFlow(input).graph;
      expect(first.outputs.promptMd).toBe(second.outputs.promptMd);
      for (const item of picked) {
        expect(first.design.selected).toContain(item.id);
        expect(first.design.provenance.some((entry) => entry.id === item.id)).toBe(true);
        expect(first.outputs.promptMd).toContain(item.name);
        if (item.locked) expect(first.design.locked).toContain(item.id);
        else expect(first.design.locked).not.toContain(item.id);
      }
      expect(first.design.librarySelections?.map((item) => item.id)).toEqual(picked.map((item) => item.id));
      expect(first.outputs.promptMd).toContain(`Library selections (compiled, ${picked.length}):`);
      const unpicked = all.find((option) => !picked.some((item) => item.id === option.id))!;
      expect(first.design.selected).not.toContain(unpicked.id);
    }
  });
});

describe('Slice 2: mutation probes', () => {
  const valid = () => buildSlice2Options();
  const probes: Array<{ id: string; caught: () => boolean }> = [
    {
      id: 'recolor-duplicate-in-slice2',
      caught: () => {
        const all = valid();
        const base = all.find((option) => option.category === 'aesthetics')!;
        const copy: DesignOption = { ...base, id: 'aesthetics:recolor-copy', name: 'Recolor Copy', distinctTrait: base.distinctTrait, tokens: ['geometry: hard', 'texture: flat', 'cues: recolor copy'], preview: { ...base.preview, asset: 'procedural://aesthetics/recolor-copy' } };
        return !validateOptionCatalog([...all, copy]).pass;
      },
    },
    {
      id: 'typography-no-licence-proof',
      caught: () => {
        const base = valid().find((option) => option.category === 'typography')!;
        const mutated: DesignOption = { ...base, tokens: base.tokens.filter((token) => !/licence:|loading:/i.test(token)), rights: { ...base.rights, licence: '' } };
        return slice2RuleFailures(mutated).some((failure) => /licen[cs]e|loading/i.test(failure));
      },
    },
    {
      id: 'motion-no-reduced-equivalent',
      caught: () => {
        const base = valid().find((option) => option.category === 'motion')!;
        const mutated: DesignOption = { ...base, tokens: base.tokens.filter((token) => !/reduced-motion:/i.test(token)) };
        return slice2RuleFailures(mutated).some((failure) => /reduced-motion/i.test(failure));
      },
    },
    {
      id: 'copy-no-example-error',
      caught: () => {
        const base = valid().find((option) => option.category === 'copyVoices')!;
        const mutated: DesignOption = { ...base, tokens: base.tokens.filter((token) => !/^error:/i.test(token)) };
        return slice2RuleFailures(mutated).some((failure) => /error/i.test(failure));
      },
    },
    {
      id: 'library-card-no-removal-path',
      caught: () => {
        const base = valid().find((option) => option.category === 'libraries')!;
        const mutated: DesignOption = { ...base, implementation: 'Use this card forever.' };
        return slice2RuleFailures(mutated).some((failure) => /removal/i.test(failure));
      },
    },
    {
      id: 'unknown-rights-library-card',
      caught: () => {
        const base = valid().find((option) => option.category === 'libraries')!;
        const mutated: DesignOption = { ...base, rights: { ...base.rights, status: 'unknown', exportable: false } };
        return slice2RuleFailures(mutated).some((failure) => /clear rights/i.test(failure));
      },
    },
    {
      id: 'preview-archetype-mismatch',
      caught: () => {
        const base = valid().find((option) => option.category === 'layouts')!;
        const mutated: DesignOption = { ...base, preview: { ...base.preview, archetype: 'generic-mock' } };
        return slice2RuleFailures(mutated).some((failure) => failure.includes('calm-booking'));
      },
    },
    {
      id: 'typography-no-declared-fallback',
      caught: () => {
        const base = valid().find((option) => option.category === 'typography')!;
        const mutated: DesignOption = { ...base, tokens: base.tokens.filter((token) => !/^fallback:/i.test(token)) };
        return slice2RuleFailures(mutated).some((failure) => /fallback/i.test(failure));
      },
    },
    {
      id: 'aesthetic-palette-missing',
      caught: () => {
        const base = valid().find((option) => option.category === 'aesthetics')!;
        const mutated: DesignOption = { ...base, tokens: base.tokens.filter((token) => !/^preview-bg:/i.test(token)) };
        return slice2RuleFailures(mutated).some((failure) => /preview-bg/.test(failure));
      },
    },
    {
      id: 'aesthetic-preview-collision',
      caught: () => {
        const aesthetics = valid().filter((option) => option.category === 'aesthetics');
        const [first, second] = aesthetics;
        const previewToken = /^(preview-(bg|ink|soft|accent|line|layout|traits|grid-step|palette-limit|integer-scale|sprites|columns|type-hierarchy|hairline-rules|blocks|hard-edges|exposed-grid|panel|knobs|labels|status-led|ink-layers|stamps|halftone|paper-grain|signal-block|bands|scanlines|prompt-lines|status-blocks|panes|rim-light|blur-layers|shapes|motif-count|grain|fans|lines|stars|spotlights|orbit|title-bar|bevel-buttons|pixel-icons|characters|crayon|bright-blocks|rows|sparklines|chips|mono-figures|arrows|pictograms|zones|contours|compass|grid-lines|stitches|motifs|weave|rules|whitespace|margins|gold-line)|geometry|texture):/i;
        const copied = first.tokens.filter((token) => previewToken.test(token));
        const mutated: DesignOption = { ...second, tokens: [...second.tokens.filter((token) => !previewToken.test(token)), ...copied] };
        const signatures = new Set([...aesthetics.map(previewSignature), previewSignature(mutated)]);
        return signatures.size < aesthetics.length + 1;
      },
    },
  ];

  it('catches every Slice 2 guard mutation', () => {
    const results = probes.map((probe) => ({ id: probe.id, caught: probe.caught() }));
    expect(results.filter((row) => !row.caught)).toEqual([]);
    expect(probes).toHaveLength(10);
  });
});
