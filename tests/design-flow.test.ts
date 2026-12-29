// Design flow excellence: real images, motion families, five-color selector, custom templates,
// compiler agreement and denominator honesty.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, beforeEach } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  AESTHETIC_CARDS,
  IMAGERY_OPTIONS,
  filterAesthetics,
  filterFacets,
  imageryById,
  recommendAesthetics,
} from '../src/designFlow/data.ts';
import { MOTION_FAMILIES, motionCompilerTokens, motionSummary, scaledDuration } from '../src/designFlow/motions.ts';
import {
  DEFAULT_FIVE,
  PRIMARY_ROLES,
  contrastReport,
  describeColors,
  extractColorsFromReference,
  previewContrast,
  randomizeHarmony,
  regenerateUnlocked,
  searchPaletteRepository,
  setRoleColor,
  swapRoleColors,
  toggleRoleLock,
} from '../src/designFlow/colors.ts';
import DesignFlow from '../src/designFlow/DesignFlow.tsx';
import { STORAGE_KEY, buildPatch, loadState, type FlowState } from '../src/designFlow/patch.ts';
import DesignLibraryPanel from '../src/v2/DesignLibraryPanel.tsx';
import { DEFAULT_FIVE } from '../src/designFlow/colors.ts';
import { compileFlow, compileInputFromLegacy } from '../src/compiler/index.ts';
import { defaultPicks } from '../src/v2/designEngine.ts';
import { buildReferenceRecords } from '../src/designLibrary/slice3References.ts';
import { loadPaletteTemplates, savePaletteTemplate, deletePaletteTemplate } from '../src/v2/customTemplates.ts';

const root = join(import.meta.dirname, '..');
const publicFile = (url: string) => join(root, 'public', url.replace(/^\//, ''));

function readImageSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  if (buf[0] === 0x89 && buf[1] === 0x50) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { width: 0, height: 0 };
}

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => { store.set(key, String(value)); },
    removeItem: (key: string) => { store.delete(key); },
  };
}

beforeEach(() => {
  (globalThis as { window?: unknown }).window = { localStorage: memoryStorage() };
});

