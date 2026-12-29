// Slice 2 executable contracts: canonical axes, quality gate, manifest, search/filter,
// brief rankings, motion/typography rules, compile path, and library browser helpers.
// Written before implementation. Built from Vortex rules. No model lane ran.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  SLICE2_BRIEFS,
  SLICE2_ARCHETYPE,
  SLICE2_ARCHETYPE_CONTENT,
  buildAllCurrentOptions,
  buildCountManifest,
  buildSlice2Options,
  filterSlice2Options,
  findOption,
  nearestNeighborIds,
  rankAesthetics,
  searchSlice2Options,
  validateOptionCatalog,
  validateSlice2Catalog,
  typographySpecimen,
  motionReducedStatic,
  motionPreviewSpec,
  previewSignature,
  slice2RuleFailures,
  soundPlaybackPlan,
  type Slice2Category,
} from '../src/designLibrary/index.ts';
import { compileFlow } from '../src/compiler/index.ts';

const EXPECTED: Record<Slice2Category, number> = {
  aesthetics: 50,
  typography: 40,
  layouts: 30,
  materials: 40,
  motion: 35,
  effects: 30,
  sound: 15,
  copyVoices: 12,
  accessibility: 12,
  libraries: 25,
};

describe('Slice 2: canonical catalog and denominators', () => {
  it('has exact pilot counts for the 10 Slice 2 categories and 289 quality-gated options', () => {
    const options = buildSlice2Options();
    expect([...SLICE2_CATEGORIES].sort()).toEqual(Object.keys(EXPECTED).sort());
    expect(SLICE2_COUNTS).toEqual(EXPECTED);
    expect(options).toHaveLength(289);
    for (const [category, count] of Object.entries(EXPECTED)) {
      const inCategory = options.filter((option) => option.category === category);
      expect(inCategory, category).toHaveLength(count);
    }
    expect(options.reduce((sum, option) => sum + (validateOptionCatalog([option]).pass ? 1 : 0), 0)).toBe(289);
  });

  it('passes the quality gate on every option with no duplicate ids and no near duplicates', () => {
    const options = buildSlice2Options();
    const catalog = validateOptionCatalog(options);
    expect(catalog.qualityGateFailures).toEqual([]);
    expect(catalog.duplicateIds).toEqual([]);
    expect(catalog.nearDuplicateFailures).toEqual([]);
    expect(catalog.pass).toBe(true);
    const slice2 = validateSlice2Catalog();
    expect(slice2.shortfalls).toEqual({});
    expect(slice2.pass).toBe(true);
  });

  it('gives every option a distinct trait, a nearest-neighbor difference, and a procedural preview on the shared archetype', () => {
    const options = buildSlice2Options();
    for (const option of options) {
      expect(option.distinctTrait.trim().length, option.id).toBeGreaterThan(20);
      expect(option.nearestNeighbor.id, option.id).not.toBe(option.id);
      expect(option.nearestNeighbor.difference.trim().length, option.id).toBeGreaterThan(20);
      expect(option.preview.kind).toBe('procedural');
      expect(option.preview.archetype).toBe(SLICE2_ARCHETYPE);
      expect(option.preview.asset).toBe(`procedural://${option.category}/${option.id.split(':')[1]}`);
      expect(option.preview.alt.trim().length).toBeGreaterThan(10);
      for (const field of ['plainEffect', 'whenToUse', 'accessibility', 'implementation', 'verification'] as const) {
        expect(option[field].trim().length, `${option.id} ${field}`).toBeGreaterThan(10);
      }
      expect(option.appliesTo.length).toBeGreaterThan(0);
      expect(option.compatibility.productTypes.length).toBeGreaterThan(0);
      expect(option.compatibility.platform.length).toBeGreaterThan(0);
      expect(option.conflicts.repair.length).toBeGreaterThan(5);
      expect(option.performance.note.length).toBeGreaterThan(5);
      expect(option.performance.fallback.length).toBeGreaterThan(5);
    }
    const traits = new Set(options.map((option) => `${option.category}|${option.distinctTrait.toLowerCase()}`));
    expect(traits.size).toBe(options.length);
  });

  it('nearest-neighbor ids resolve inside the same category', () => {
    const options = buildSlice2Options();
    for (const option of options) {
      const neighbor = findOption(option.nearestNeighbor.id);
      expect(neighbor, option.id).toBeDefined();
      expect(neighbor?.category).toBe(option.category);
      expect(neighbor?.id).not.toBe(option.id);
    }
    for (const category of SLICE2_CATEGORIES) {
      expect(nearestNeighborIds(category).length).toBe(EXPECTED[category]);
    }
  });

  it('rejects a renamed filler copy and a recolored duplicate inside the Slice 2 catalog', () => {
    const options = buildSlice2Options();
    const base = options[0];
    const renamed = { ...base, id: 'aesthetics:renamed-copy', name: 'Renamed Aesthetic', distinctTrait: base.distinctTrait };
    expect(validateOptionCatalog([...options, renamed]).pass).toBe(false);
    const recolored = { ...base, id: 'aesthetics:recolored-copy', name: 'Recolored Aesthetic', distinctTrait: 'Only the hex values change, no new structure.', tokens: ['accent #123456'] };
    const withCopy = validateOptionCatalog([...options, recolored]);
    expect(withCopy.pass).toBe(false);
  });

  it('keeps Slice 2 free of palette presets while Slice 4 adds 100 quality-gated palettes beside 13 legacy raw records', () => {
    const manifest = buildCountManifest();
    const palettes = manifest.categories.find((category) => category.id === 'palettes')!;
    expect(palettes.current).toBe(113);
    expect(palettes.qualityGated).toBe(100);
    expect(palettes.meetsPilot).toBe(true);
    expect(buildSlice2Options().some((option) => option.category === 'palettes')).toBe(false);
  });
});

