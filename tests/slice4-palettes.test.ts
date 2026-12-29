// Slice 4 palette studio contracts. Core module was written before this file; integration/UI contracts below are failing first.
// Built from Vortex rules. No model lane ran.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCountManifest, compileFlow } from '../src/compiler/index.ts';
import {
  PALETTE_ROLES,
  assignPaletteRole,
  buildHarmonyVariants,
  buildPaletteOptions,
  buildPalettePresets,
  colorsFromPaletteState,
  contrastRatio,
  customAnchorsPalette,
  describePaletteText,
  exportPaletteTokens,
  extractPalette,
  filterPalettePresets,
  limitedPaletteMode,
  mixPalettes,
  paletteContrastPairs,
  paletteStateFromColors,
  repairContrast,
  togglePaletteLock,
} from '../src/designLibrary/slice4Palettes.ts';

const root = join(import.meta.dirname, '..');
const barberInput = (extra: Record<string, unknown> = {}) => {
  const answers = {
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
  return { idea: answers.idea, answers, ...extra };
};

describe('Slice 4 / D2-09 palette studio contracts', () => {
  it('has 100 quality-gated palette presets with search, filters, contrast checks and manifest truth', () => {
    const presets = buildPalettePresets();
    expect(presets).toHaveLength(100);
    expect(new Set(presets.map((p) => p.id)).size).toBe(100);
    expect(new Set(presets.map((p) => p.name)).size).toBe(100);
    expect(new Set(presets.map((p) => p.distinctTrait)).size).toBe(100);
    expect(new Set(presets.map((p) => p.family)).size).toBeGreaterThanOrEqual(10);
    expect(presets.some((p) => p.lightness === 'dark')).toBe(true);
    expect(presets.some((p) => p.lightness === 'light')).toBe(true);
    expect(presets.some((p) => p.limited)).toBe(true);
    for (const preset of presets) {
      for (const role of PALETTE_ROLES) expect(preset.colors[role], `${preset.id} ${role}`).toMatch(/^#[0-9A-F]{6}$/);
      expect(contrastRatio(preset.colors.ink, preset.colors.ground), `${preset.id} ink/ground`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.colors.ink, preset.colors.surface), `${preset.id} ink/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.colors.soft, preset.colors.surface), `${preset.id} soft/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.colors.accent, preset.colors.ground), `${preset.id} accent/ground`).toBeGreaterThanOrEqual(3);
      expect(paletteContrastPairs(preset.colors).every((pair) => pair.pass), `${preset.id} contrast pairs`).toBe(true);
    }
    expect(filterPalettePresets({ query: 'brass' }).some((p) => p.name === 'Brass & Ink')).toBe(true);
    expect(filterPalettePresets({ family: 'Midnight Glass' }).every((p) => p.family === 'Midnight Glass')).toBe(true);
    expect(filterPalettePresets({ lightness: 'dark' }).every((p) => p.lightness === 'dark')).toBe(true);
    expect(filterPalettePresets({ temperature: 'warm' }).every((p) => p.temperature === 'warm')).toBe(true);
    expect(filterPalettePresets({ harmony: 'triadic' }).every((p) => p.harmony === 'triadic')).toBe(true);
    expect(filterPalettePresets({ limited: true }).every((p) => p.limited)).toBe(true);
    expect(filterPalettePresets({ query: '#B42318' }).length).toBeGreaterThan(0);
    const options = buildPaletteOptions();
    expect(options).toHaveLength(100);
    expect(options.every((option) => option.category === 'palettes' && option.preview.kind === 'procedural' && option.preview.archetype === 'booking-flow' && option.tokens.length >= 6)).toBe(true);
    const manifest = buildCountManifest();
    const palettes = manifest.categories.find((category) => category.id === 'palettes')!;
    expect(palettes.qualityGated).toBe(100);
    expect(palettes.current).toBeGreaterThanOrEqual(100);
    expect(palettes.pilot).toBe(100);
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    expect(manifest.summary.currentTotal).toBe(604);
  });

  it('supports custom anchors, describe, extract and mix modes with honest input handling', () => {
    const base = buildPalettePresets()[0].colors;
    const anchors = customAnchorsPalette({ ground: '#FFFFFF', ink: '#111111', accent: '#B42318' }, base);
    expect(anchors.colors.ground).toBe('#FFFFFF');
    expect(anchors.colors.ink).toBe('#111111');
    expect(anchors.colors.accent).toBe('#B42318');
    expect(anchors.repair.ok).toBe(true);
    expect(anchors.errors).toEqual([]);
    const invalid = customAnchorsPalette({ accent: 'not-a-hex' }, base);
    expect(invalid.colors.accent).toBe(base.accent);
    expect(invalid.errors.join(' ')).toMatch(/hex/i);
    const described = describePaletteText('warm paper with a deep red stamp and black ink');
    expect(described.matchedWords).toEqual(['deep red', 'paper', 'black']);
    expect(described.colors.ink).toBe('#121212');
    expect(described.colors.ground).toBe('#FAF8F2');
    expect(described.colors.accent).toBe('#6E1111');
    expect(contrastRatio(described.colors.ink, described.colors.ground)).toBeGreaterThanOrEqual(4.5);
    const noWords = describePaletteText('quiet confidence');
    expect(noWords.label).toMatch(/no colour words matched/i);
    const pixels = [250, 248, 242, 255, 250, 248, 242, 255, 20, 20, 20, 255, 20, 20, 20, 255, 190, 30, 30, 255, 245, 240, 230, 255, 0, 0, 0, 0];
    const extracted = extractPalette(pixels, 'swatch.png');
    expect(extracted.clusters).toBeGreaterThan(0);
    expect(contrastRatio(extracted.colors.ink, extracted.colors.ground)).toBeGreaterThanOrEqual(4.5);
    expect(extracted.colors.accent).toMatch(/^#[0-9A-F]{6}$/);
    const empty = extractPalette([], 'empty.png');
    expect(empty.clusters).toBe(0);
    expect(empty.label).toMatch(/no opaque pixels/i);
    const firstPreset = buildPalettePresets()[0];
    const second = buildPalettePresets().find((preset) => preset.id !== firstPreset.id && preset.lightness === firstPreset.lightness && preset.temperature === firstPreset.temperature)!;
    const mixed = mixPalettes(base, second.colors, 0.5, ['accent']);
    expect(mixed.colors.accent).toBe(base.accent);
    expect(mixed.colors.ground).toBe(mixExpected(base.ground, second.colors.ground, 0.5));
    expect(mixed.repair.lockedRoles).toContain('accent');
    expect(mixed.label).toMatch(/mixed/i);
  });

  it('builds harmony variants and preserves locked colours during variant generation', () => {
    const base = buildPalettePresets()[0];
    const variants = buildHarmonyVariants(base.colors);
    expect(variants.map((v) => v.id)).toEqual(['analogous', 'complementary', 'split-complementary', 'triadic', 'monochromatic']);
    expect(variants.every((v) => v.contrastOk && v.colors.ground === base.colors.ground && v.colors.ink === base.colors.ink)).toBe(true);
    expect(variants.some((v) => v.colors.accent !== base.colors.accent)).toBe(true);
    expect(new Set(variants.map((v) => v.colors.accent)).size).toBeGreaterThanOrEqual(4);
    const locked = buildHarmonyVariants(base.colors, ['accent', 'ground']);
    expect(locked.every((v) => v.colors.accent === base.colors.accent && v.colors.ground === base.colors.ground && v.lockedPreserved)).toBe(true);
  });

  it('repairs contrast without ever silently changing locked colours and reports unrepaired locked pairs', () => {
    const bad = { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#D8D2C6', soft: '#E0D8CC', accent: '#F1E5D0', line: '#DDD5C8' };
    const free = repairContrast(bad, []);
    expect(free.ok).toBe(true);
    expect(free.changedRoles.length).toBeGreaterThan(0);
    expect(free.after.every((pair) => pair.pass)).toBe(true);
    const lockedGroundInk = repairContrast(bad, ['ground', 'ink']);
    expect(lockedGroundInk.colors.ground).toBe(bad.ground);
    expect(lockedGroundInk.colors.ink).toBe(bad.ink);
    expect(lockedGroundInk.unrepaired.some((item) => item.pair === 'ink on ground')).toBe(true);
    expect(lockedGroundInk.ok).toBe(false);
    expect(lockedGroundInk.message).toMatch(/never changed locked roles|locked/i);
    const lockedGround = repairContrast(bad, ['ground']);
    expect(lockedGround.colors.ground).toBe(bad.ground);
    expect(lockedGround.colors.ink).not.toBe(bad.ink);
    expect(lockedGround.ok).toBe(true);
    const lockedAccent = repairContrast({ ...bad, accent: '#EDE3D0' }, ['accent', 'ground']);
    expect(lockedAccent.colors.accent).toBe('#EDE3D0');
    expect(lockedAccent.colors.ground).toBe(bad.ground);
    expect(lockedAccent.unrepaired.some((item) => item.pair === 'accent on ground')).toBe(true);
    for (const role of ['ground', 'ink'] as const) expect(lockedGroundInk.colors[role]).toBe(bad[role]);
    expect(lockedAccent.colors.accent).toBe('#EDE3D0');
    // Regression: ink+accent locked used to report ok:true while a final pair still failed.
    const light = buildPalettePresets().find((preset) => preset.lightness === 'light')!;
    const inkAndAccentLocked = repairContrast({ ...light.colors, ink: '#D8D2C6' }, ['ink', 'accent']);
    expect(inkAndAccentLocked.ok).toBe(false);
    expect(inkAndAccentLocked.colors.ink).toBe('#D8D2C6');
    expect(inkAndAccentLocked.colors.accent).toBe(light.colors.accent);
    expect(inkAndAccentLocked.after.some((pair) => !pair.pass)).toBe(true);
    expect(inkAndAccentLocked.unrepaired.length).toBe(inkAndAccentLocked.after.filter((pair) => !pair.pass).length);
    // Invariant fuzz: ok always equals final revalidation, and locked roles never move.
    const lockCombos: Array<Array<'ground' | 'surface' | 'ink' | 'soft' | 'accent' | 'line'>> = [
      ['ink', 'accent'], ['ink', 'soft'], ['surface', 'accent'], ['ground', 'soft'], ['ground', 'ink', 'accent'],
    ];
    for (const preset of buildPalettePresets()) {
      for (const locks of lockCombos) {
        const mutated = { ...preset.colors };
        const target = (['ink', 'soft', 'accent'] as const).find((role) => !locks.includes(role)) ?? 'line';
        mutated[target] = '#8A8A8A';
        const result = repairContrast(mutated, locks);
        expect(result.ok, `${preset.id} ${locks.join('+')}`).toBe(result.after.every((pair) => pair.pass));
        expect(result.unrepaired.length).toBe(result.after.filter((pair) => !pair.pass).length);
        for (const role of locks) expect(result.colors[role], `${preset.id} ${locks.join('+')} ${role}`).toBe(mutated[role]);
      }
    }
  });

  it('assigns roles, locks colours, exports CSS/JSON/Tailwind tokens and supports limited palette mode', () => {
    const preset = buildPalettePresets()[1];
    let state = paletteStateFromColors(preset.colors, 'preset');
    state = assignPaletteRole(state, 'accent', '#0e7490');
    expect(state.accent.hex).toBe('#0E7490');
    expect(state.accent.source).toBe('role-assigned');
    const invalid = assignPaletteRole(state, 'accent', 'nope');
    expect(invalid).toBe(state);
    expect(togglePaletteLock(state, 'ground').ground.locked).toBe(true);
    expect(colorsFromPaletteState(state).accent).toBe('#0E7490');
    const css = exportPaletteTokens(preset.colors, 'css');
    expect(css).toContain(':root');
    for (const role of PALETTE_ROLES) expect(css).toContain(`--color-${role}: ${preset.colors[role]};`);
    const json = JSON.parse(exportPaletteTokens(preset.colors, 'json'));
    expect(json.colors).toEqual(preset.colors);
    expect(json.roles.ground.variable).toBe('--color-ground');
    expect(json.contrast.length).toBeGreaterThanOrEqual(4);
    expect(exportPaletteTokens(preset.colors, 'tailwind')).toContain('theme: { extend: { colors } }');
    const limited = limitedPaletteMode(preset.colors, 3, []);
    expect(limited.ok).toBe(true);
    expect(new Set(Object.values(limited.colors)).size).toBeLessThanOrEqual(3);
    expect(limited.lockedPreserved).toBe(true);
    const lockedOk = limitedPaletteMode(preset.colors, 3, ['accent', 'ground']);
    expect(lockedOk.ok).toBe(true);
    expect(lockedOk.colors.accent).toBe(preset.colors.accent);
    expect(lockedOk.colors.ground).toBe(preset.colors.ground);
    const impossible = limitedPaletteMode(preset.colors, 2, ['ground', 'ink', 'accent']);
    expect(impossible.ok).toBe(false);
    expect(impossible.colors).toEqual(preset.colors);
    expect(impossible.message).toMatch(/above the 2-colour limit|nothing was changed/i);
    expect(impossible.lockedPreserved).toBe(true);
  });

  it('compiles a chosen preset or custom palette into DesignGraph tokens, provenance, contrast and prompt without changing locked colours', () => {
    const presets = buildPalettePresets();
    const preset = presets[12];
    const { graph } = compileFlow(barberInput({ palettePresetId: preset.id, paletteStudioMode: 'preset' }));
    const token = (name: string) => graph.design.tokens.find((item) => item.name === name)?.hex;
    for (const role of PALETTE_ROLES) expect(token(role), `preset ${role}`).toBe(preset.colors[role]);
    expect(graph.design.paletteName).toBe(preset.name);
    expect(graph.design.paletteMode).toBe('preset');
    const prov = graph.design.paletteProvenance ?? [];
    expect(prov.length).toBe(graph.design.tokens.length);
    expect(prov.every((p) => p.provenance === 'explicit' && p.source.includes(preset.id))).toBe(true);
    expect(graph.design.contrastPairs.every((pair) => !/fail/i.test(pair.ratio))).toBe(true);
    expect(graph.outputs.promptMd).toContain(preset.name);
    expect(graph.outputs.promptMd).toContain(preset.colors.ground);
    expect(graph.outputs.promptMd).toContain(preset.colors.accent);
    const lockedColors = { ...preset.colors, accent: '#0E7490' };
    const custom = compileFlow(barberInput({ paletteColors: lockedColors, paletteStudioLabel: 'My locked palette', paletteStudioMode: 'custom', paletteLockedRoles: ['ground', 'accent'], paletteHarmony: 'analogous', paletteLimited: true }));
    const ctoken = (name: string) => custom.graph.design.tokens.find((item) => item.name === name)?.hex;
    expect(ctoken('ground')).toBe(lockedColors.ground);
    expect(ctoken('accent')).toBe(lockedColors.accent);
    expect(custom.graph.design.paletteName).toBe('My locked palette');
    expect(custom.graph.design.paletteMode).toBe('custom');
    expect(custom.graph.design.paletteStudio?.lockedRoles).toEqual(['ground', 'accent']);
    expect(custom.graph.design.paletteStudio?.harmony).toBe('analogous');
    expect(custom.graph.design.paletteStudio?.limited).toBe(true);
    expect(custom.graph.outputs.promptMd).toContain('My locked palette');
    expect(custom.graph.outputs.promptMd).toMatch(/locked roles.*ground.*accent/i);
    // Limited mode is enforced at compile time, not only recorded as metadata.
    const limitedCompile = compileFlow(barberInput({ palettePresetId: preset.id, paletteLimited: true }));
    expect(limitedCompile.graph.design.paletteStudio?.limited).toBe(true);
    expect(new Set(limitedCompile.graph.design.tokens.map((token) => token.hex)).size).toBeLessThanOrEqual(3);
    const impossible = compileFlow(barberInput({
      paletteColors: { ground: '#F5EDE6', surface: '#FBF7F4', ink: '#1F1B16', soft: '#756F69', accent: '#0E7490', line: '#CEC7C1' },
      paletteStudioLabel: 'Four locked roles',
      paletteLimited: true,
      paletteLockedRoles: ['ground', 'surface', 'ink', 'accent'],
    }));
    expect(impossible.graph.design.paletteStudio?.limited).toBe(false);
    expect(impossible.graph.design.paletteStudio?.limitNote).toMatch(/above the 3-colour limit|nothing was changed/i);
    expect(impossible.graph.design.tokens.find((token) => token.name === 'ground')?.hex).toBe('#F5EDE6');
    expect(impossible.graph.design.tokens.find((token) => token.name === 'accent')?.hex).toBe('#0E7490');
    const defaults = compileFlow(barberInput());
    expect(defaults.graph.design.tokens.find((item) => item.name === 'ground')?.hex).not.toBe(preset.colors.ground);
  });

  it('ships palette UI hooks for search, filters, swatches on the booking surface, anchors, describe/extract/mix, harmony, lock-safe repair, roles, export and limited mode', () => {
    const source = readFileSync(join(root, 'src/v2/PaletteStudioPanel.tsx'), 'utf8');
    for (const hook of [
      'data-testid="palette-studio"',
      'data-testid="palette-search"',
      'data-testid="palette-family"',
      'data-testid="palette-lightness"',
      'data-testid="palette-temperature"',
      'data-testid="palette-harmony-filter"',
      'data-testid="palette-surface"',
      'palette-anchor-',
      'data-testid="palette-mode-describe"',
      'data-testid="palette-mode-extract"',
      'data-testid="palette-mode-mix"',
      'data-testid="palette-harmony"',
      'data-testid="palette-repair"',
      'data-testid="palette-zero-lock"',
      'data-testid="palette-limited"',
      'data-testid="palette-export-css"',
      'data-testid="palette-export-json"',
      'data-testid="palette-apply"',
    ]) {
      expect(source, hook).toContain(hook);
    }
    const panel = readFileSync(join(root, 'src/v2/DesignLibraryPanel.tsx'), 'utf8');
    // Delta follow-up: the library now renders the shared five-color selector instead of the old palette tab.
    expect(panel).toContain('ColorStudio');
    expect(panel).not.toContain('PaletteStudioPanel');
    expect(panel).not.toMatch(/\btab === 'palettes'/);
    const app = readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8');
    expect(app).toMatch(/palettePresetId|studioPalette/);
    // UI anchors must derive from edited/locked roles only and describe/extract must preserve locks.
    expect(source).toContain('editedAnchors');
    expect(source).toContain('Derived remaining roles from');
    expect(source).toContain('preserveLocks');
    expect(source).toContain('function leaveLimited');
    expect(source).toContain('snapshot ?? current');
  });
});

function mixExpected(a: string, b: string, t: number): string {
  const toRgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const A = toRgb(a); const B = toRgb(b);
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
  return `#${to(A[0] + (B[0] - A[0]) * t)}${to(A[1] + (B[1] - A[1]) * t)}${to(A[2] + (B[2] - A[2]) * t)}`;
}