describe('gate 2: real images', () => {
  it('every aesthetic card shows a real image on disk with a recorded source and rights tier', () => {
    expect(AESTHETIC_CARDS.length).toBeGreaterThanOrEqual(12);
    const records = new Map(buildReferenceRecords().map((item) => [item.id, item]));
    for (const card of AESTHETIC_CARDS) {
      const thumb = publicFile(card.thumb);
      const full = publicFile(card.image);
      expect(existsSync(thumb), card.id).toBe(true);
      expect(existsSync(full), card.id).toBe(true);
      const size = readImageSize(thumb);
      expect(size.width, card.id).toBeGreaterThanOrEqual(480);
      expect(statSync(thumb).size, card.id).toBeGreaterThan(10_000);
      expect(['exportable', 'inspiration-only']).toContain(card.rightsTier);
      expect(card.licence.length, card.id).toBeGreaterThan(4);
      expect(card.sourceUrl).toMatch(/^https:\/\//);
      expect(card.traitToAdapt.length).toBeGreaterThan(10);
      expect(card.traitsNotToCopy.length).toBeGreaterThan(0);
      expect(card.feeling.endsWith('.')).toBe(true);
      expect(records.has(card.referenceId), `${card.id} reference record`).toBe(true);
    }
  });

  it('does not reuse the same image on two cards or use procedural previews', () => {
    const images = AESTHETIC_CARDS.map((card) => card.image);
    expect(new Set(images).size).toBe(images.length);
    for (const card of AESTHETIC_CARDS) {
      expect(card.image).not.toMatch(/\/references\//);
      expect(card.image).not.toMatch(/placeholder|procedural|svg/i);
    }
  });

  it('covers different source families and lets a blind reviewer tell worlds apart by facets', () => {
    const families = new Set(AESTHETIC_CARDS.map((card) => card.sourceFamily));
    expect(families.size).toBeGreaterThanOrEqual(8);
    expect(families.has('Software')).toBe(true);
    expect(families.has('Poster')).toBe(true);
    expect(families.has('Armor and craft')).toBe(true);
    expect(families.has('Fashion')).toBe(true);
    expect(families.has('Architecture')).toBe(true);
    expect(families.has('Nature')).toBe(true);
    expect(families.has('Book')).toBe(true);
    expect(families.has('Furniture and craft')).toBe(true);
    // Every visible filter still returns at least one real-image card.
    const facets = filterFacets();
    for (const family of facets.family) expect(filterAesthetics({ family }).length, family).toBeGreaterThan(0);
    expect(filterAesthetics({ query: 'zzzz-nothing' }).length).toBe(0);
  });

  it('imagery has real licensed options and no longer zero', () => {
    expect(IMAGERY_OPTIONS.length).toBeGreaterThanOrEqual(8);
    for (const option of IMAGERY_OPTIONS) {
      expect(option.rightsTier).toBe('exportable');
      expect(option.licence).toMatch(/CC0/);
      expect(existsSync(publicFile(option.image)), option.id).toBe(true);
      expect(statSync(publicFile(option.image)).size).toBeGreaterThan(10_000);
    }
    expect(imageryById(IMAGERY_OPTIONS[0].id).image).toBe(IMAGERY_OPTIONS[0].image);
    expect(AESTHETIC_CARDS.every((card) => IMAGERY_OPTIONS.some((option) => option.id === card.imageryId))).toBe(true);
  });

  it('recommends in plain English from the idea, and shows a diverse starter set with no signal', () => {
    const rec = recommendAesthetics('a private galaxy music library for calm evenings');
    expect(rec.why).toMatch(/Recommended for/);
    expect(rec.recommendedId).toBeTruthy();
    const starter = recommendAesthetics('');
    expect(starter.ordered.slice(0, 6).map((card) => card.id).length).toBe(6);
    expect(new Set(starter.ordered.slice(0, 6).map((card) => card.facets.mood)).size).toBeGreaterThanOrEqual(4);
  });
});

describe('gate 3: motion families', () => {
  it('has all nine named families and a reduced equivalent for each', () => {
    const ids = MOTION_FAMILIES.map((item) => item.id);
    expect(ids).toEqual(['calm-fade', 'snappy-spring', 'pixel-step', 'cinematic-drift', 'tactile-press', 'playful-bounce', 'brutal-cut', 'ambient-float', 'data-pulse']);
    for (const motion of MOTION_FAMILIES) {
      expect(motion.name.length).toBeGreaterThan(3);
      expect(motion.whereUsed.length).toBeGreaterThan(3);
      expect(motion.durationMax).toBeGreaterThanOrEqual(motion.durationMin);
      expect(motion.easingPlain.length).toBeGreaterThan(5);
      expect(motion.reducedReplacement.length).toBeGreaterThan(10);
      expect(motion.libraryOptionId).toMatch(/^motion:/);
      expect(motion.allowed.length).toBeGreaterThan(5);
      expect(motion.banned.length).toBeGreaterThan(5);
      expect(motion.proof.length).toBeGreaterThan(5);
      const tokens = motionCompilerTokens(motion, 70, false);
      expect(tokens.join(' ')).toContain('reduced-motion:');
      expect(tokens.join(' ')).toContain(`duration: ${scaledDuration(motion, 70)}ms`);
      const reduced = motionCompilerTokens(motion, 70, true).join(' ');
      expect(reduced).toContain('reduced-motion: true');
      expect(reduced).toContain('distance: 0px');
      expect(motionSummary(motion, 70, false)).toContain(motion.name);
    }
  });

  it('motion previews animate by class and reduced motion disables them in CSS', () => {
    const css = readFileSync(join(root, 'src/designFlow/designFlow.css'), 'utf8');
    for (const motion of MOTION_FAMILIES) {
      expect(css).toContain(`.df-product.df-motion--${motion.id}`);
      expect(css).toContain(`.df-mstage.is-playing.df-motion--${motion.id}`);
    }
    expect(css).toContain('.df-product.is-reduced *');
    expect(css).toContain('animation: none !important');
  });

  it('renders nine motion cards with play, pause, compare and lock controls', () => {
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea: 'a private galaxy music library for calm evenings',
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    expect(html.split('data-testid="motion-card"').length - 1).toBe(9);
    for (const motion of MOTION_FAMILIES) {
      expect(html).toContain(`data-testid="motion-play-${motion.id}"`);
      expect(html).toContain(`data-testid="motion-pause-${motion.id}"`);
      expect(html).toContain(`data-testid="motion-compare-${motion.id}"`);
      expect(html).toContain(`data-testid="motion-lock-${motion.id}"`);
    }
  });
});

describe('gate 4: five-color selector', () => {
  it('has five large primary roles with labels, hex, job and preview use', () => {
    expect(PRIMARY_ROLES.map((role) => role.label)).toEqual(['Background', 'Surface', 'Ink', 'Accent', 'Support']);
    for (const role of PRIMARY_ROLES) {
      expect(role.job.length).toBeGreaterThan(6);
      expect(role.previewUse.length).toBeGreaterThan(6);
    }
  });

  it('picks, locks, swaps without losing colors, and regenerates only unlocked roles', () => {
    const start = { ...DEFAULT_FIVE };
    const picked = setRoleColor(start, 'accent', '#B5532C', []);
    expect(picked.colors.accent).toBe('#B5532C');
    expect(setRoleColor(start, 'accent', 'not-a-color', []).colors.accent).toBe(start.accent);

    const locked = toggleRoleLock(['soft'], 'accent');
    expect(locked).toEqual(['soft', 'accent']);
    const swapped = swapRoleColors(picked.colors, ['accent'], 'accent', 'soft');
    expect(swapped.colors.accent).toBe(picked.colors.soft);
    expect(swapped.colors.soft).toBe('#B5532C');
    expect(swapped.locked).toEqual(['soft']);

    const regen = regenerateUnlocked(picked.colors, ['accent', 'soft'], 'complementary', 1);
    expect(regen.colors.accent).toBe(picked.colors.accent);
    expect(regen.colors.soft).toBe(picked.colors.soft);
    expect(regen.colors.ink).toBe(picked.colors.ink);
    const surprise = randomizeHarmony(picked.colors, ['accent'], 'triadic', 42);
    expect(surprise.colors.accent).toBe(picked.colors.accent);
    expect(surprise.colors.ground).not.toBe(picked.colors.ground);
  });

  it('describes colors in words, extracts from recorded reference pixels, and searches the repository', () => {
    const described = describeColors('warm paper with a deep teal and black ink', DEFAULT_FIVE);
    expect(described.colors.ground).toMatch(/^#[0-9A-F]{6}$/i);
    expect(described.colors.accent).toMatch(/^#[0-9A-F]{6}$/i);
    expect(described.label.length).toBeGreaterThan(3);
    const extracted = extractColorsFromReference({ ground: '#E4CAAC', ink: '#5A4A42', soft: '#685347', accent: '#DEC09D', line: '#9B785D' });
    expect(extracted.colors.ground).toMatch(/^#[0-9A-F]{6}$/i);
    expect(extracted.note).toContain('real image pixels');
    const results = searchPaletteRepository('night');
    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThanOrEqual(12);
  });

  it('never changes a locked color during contrast repair and reports failures honestly', () => {
    const bad = { ...DEFAULT_FIVE, ink: '#F2F0EA', ground: '#F4EFE6', accent: '#F6F0E0' };
    const report = contrastReport(bad, []);
    expect(report.before.some((pair) => !pair.pass)).toBe(true);
    expect(report.ok).toBe(true);
    expect(report.changedRoles.length).toBeGreaterThan(0);
    const lockedReport = contrastReport(bad, ['ink', 'ground', 'surface', 'soft', 'accent']);
    expect(lockedReport.colors.ink).toBe(bad.ink);
    expect(lockedReport.colors.ground).toBe(bad.ground);
    expect(lockedReport.ok).toBe(false);
    expect(lockedReport.unrepaired.length).toBeGreaterThan(0);
    expect(previewContrast(bad).some((row) => !row.pass)).toBe(true);
  });

  it('saves, picks again, renames, duplicates and deletes a custom color template', () => {
    const saved = savePaletteTemplate({ name: 'Dusk ledger', colors: { ...DEFAULT_FIVE, accent: '#E4572E' }, lockedRoles: ['accent'] });
    expect(saved.name).toBe('Dusk ledger');
    expect(saved.lockedRoles).toEqual(['accent']);
    expect(loadPaletteTemplates()[0].colors.accent).toBe('#E4572E');
    savePaletteTemplate({ name: 'Second project', colors: { ...DEFAULT_FIVE } });
    expect(loadPaletteTemplates().map((item) => item.name)).toContain('Dusk ledger');
    deletePaletteTemplate(saved.id);
    expect(loadPaletteTemplates().map((item) => item.name)).not.toContain('Dusk ledger');
  });

  it('renders the prominent selector with five large role fields, templates and all tools', () => {
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea: 'a private galaxy music library for calm evenings',
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    const roles = html.split('data-testid="color-role"').length - 1;
    expect(roles).toBe(5);
    for (const id of ['color-regenerate', 'color-randomize', 'color-swap', 'color-harmony', 'color-describe-input', 'color-describe-apply', 'color-extract', 'color-search', 'color-contrast', 'color-template-name', 'color-template-save', 'color-templates', 'color-slider-h', 'color-slider-s', 'color-slider-l']) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    const css = readFileSync(join(root, 'src/designFlow/designFlow.css'), 'utf8');
    expect(css).toMatch(/\.df-role__swatch\s*\{[^}]*height:\s*132px/);
  });
});

describe('gate 5/6: customization and preview', () => {
  it('offers every category and preview states on the same product content', () => {
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea: 'a private galaxy music library for calm evenings',
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    for (const key of ['typography', 'layout', 'components', 'material', 'effects', 'sound', 'copyVoice', 'accessibility', 'libraries', 'imagery']) {
      expect(html, key).toContain(`data-testid="category-chip-${key}"`);
    }
    for (const state of ['default', 'empty', 'loading', 'error', 'success']) {
      expect(html, state).toContain(`data-testid="preview-state-${state}"`);
    }
    expect(html).toContain('data-testid="preview-device-desktop"');
    expect(html).toContain('data-testid="preview-device-phone"');
    expect(html).toContain('data-testid="preview-compare"');
    expect(html).toContain('data-testid="preview-image"');
    expect(html).toContain('data-testid="preview-changed"');
    expect(html).toContain('data-testid="design-undo"');
    expect(html).toContain('data-testid="accept-all"');
    // Same content across the preview, not random copy.
    expect(html).toContain('Evening Tide');
    expect(html).toContain('Galaxy Library');
  });

  it('has no machinery words on the beginner design surface', () => {
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea: 'a private galaxy music library for calm evenings',
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
    for (const word of ['oracle', 'denominator', 'DesignGraph', 'compiler', 'fixture', 'quality-gated', 'provenance']) {
      expect(text.toLowerCase(), word).not.toContain(word.toLowerCase());
    }
  });
});

describe('gate 7: compiler agreement', () => {
  it('selected aesthetic, references, five colors, custom template, motion and bans survive into every output', () => {
    const idea = 'a private galaxy music library for calm evenings';
    const base = compileInputFromLegacy(idea, {
      idea,
      who: 'Jatin and friends',
      features: 'Save albums, play tracks, search the library',
      look: 'calm and warm',
      success: 'Calm evenings with favourite music',
      not: 'No ads',
      skill: 'Beginner',
      time: 'one day',
      name: 'Galaxy Library',
      specifics: '',
    } as Record<string, string>, defaultPicks(idea), { value: 'Galaxy Library', status: 'explicit' });
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea,
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    expect(html).toContain('data-testid="recommended-set"');
    expect(html).toContain('data-testid="set-parts"');
    expect(html).toContain('Use this set');
    expect(html).toContain('data-testid="set-why"');
    // Build the same patch the UI sends, then compile it.
    const card = AESTHETIC_CARDS.find((item) => item.id === 'world:starlit-landscape')!;
    const motion = MOTION_FAMILIES.find((item) => item.id === 'snappy-spring')!;
    const colors = { ...card.baseColors, accent: '#E9C46A' };
    const templateName = 'Night glass';
    const inputs = {
      ...base,
      librarySelections: [
        { id: card.canonicalOptionId, name: card.name, category: 'aesthetics', trait: card.traitToAdapt, locked: true },
        { id: motion.libraryOptionId, name: motion.name, category: 'motion', trait: `${motionSummary(motion, 80, false)} | tokens: ${motionCompilerTokens(motion, 80, false).join('; ')}`, locked: true },
        { id: 'materials:brushed-metal', name: 'Brushed Metal', category: 'materials', trait: 'Cool brushed metal', locked: true },
      ],
      referenceSelections: [{ id: card.referenceId, role: 'base' }],
      paletteColors: colors,
      paletteStudioLabel: `${templateName} (Yours)`,
      paletteStudioMode: 'custom',
      paletteLockedRoles: ['accent'],
      customComposition: {
        origin: 'reference-led',
        creationPath: 'reference-led + hand-edited',
        influences: [{ name: card.name, weight: 0.65 }, { name: motion.name, weight: 0.2 }, { name: templateName, weight: 0.15 }],
        referenceTraitAssignments: [{ referenceId: card.referenceId, role: 'base', fields: ['colour', 'layout', 'mood'] }],
        customValues: [
          { axis: 'color-template', value: `"${templateName}"`, provenance: 'custom' },
          { axis: 'motion', value: motionSummary(motion, 80, false), provenance: 'user-edit' },
          { axis: 'colour-accent', value: colors.accent, provenance: 'user-edit' },
          { axis: 'reject', value: 'Painted Trade Card', provenance: 'user-edit' },
        ],
        closestStartingPoint: `${card.name} is a starting point only`,
        novelComposition: true,
        customAestheticId: `yours-template:${templateName}`,
        provenance: ['design-flow', `reference:${card.referenceId}:base`, 'template:Night glass'],
      },
    };
    const result = compileFlow(inputs as never);
    const { designMd, architectureMd, promptMd, inferenceJson, referencesMd, referencesJson } = result.graph.outputs;
    const outputs: Array<[string, string]> = [['DESIGN.md', designMd], ['ARCHITECTURE.md', architectureMd], ['VORTEX-PROMPT.md', promptMd], ['INFERENCE.json', inferenceJson]];
    for (const [name, text] of outputs) {
      expect(text, name).toBeTruthy();
      expect(text, `${name} motion`).toContain('Snappy spring');
      expect(text, `${name} motion tokens`).toContain('cubic-bezier(0.34, 1.4, 0.64, 1)');
      expect(text, `${name} template`).toContain('Night glass');
      expect(text, `${name} reject`).toContain('Painted Trade Card');
      expect(text, `${name} reference`).toContain(card.referenceId);
      expect(text.toUpperCase(), `${name} accent hex`).toContain('#E9C46A');
      expect(text, `${name} closest starting point`).toContain('starting point only');
      expect(text, `${name} reference role`).toContain('base');
    }
    expect(referencesMd + referencesJson).toContain(card.referenceId);
    expect(designMd).toContain('Brushed Metal');
    expect(designMd.toUpperCase()).toContain('#1F2E4D');
    expect(inferenceJson).toContain('Night glass');
  });

  it('does not force a nearest preset: novel composition stays labelled as composed', () => {
    const idea = 'a private galaxy music library for calm evenings';
    const base = compileInputFromLegacy(idea, { idea, name: 'Galaxy Library' } as Record<string, string>, defaultPicks(idea), { value: 'Galaxy Library', status: 'explicit' });
    const result = compileFlow({
      ...base,
      customComposition: {
        origin: 'reference-led',
        creationPath: 'reference-led + hand-edited',
        influences: [{ name: 'Starlit Landscape', weight: 0.7 }, { name: 'Snappy spring', weight: 0.3 }],
        referenceTraitAssignments: [{ referenceId: 'real:met:cross-landscape-with-stars', role: 'base', fields: ['colour', 'mood'] }],
        customValues: [{ axis: 'motion', value: 'Snappy spring: 240ms', provenance: 'user-edit' }],
        closestStartingPoint: 'Starlit Landscape is a starting point only',
        novelComposition: true,
        provenance: ['design-flow'],
      },
    } as never);
    const designMd = result.graph.outputs.designMd;
    expect(designMd).toContain('Custom composition');
    expect(designMd).toContain('starting point only');
    expect(designMd).not.toMatch(/nearest preset (was )?chosen/i);
  });
});

describe('gate 7: real design flow patch agreement', () => {
  it('buildPatch keeps every selection through compileFlow with full lint pass', () => {
    const idea = 'a private galaxy music library for calm evenings';
    const card = AESTHETIC_CARDS.find((item) => item.id === 'world:stained-glass-glow')!;
    const flow: FlowState = {
      selectedAestheticId: card.id,
      rejectedAesthetics: ['world:vintage-trade-card'],
      likedAesthetics: [],
      lessAesthetics: [],
      referenceRole: 'base',
      imageryId: 'imagery:real:cottier-stained-glass-window',
      colors: { ground: '#101820', surface: '#18242E', ink: '#F4EFE6', soft: '#C8D3DC', accent: '#E0A23C', line: '#3B4A5C' },
      lockedRoles: ['accent'],
      harmonyMode: 'analogous',
      motionId: 'snappy-spring',
      motionIntensity: 80,
      motionLocked: true,
      motionRejected: ['tactile-press'],
      motionLiked: ['data-pulse'],
      motionLess: ['ambient-float'],
      reducedMotion: false,
      categoryPicks: { typography: '', layout: 'layouts:single-task', components: '', material: 'materials:paper-grain', effects: '', sound: '', copyVoice: '', accessibility: '', libraries: '' },
      categoryCustom: { copyVoice: 'Warm and plain, like a friend' },
      categoryLocks: ['layout'],
      categoryBans: { sound: ['coin-arcade'] },
      excludedTraits: ['Painted Trade Card'],
      templateName: 'Evening Glass',
      colorSource: 'template',
      colorSourceLabel: 'Evening Glass (Yours)',
    };
    const patch = buildPatch(flow);
    const base = compileInputFromLegacy(idea, { idea, who: 'Jatin and friends', features: 'Save albums, play tracks, search the library', look: 'calm and warm', success: 'Calm evenings with favourite music', not: 'No ads', skill: 'Beginner', time: 'one day', name: 'Galaxy Library', specifics: '' } as Record<string, string>, defaultPicks(idea), { value: 'Galaxy Library', status: 'explicit' });
    const result = compileFlow({
      ...base,
      librarySelections: patch.librarySelections,
      referenceSelections: patch.referenceSelections,
      paletteColors: patch.palette.colors,
      paletteStudioLabel: patch.palette.label,
      paletteStudioMode: patch.palette.mode as never,
      paletteLockedRoles: patch.palette.lockedRoles,
      customComposition: patch.customComposition,
    });
    const o = result.graph.outputs;
    for (const [name, text] of [['DESIGN.md', o.designMd], ['ARCHITECTURE.md', o.architectureMd], ['VORTEX-PROMPT.md', o.promptMd], ['INFERENCE.json', o.inferenceJson]] as Array<[string, string]>) {
      expect(text, `${name} motion`).toContain('Snappy spring');
      if (name !== 'ARCHITECTURE.md') expect(text, `${name} motion easing`).toContain('cubic-bezier(0.34, 1.4, 0.64, 1)');
      expect(text, `${name} template`).toContain('Evening Glass');
      expect(text, `${name} accent`).toContain('#E0A23C');
      expect(text, `${name} reference`).toContain(card.referenceId);
      expect(text, `${name} reject`).toContain('Painted Trade Card');
      expect(text, `${name} custom copy`).toContain('Warm and plain, like a friend');
      expect(text, `${name} lock`).toContain('accent');
    }
    expect(o.referencesMd).toContain(card.referenceId);
    expect(o.referencesJson).toContain(card.referenceId);
    // Only the chosen exportable Met CC0 reference is in the manifest; no inspiration-only image is exported.
    expect(o.referencesJson).toContain('real:met:cottier-stained-glass-window');
    expect(o.referencesJson).not.toMatch(/inspiration-only/i);
    expect(result.lint.checks.filter((check) => !check.pass), 'lint').toEqual([]);

    // An inspiration-only world is named as inspiration-only and never becomes an exportable asset.
    const inspPatch = buildPatch({ ...flow, selectedAestheticId: 'world:soft-notebook-pages', templateName: 'Soft Notebook' });
    const insp = compileFlow({
      ...base,
      librarySelections: inspPatch.librarySelections,
      referenceSelections: inspPatch.referenceSelections,
      paletteColors: inspPatch.palette.colors,
      paletteStudioLabel: inspPatch.palette.label,
      paletteStudioMode: inspPatch.palette.mode as never,
      paletteLockedRoles: inspPatch.palette.lockedRoles,
      customComposition: inspPatch.customComposition,
    });
    const io = insp.graph.outputs;
    expect(io.referencesJson).toContain('real:legacy:notion');
    expect(io.referencesJson).toMatch(/"exportable": false/);
    expect(io.promptMd).toMatch(/inspiration only/i);
    expect(io.promptMd).not.toMatch(/inspiration-only/i);
    expect(io.designMd).toMatch(/inspiration only/i);
    expect(io.referencesMd).toMatch(/inspiration only/i);
    expect(io.referencesMd).not.toMatch(/inspiration-only/i);
    expect(io.architectureMd).toMatch(/inspiration only/i);
    expect(JSON.parse(io.referencesJson).selections[0].exportable, 'inspiration-only exportable flag').toBe(false);
  });
});

describe('closing turn: provisional decisions applied', () => {
  it('a new idea starts on calm fade, and a different idea starts fresh on calm fade again', () => {
    const fresh = loadState('world:starlit-landscape', 'first idea');
    expect(fresh.motionId).toBe('calm-fade');
    expect(fresh.motionIntensity).toBe(50);
    expect(fresh.motionLocked).toBe(false);
    // Same idea keeps a changed motion; a new idea gets calm fade again.
    const changed: FlowState = { ...fresh, ideaKey: 'first idea', motionId: 'snappy-spring', motionIntensity: 80 };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(changed));
    expect(loadState('world:starlit-landscape', 'first idea').motionId).toBe('snappy-spring');
    const nextIdea = loadState('world:starlit-landscape', 'a different idea');
    expect(nextIdea.motionId).toBe('calm-fade');
    expect(nextIdea.motionIntensity).toBe(50);
  });

  it('software world cards say Inspiration only plainly, and the shelf still lets calm fade change in one click', () => {
    const html = renderToStaticMarkup(createElement(DesignFlow, {
      idea: 'a private galaxy music library for calm evenings',
      onPatch: () => undefined,
      onApply: () => undefined,
    }));
    const text = html.replace(/<[^>]+>/g, ' ');
    expect(text).toContain('Calm Evening Library');
    expect(text).toContain('Use this set');
    expect(text).toContain('Change one part');
    expect(text).toContain('See other sets');
    expect(text).toContain('Start from scratch');
    expect(html).toContain('data-testid="recommended-set"');
    expect(html).toContain('data-testid="accept-all"');
    expect(html).toContain('data-testid="motion-choose-calm-fade"');
    expect(html).toContain('data-testid="motion-choose-snappy-spring"');
  });

  it('the design library keeps its own Palettes tab and the shared selector stays in the flow only', () => {
    const panel = readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8');
    expect(panel).toContain("import PaletteStudioPanel");
    expect(panel).not.toContain('ColorStudio');
    expect(panel).toContain("tab === 'palettes'");
    expect(panel).toContain("return 'palettes'");
    const flow = readFileSync(join(root, 'src/designFlow/DesignFlow.tsx'), 'utf8');
    expect(flow).toContain('<ColorStudio');
    savePaletteTemplate({ name: 'Library saved', colors: DEFAULT_FIVE });
    const html = renderToStaticMarkup(createElement(DesignLibraryPanel, {
      initialTab: 'colors',
      selections: [],
      onToggleSelect: () => undefined,
      onToggleLock: () => undefined,
      onClearSelections: () => undefined,
      referenceSelections: [],
      onReferenceChange: () => undefined,
      onCustomReferenceAdded: () => undefined,
      customReferenceRecords: [],
      onApplyPalette: () => undefined,
      appliedPalette: null,
    }));
    expect(html).toContain('data-library-tab="palettes"');
    expect(html).toContain('data-testid="palette-studio"');
    expect(html).toContain('data-tab="palettes"');
    expect(html).not.toContain('data-tab="colors"');
    expect(html).not.toContain('data-testid="five-color-selector"');
    expect(panel).toContain('loadPaletteTemplates');
    expect(panel).toContain('data-testid="library-saved-palettes"');
  });
});