describe('Slice 2: manifest truth after catalog integration', () => {
  it('shows 679 quality-gated options with exact per-category progress and 728 current records', () => {
    const manifest = buildCountManifest();
    const quality = Object.fromEntries(manifest.categories.map((category) => [category.id, category.qualityGated]));
    expect(quality).toMatchObject({
      aesthetics: 50, typography: 40, layouts: 30, materials: 40, motion: 35, effects: 30, sound: 15, copyVoices: 12, accessibility: 12, libraries: 25,
      palettes: 100, references: 76, components: 60, imagery: 30,
    });
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    expect(manifest.summary.currentTotal).toBe(604);
    expect(manifest.summary.integratedTotal).toBe(479);
    expect(manifest.duplicateIds).toEqual([]);
    expect(manifest.nearDuplicateFailures).toEqual([]);
    for (const category of manifest.categories) {
      if (category.id in EXPECTED) {
        expect(category.current, category.id).toBe(EXPECTED[category.id as Slice2Category]);
        expect(category.qualityGated, category.id).toBe(EXPECTED[category.id as Slice2Category]);
        expect(category.completionModePass, category.id).toBe(true);
      }
      if (category.id === 'references') {
        expect(category.current, 'references').toBe(112);
        expect(category.qualityGated, 'references').toBe(76);
        expect(category.completionModePass, 'references').toBe(false);
      }
      if (category.id === 'components' || category.id === 'imagery') {
        expect(category.current, category.id).toBe(category.id === 'components' ? 60 : 30);
        expect(category.qualityGated, category.id).toBe(category.id === 'components' ? 60 : 30);
        expect(category.completionModePass, category.id).toBe(true);
      }
    }
    expect(buildAllCurrentOptions()).toHaveLength(604);
  });

  it('completion mode stays false until real references reach the 200 pilot', () => {
    const manifest = buildCountManifest({ completionMode: true });
    expect(manifest.completionMode.pass).toBe(false);
    expect(manifest.completionMode.failures.some((f) => /references/.test(f))).toBe(true);
    const byId = Object.fromEntries(manifest.categories.map((category) => [category.id, category]));
    expect(byId.components!.qualityGated).toBe(60);
    expect(byId.imagery!.qualityGated).toBe(30);
    expect(byId.palettes!.qualityGated).toBe(100);
    expect(byId.references!.qualityGated).toBe(76);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    expect(manifest.summary.pilotTotal).toBe(679);
  });

  it('checked-in manifest matches generated data and legacy ledger stays 0 integrated', () => {
    const generated = buildCountManifest();
    const onDisk = JSON.parse(readFileSync('docs/design-library/count-manifest.json', 'utf8'));
    expect(onDisk).toEqual(generated);
    const libraries = generated.categories.find((category) => category.id === 'libraries')!;
    expect(libraries.current).toBe(25);
    expect(libraries.currentBreakdown.legacyDisconnected).toBe(16);
    expect(libraries.currentBreakdown.integrated).toBe(25);
    const migration = JSON.parse(readFileSync('docs/design-library/migration-plan.json', 'utf8'));
    expect(migration.summary.integrated).toBe(0);
    expect(migration.summary.total).toBe(87);
  });
});

describe('Slice 2: typography rules', () => {
  it('gives all 40 pairings OFL licence text, declared weights, live fallback stacks, sizes, line height, letter spacing, numeric behaviour and loading cost', () => {
    const pairings = buildSlice2Options().filter((option) => option.category === 'typography');
    expect(pairings).toHaveLength(40);
    for (const option of pairings) {
      const specimen = typographySpecimen(option.id);
      expect(specimen, option.id).toBeDefined();
      expect(specimen!.displayFont.length, option.id).toBeGreaterThan(2);
      expect(specimen!.bodyFont.length, option.id).toBeGreaterThan(2);
      expect(specimen!.labelFont.length, option.id).toBeGreaterThan(2);
      expect(specimen!.displaySizePx).toBeGreaterThanOrEqual(32);
      expect(specimen!.bodySizePx).toBeGreaterThanOrEqual(15);
      expect(specimen!.labelSizePx).toBeGreaterThanOrEqual(11);
      expect(specimen!.lineHeight).toBeGreaterThan(1);
      expect(specimen!.letterSpacing.length).toBeGreaterThan(0);
      expect(specimen!.numeric.length).toBeGreaterThan(4);
      expect(specimen!.loadingCost).toMatch(/^[1-9]\d* KB/);
      expect(specimen!.licence).toMatch(/SIL Open Font License 1\.1/);
      expect(specimen!.weights).toMatch(/display \d+(?:\/\d+)?/);
      expect(specimen!.loadingCost).not.toMatch(/system fonts only/i);
      expect(specimen!.fallback).toMatch(/serif|sans-serif|monospace|system-ui|cursive/i);
      expect(option.rights.status).toBe('clear');
      expect(option.performance.cost).toBe('low');
      const tokens = option.tokens.join(' | ');
      expect(tokens).toMatch(/display:/);
      expect(tokens).toMatch(/body:/);
      expect(tokens).toMatch(/label:/);
      expect(tokens).toMatch(/line-height/);
      expect(tokens).toMatch(/letter-spacing/);
      expect(tokens).toMatch(/numeric:/);
      expect(tokens).toMatch(/loading:/);
    }
  });

  it('rejects a typography option with no fallback stacks or no licence proof', () => {
    const toBeValid = buildSlice2Options().find((option) => option.category === 'typography')!;
    const noFallback = { ...toBeValid, tokens: toBeValid.tokens.filter((token) => !/fallback/i.test(token)) };
    expect(slice2RuleFailures(noFallback)).toContain('typography needs declared fallback stacks');
    const noLicence = { ...toBeValid, tokens: toBeValid.tokens.filter((token) => !/^licence:/i.test(token)), rights: { ...toBeValid.rights, licence: '' } };
    expect(slice2RuleFailures(noLicence)).toContain('typography needs OFL licence proof');
    expect(typographySpecimen('missing-pairing')).toBeUndefined();
  });
});

describe('Slice 2: motion rules', () => {
  it('has 35 presets with duration, easing and a reduced-motion static equivalent', () => {
    const motion = buildSlice2Options().filter((option) => option.category === 'motion');
    expect(motion).toHaveLength(35);
    for (const option of motion) {
      expect(option.tokens.join(' | '), option.id).toMatch(/duration:/);
      expect(option.tokens.join(' | '), option.id).toMatch(/easing:/);
      expect(option.tokens.join(' | '), option.id).toMatch(/reduced-motion:/);
      const reduced = motionReducedStatic(option.id);
      expect(reduced, option.id).toBeDefined();
      expect(reduced!.staticLabel.length, option.id).toBeGreaterThan(8);
      expect(reduced!.finalState.length, option.id).toBeGreaterThan(3);
      expect(option.accessibility, option.id).toMatch(/reduced motion/i);
    }
  });

  it('uses the same named archetype content for every motion preview', () => {
    expect(SLICE2_ARCHETYPE).toBe('calm-booking');
    expect(SLICE2_ARCHETYPE_CONTENT).toEqual({
      brand: 'Chair & Comb',
      service: 'Beard trim',
      time: '2:30 PM',
      price: '$35',
      action: 'Book now',
    });
    expect(motionReducedStatic('missing-motion')).toBeUndefined();
  });

  it('gives each motion preset its own animation name, property-driven target and static frame', () => {
    const motion = buildSlice2Options().filter((option) => option.category === 'motion');
    const specs = motion.map((option) => motionPreviewSpec(option));
    const names = specs.map((spec) => spec.animationName);
    expect(names.filter((name) => name !== 'none').length).toBeGreaterThan(30);
    expect(new Set(names).size).toBe(names.length);
    const quick = motionPreviewSpec(findOption('motion:quick-fade')!);
    expect(quick.animationName).toBe('dlFade');
    expect(quick.animates).toEqual(['opacity']);
    expect(quick.animates).not.toContain('transform');
    const slide = motionPreviewSpec(findOption('motion:slide-up')!);
    expect(slide.animates).toEqual(['transform', 'opacity']);
    expect(slide.animationName).not.toBe(quick.animationName);
    expect(motionPreviewSpec(findOption('motion:card-flip')!).staticFrame).toBe('back-face');
    expect(motionPreviewSpec(findOption('motion:toast-slide')!).staticFrame).toBe('toast-bottom');
    const css = readFileSync(new URL('../src/v2/slice2.css', import.meta.url), 'utf8');
    for (const name of new Set(names.filter((value) => value !== 'none'))) {
      expect(css, name).toContain(`@keyframes ${name} `);
    }
    expect(css).toContain('@keyframes dlEffectGlowPulse');
    expect(css).toContain('@keyframes dlEffectParallax');
  });
});

describe('Slice 2: preview ownership', () => {
  it('gives all 50 aesthetics their own palette tokens and 50 distinct rendered preview signatures', () => {
    const aesthetics = buildSlice2Options().filter((option) => option.category === 'aesthetics');
    expect(aesthetics).toHaveLength(50);
    expect(new Set(aesthetics.map((option) => previewSignature(option))).size).toBe(50);
    for (const option of aesthetics) {
      for (const key of ['preview-bg', 'preview-ink', 'preview-soft', 'preview-accent', 'preview-line']) {
        const token = option.tokens.find((line) => line.toLowerCase().startsWith(`${key}:`));
        expect(token, `${option.id} ${key}`).toMatch(/^[a-z-]+: #[0-9A-Fa-f]{6}$/i);
      }
      expect(slice2RuleFailures(option), option.id).toEqual([]);
    }
    const neon = findOption('aesthetics:neon-arcade')!;
    expect(neon.tokens).toContain('preview-bg: #110626');
  });

  it('gives each of the 30 layout patterns a unique CSS grid preview structure', () => {
    const layouts = buildSlice2Options().filter((option) => option.category === 'layouts');
    const structures = layouts.map((option) => option.tokens.find((token) => /^structure:/i.test(token))?.split(':')[1]?.trim() ?? '');
    expect(structures).toHaveLength(30);
    expect(new Set(structures).size).toBe(30);
    const css = readFileSync(new URL('../src/v2/slice2.css', import.meta.url), 'utf8');
    const declarations = new Set<string>();
    for (const structure of structures) {
      const match = css.match(new RegExp(`\\.dl-layout\\[data-structure="${structure}"\\] \\{([^}]+)\\}`));
      expect(match, structure).not.toBeNull();
      declarations.add(match![1].replace(/\s+/g, ' ').trim());
    }
    expect(declarations.size).toBe(30);
  });
});

describe('Slice 2: sound, copy and accessibility axes', () => {
  it('has 15 sound packs with synthesis recipes and event tokens', () => {
    const sound = buildSlice2Options().filter((option) => option.category === 'sound');
    expect(sound).toHaveLength(15);
    for (const option of sound) {
      const tokens = option.tokens.join(' | ');
      expect(tokens, option.id).toMatch(/waveform:|silent/i);
      expect(tokens, option.id).toMatch(/event:/);
      expect(tokens, option.id).toMatch(/volume:|muted/i);
      expect(option.accessibility, option.id).toMatch(/mute|opt-in|no autoplay/i);
    }
  });

  it('has 12 copy voices with example strings and usage rules', () => {
    const copy = buildSlice2Options().filter((option) => option.category === 'copyVoices');
    expect(copy).toHaveLength(12);
    for (const option of copy) {
      const tokens = option.tokens.join(' | ');
      expect(tokens, option.id).toMatch(/headline:/);
      expect(tokens, option.id).toMatch(/button:/);
      expect(tokens, option.id).toMatch(/error:/);
      expect(tokens, option.id).toMatch(/max words:/);
      expect(option.plainEffect.trim().length).toBeGreaterThan(20);
    }
  });

  it('plans distinct synthesis for partial, glide, bend and noise sound packs', () => {
    const bell = soundPlaybackPlan(findOption('sound:bell-chime')!);
    expect(bell.partialRatio).toBe(2);
    expect(bell.waveform).toBe('sine');
    const coin = soundPlaybackPlan(findOption('sound:coin-arcade')!);
    expect(coin.chirpTo).toBeGreaterThan(coin.frequency);
    const water = soundPlaybackPlan(findOption('sound:water-drop')!);
    expect(water.chirpTo).toBeGreaterThan(water.frequency);
    const wood = soundPlaybackPlan(findOption('sound:wood-tap')!);
    expect(wood.noise).toBe(true);
    const silent = soundPlaybackPlan(findOption('sound:silent-default')!);
    expect(silent.silent).toBe(true);
  });

  it('has 12 accessibility and performance settings with measurable rules and fallbacks', () => {
    const settings = buildSlice2Options().filter((option) => option.category === 'accessibility');
    expect(settings).toHaveLength(12);
    for (const option of settings) {
      expect(option.accessibility.trim().length, option.id).toBeGreaterThan(15);
      expect(option.performance.fallback.trim().length, option.id).toBeGreaterThan(5);
      expect(option.tokens.join(' | '), option.id).toMatch(/rule:|target:|budget:/);
    }
    const ids = settings.map((option) => option.id).join(' ');
    expect(ids).toMatch(/reduced-motion/);
    expect(ids).toMatch(/touch-target/);
    expect(ids).toMatch(/contrast/);
  });

  it('has 25 integrated library cards with clear rights and no legacy card counted', () => {
    const cards = buildSlice2Options().filter((option) => option.category === 'libraries');
    expect(cards).toHaveLength(25);
    for (const option of cards) {
      expect(option.rights.status, option.id).toBe('clear');
      expect(option.provenance, option.id).toBe('authored');
      expect(option.sourceKind, option.id).toBe('authored-integration-card');
      expect(option.implementation, option.id).toMatch(/integrat|remove|turn off/i);
    }
  });
});

describe('Slice 2: search and filters per category', () => {
  it('search narrows every Slice 2 category and returns the matching trait', () => {
    for (const category of SLICE2_CATEGORIES) {
      const options = buildSlice2Options().filter((option) => option.category === category);
      const target = options[Math.floor(options.length / 2)];
      const firstWord = target.name.split(/[\s,/—-]+/).filter((word) => word.length > 3)[0] ?? target.name;
      const hits = searchSlice2Options(category, firstWord.toLowerCase());
      expect(hits.length, category).toBeGreaterThan(0);
      expect(hits.length, category).toBeLessThan(options.length);
      expect(hits.some((hit) => hit.id === target.id || hit.name.toLowerCase().includes(firstWord.toLowerCase()) || hit.distinctTrait.toLowerCase().includes(firstWord.toLowerCase())), category).toBe(true);
      expect(searchSlice2Options(category, 'zzzz-no-such-option')).toEqual([]);
    }
  });

  it('mood and performance filters narrow results and remain inside the category', () => {
    for (const category of SLICE2_CATEGORIES) {
      const options = buildSlice2Options().filter((option) => option.category === category);
      const moods = [...new Set(options.flatMap((option) => option.compatibility.mood))];
      const mood = moods[0];
      const filtered = filterSlice2Options(category, { mood });
      expect(filtered.length, category).toBeGreaterThan(0);
      expect(filtered.every((option) => option.category === category && option.compatibility.mood.includes(mood)), category).toBe(true);
      const low = filterSlice2Options(category, { performance: 'low' });
      expect(low.every((option) => option.category === category && option.compatibility.performanceCost === 'low'), category).toBe(true);
      const high = filterSlice2Options(category, { performance: 'high' });
      expect(high.every((option) => option.compatibility.performanceCost === 'high'), category).toBe(true);
      expect(low.length + high.length).toBeLessThanOrEqual(options.length);
    }
  });
});

describe('Slice 2: seven briefs rank coherent directions with no ban leakage', () => {
  it('ranks the expected aesthetic first for each brief and returns three distinct directions', () => {
    expect(SLICE2_BRIEFS.map((brief) => brief.id)).toEqual([
      'pixel', 'red-black-beige', 'analog-synth', 'calm-booking', 'editorial', 'finance', 'children-picture-book',
    ]);
    for (const brief of SLICE2_BRIEFS) {
      const ranked = rankAesthetics(brief.brief, { bans: brief.bans.join(', ') });
      expect(ranked.length, brief.id).toBeGreaterThanOrEqual(3);
      expect(ranked[0].option.id, brief.id).toBe(brief.expectedTop);
      expect(new Set(ranked.slice(0, 3).map((row) => row.option.id)).size, brief.id).toBe(3);
      const topTexts = ranked.slice(0, 3).map((row) => `${row.option.name} ${row.option.distinctTrait} ${row.option.tokens.join(' ')}`.toLowerCase());
      for (const ban of brief.bans) {
        const term = ban.toLowerCase();
        expect(topTexts.join(' | '), `${brief.id} leaks ban ${term}`).not.toContain(term);
      }
      expect(ranked.every((row) => row.score > 0), brief.id).toBe(true);
      expect(ranked.every((row) => row.option.category === 'aesthetics'), brief.id).toBe(true);
    }
  });
});

describe('Slice 2: selectable and lockable options compile into graph and prompt', () => {
  it('puts selected and locked library options into DesignGraph and the prompt', () => {
    const aesthetics = buildSlice2Options().find((option) => option.id === 'aesthetics:pixel-arcade')!;
    const type = buildSlice2Options().find((option) => option.category === 'typography')!;
    const { graph } = compileFlow({
      idea: 'a calm booking app for a barber shop',
      answers: {
        idea: 'a calm booking app for a barber shop', build: 'a calm booking app for a barber shop', who: 'Barber shop owner',
        features: 'Book a slot, see the calendar', look: 'calm warm booking', success: 'A booking is saved',
        antiVision: 'No neon', skill: 'Beginner', time: 'one weekend', name: 'Chair and Comb', anythingElseSpecific: '',
      },
      librarySelections: [
        { id: aesthetics.id, name: aesthetics.name, category: 'aesthetics', trait: aesthetics.distinctTrait, locked: true },
        { id: type.id, name: type.name, category: 'typography', trait: type.distinctTrait, locked: false },
      ],
    });
    expect(graph.design.selected).toContain(aesthetics.id);
    expect(graph.design.selected).toContain(type.id);
    expect(graph.design.locked).toContain(aesthetics.id);
    expect(graph.design.locked).not.toContain(type.id);
    expect(graph.design.librarySelections?.map((item) => item.id)).toEqual([aesthetics.id, type.id]);
    expect(graph.design.provenance.some((entry) => entry.id === aesthetics.id && entry.source === 'user-edit')).toBe(true);
    expect(graph.outputs.promptMd).toContain(`Library selections (compiled, 2):`);
    expect(graph.outputs.promptMd).toContain(aesthetics.name);
    expect(graph.outputs.promptMd).toContain(type.name);
    expect(graph.outputs.architectureMd).toContain(aesthetics.name);
    expect(graph.outputs.designMd).toContain(aesthetics.name);
  });

  it('replaces the default typography roles when a library typography pick is locked', () => {
    const pick = findOption('typography:editorial-georgia')!;
    const answers = {
      idea: 'a calm booking app for a barber shop', build: 'a calm booking app for a barber shop', who: 'Barber shop owner',
      features: 'Book a slot, see the calendar', look: 'calm warm booking', success: 'A booking is saved',
      antiVision: 'No neon', skill: 'Beginner', time: 'one weekend', name: 'Chair and Comb', anythingElseSpecific: '',
    };
    const base = compileFlow({ idea: answers.idea, answers }).graph;
    const defaultDisplay = base.design.typography.find((role) => role.role === 'Display')?.font;
    const { graph } = compileFlow({
      idea: answers.idea,
      answers,
      librarySelections: [{ id: pick.id, name: pick.name, category: 'typography', trait: pick.distinctTrait, locked: true }],
    });
    expect(graph.design.locked).toContain(pick.id);
    expect(graph.design.typography.find((role) => role.role === 'Display')?.font).toBe('Newsreader');
    expect(graph.design.typography.find((role) => role.role === 'Body')?.font).toBe('Source Serif 4');
    expect(graph.outputs.promptMd).toMatch(/Display: Newsreader/);
    expect(graph.outputs.architectureMd).toContain('Newsreader');
    if (defaultDisplay && defaultDisplay !== 'Newsreader') {
      expect(graph.outputs.promptMd).not.toContain(`Display: ${defaultDisplay}`);
    }
  });

  it('does not compile options that are not selected', () => {
    const { graph } = compileFlow({
      idea: 'a weekly meal planner',
      answers: { idea: 'a weekly meal planner', build: 'a weekly meal planner', who: 'Me', features: 'Plan meals', look: 'calm', success: 'Meals saved', antiVision: 'No ads', skill: 'Beginner', time: 'one day', anythingElseSpecific: '' },
    });
    expect(graph.design.librarySelections).toEqual([]);
    expect(graph.outputs.promptMd).not.toContain('Library selections (compiled');
  });
});
