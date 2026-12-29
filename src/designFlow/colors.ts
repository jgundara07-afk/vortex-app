// Five-color selector engine: five primary roles, locks, swap, harmony, describe, extract,
// palette search, contrast check and repair, and custom color templates.
import {
  PALETTE_ROLES,
  contrastRatio,
  buildPalettePresets,
  describePaletteText,
  filterPalettePresets,
  hexToRgb,
  normalizeHex,
  repairContrast,
  rgbToHex,
  buildHarmonyVariants,
  type ContrastRepairResult,
  type HarmonyType,
  type PaletteColors,
  type PalettePreset,
  type PaletteRole,
} from '../designLibrary/slice4Palettes.ts';

export type PrimaryRole = 'ground' | 'surface' | 'ink' | 'accent' | 'soft';

export interface RoleInfo {
  role: PrimaryRole;
  label: string;
  job: string;
  previewUse: string;
}

/** Five large fields with plain role names. "line" stays available as a detail role. */
export const PRIMARY_ROLES: RoleInfo[] = [
  { role: 'ground', label: 'Background', job: 'The page behind everything', previewUse: 'Page backdrop and header band' },
  { role: 'surface', label: 'Surface', job: 'Cards, panels and inputs', previewUse: 'Track cards and player panel' },
  { role: 'ink', label: 'Ink', job: 'Main text and headings', previewUse: 'Title, track names and body text' },
  { role: 'accent', label: 'Accent', job: 'The one colour that calls for action', previewUse: 'Play button, selected row and progress' },
  { role: 'soft', label: 'Support', job: 'Quiet second text and helper marks', previewUse: 'Meta text, captions and dividers text' },
];

export const HARMONY_MODES: Array<{ id: HarmonyType; label: string; plain: string }> = [
  { id: 'analogous', label: 'Neighbours', plain: 'Colours next to each other on the colour wheel. Calm and safe.' },
  { id: 'complementary', label: 'Opposites', plain: 'One colour and the colour across the wheel. Strong contrast.' },
  { id: 'split-complementary', label: 'Split opposites', plain: 'One colour and the two beside its opposite. Lively but balanced.' },
  { id: 'triadic', label: 'Three-way', plain: 'Three colours evenly spaced on the wheel. Bold and playful.' },
  { id: 'monochromatic', label: 'One colour family', plain: 'One hue in quieter steps. Very calm.' },
];

export const DEFAULT_FIVE: PaletteColors = {
  ground: '#F4EFE6',
  surface: '#FFFDF8',
  ink: '#2A2520',
  soft: '#6B6058',
  accent: '#3F6B5E',
  line: '#D8D2C6',
};

function hsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255));
}

export function setRoleColor(colors: PaletteColors, role: PrimaryRole | PaletteRole, hex: string, locked: PrimaryRole[]): { colors: PaletteColors; locked: PrimaryRole[] } {
  const clean = normalizeHex(hex);
  if (!clean) return { colors, locked };
  return { colors: { ...colors, [role]: clean }, locked: locked.filter((item) => item !== role) };
}

export function toggleRoleLock(locked: PrimaryRole[], role: PrimaryRole): PrimaryRole[] {
  return locked.includes(role) ? locked.filter((item) => item !== role) : [...locked, role];
}

/** Swap two roles without losing either color. Locks follow the color to its new role. */
export function swapRoleColors(colors: PaletteColors, locked: PrimaryRole[], a: PrimaryRole, b: PrimaryRole): { colors: PaletteColors; locked: PrimaryRole[] } {
  const next = { ...colors, [a]: colors[b], [b]: colors[a] };
  const nextLocked: PrimaryRole[] = [];
  for (const role of PRIMARY_ROLES.map((item) => item.role)) {
    const source = role === a ? b : role === b ? a : role;
    if (locked.includes(source)) nextLocked.push(role);
  }
  return { colors: next, locked: nextLocked };
}

/** Harmony angle from the anchor hue, in degrees. */
function harmonyAngle(mode: HarmonyType): number {
  if (mode === 'complementary') return 180;
  if (mode === 'split-complementary') return 150;
  if (mode === 'triadic') return 120;
  if (mode === 'analogous') return 30;
  return 0;
}

/**
 * Regenerate only the unlocked colors, keeping the harmony and every lock exact.
 * The accent hue rotates by the harmony angle, support follows, and text roles are
 * contrast-repaired against the ground without touching locked roles.
 */
export function regenerateUnlocked(colors: PaletteColors, locked: PrimaryRole[], mode: HarmonyType, seed = 0): { colors: PaletteColors; changed: PrimaryRole[] } {
  const next: PaletteColors = { ...colors };
  const [accentH, accentS, accentL] = hsl(colors.accent);
  const angle = harmonyAngle(mode);
  const jitter = ((seed % 5) - 2) * 6;
  if (!locked.includes('accent')) next.accent = fromHsl(accentH + angle + (angle === 0 ? jitter * 2 : 0), Math.min(0.85, Math.max(0.25, accentS)), Math.min(0.6, Math.max(0.32, accentL)));
  if (!locked.includes('soft')) {
    const [sh, ss, sl] = hsl(colors.soft);
    next.soft = fromHsl(sh + angle * 0.5, Math.min(0.4, Math.max(0.08, ss)), Math.min(0.55, Math.max(0.34, sl)));
  }
  if (!locked.includes('ground') && !locked.includes('surface')) {
    if (mode === 'monochromatic') next.ground = fromHsl(accentH, 0.22, hsl(colors.ground)[2] > 0.6 ? 0.94 : 0.12);
  }
  const lockedForRepair = locked as PaletteRole[];
  const repaired = repairContrast(next, lockedForRepair);
  const changed = PRIMARY_ROLES.map((item) => item.role).filter((role) => repaired.colors[role] !== colors[role]);
  return { colors: repaired.colors, changed };
}

/** Randomize a harmonious five-color scheme while preserving locks and repair rules. */
export function randomizeHarmony(colors: PaletteColors, locked: PrimaryRole[], mode: HarmonyType, rngSeed: number): { colors: PaletteColors; changed: PrimaryRole[] } {
  const seed = Math.abs(Math.floor(rngSeed));
  const baseHue = (seed * 137.508) % 360;
  const next: PaletteColors = { ...colors };
  const dark = hsl(locked.includes('ground') ? colors.ground : colors.ground)[2] < 0.5;
  if (!locked.includes('ground')) next.ground = fromHsl(baseHue, 0.18 + (seed % 3) * 0.04, dark ? 0.11 : 0.95);
  if (!locked.includes('surface')) next.surface = fromHsl(baseHue, 0.14, dark ? 0.16 : 0.99);
  if (!locked.includes('ink')) next.ink = fromHsl(baseHue, 0.16, dark ? 0.94 : 0.13);
  if (!locked.includes('soft')) next.soft = fromHsl(baseHue + 20, 0.14, dark ? 0.7 : 0.36);
  if (!locked.includes('accent')) {
    const angle = harmonyAngle(mode);
    next.accent = fromHsl(baseHue + (angle || 24), 0.55, dark ? 0.62 : 0.4);
  }
  if (!(locked as string[]).includes('line')) next.line = fromHsl(baseHue, 0.12, dark ? 0.3 : 0.82);
  const repaired = repairContrast(next, locked as PaletteRole[]);
  const changed = PRIMARY_ROLES.map((item) => item.role).filter((role) => repaired.colors[role] !== colors[role]);
  return { colors: repaired.colors, changed };
}

/** Apply one of the existing harmony variants (keeps locked roles exact). */
export function applyHarmonyVariant(colors: PaletteColors, locked: PrimaryRole[], mode: HarmonyType): { colors: PaletteColors; changed: PrimaryRole[] } {
  const variant = buildHarmonyVariants(colors, locked as PaletteRole[]).find((item) => item.id === mode);
  if (!variant) return { colors, changed: [] };
  const changed = PRIMARY_ROLES.map((item) => item.role).filter((role) => variant.colors[role] !== colors[role]);
  return { colors: variant.colors, changed };
}

/** Turn words into a complete five-color scheme. Assumptions are labelled in the note. */
export function describeColors(text: string, base: PaletteColors): { colors: PaletteColors; label: string; matched: string[] } {
  const result = describePaletteText(text, base);
  return { colors: result.repair.colors, label: result.label, matched: result.matchedWords };
}

/**
 * Extract five roles from a real reference image. Colors come from the palette extracted on
 * disk from actual image pixels and recorded with the reference; roles are mapped and then
 * contrast-checked. No pixel is invented and no image is fetched.
 */
export function extractColorsFromReference(palette: { ground: string; ink: string; soft: string; accent: string; line: string }): { colors: PaletteColors; note: string } {
  return extractColorsFromHexes([palette.ground, palette.ink, palette.soft, palette.accent, palette.line]);
}

/** Sort extracted hexes by luminance into ground, surface, ink, support, accent, line. */
export function extractColorsFromHexes(hexes: string[]): { colors: PaletteColors; note: string } {
  const clean = hexes.map((hex) => normalizeHex(hex)).filter((hex): hex is string => Boolean(hex));
  if (clean.length < 2) return { colors: DEFAULT_FIVE, note: 'Not enough colour data in this image; the current scheme stays.' };
  const withLum = clean.map((hex) => {
    const [r, g, b] = hexToRgb(hex);
    return { hex, lum: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 };
  }).sort((a, b) => b.lum - a.lum);
  const ground = withLum[0].hex;
  const surface = rgbToHex(
    Math.min(255, Math.round(lerp(hexToRgb(ground)[0], 255, 0.7))),
    Math.min(255, Math.round(lerp(hexToRgb(ground)[1], 255, 0.7))),
    Math.min(255, Math.round(lerp(hexToRgb(ground)[2], 255, 0.7))),
  );
  const ink = withLum[withLum.length - 1].hex;
  const middle = withLum.slice(1, Math.max(2, withLum.length - 1));
  const accent = middle.length ? middle.reduce((a, b) => {
    const [ar, ag, ab] = hexToRgb(a.hex);
    const [br, bg, bb] = hexToRgb(b.hex);
    const sat = (c: [number, number, number]) => (Math.max(...c) - Math.min(...c)) / 255;
    return sat([br, bg, bb]) > sat([ar, ag, ab]) ? b : a;
  }).hex : withLum[Math.max(0, withLum.length - 2)].hex;
  const soft = middle.find((item) => item.hex !== accent)?.hex ?? ink;
  const colors: PaletteColors = { ground, surface, ink, soft, accent, line: withLum[Math.min(1, withLum.length - 1)].hex };
  const repair = repairContrast(colors, []);
  return { colors: repair.colors, note: `Extracted from real image pixels (${clean.length} recorded colours). Roles mapped and contrast-checked.` };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Search the palette repository and apply a full scheme. */
export function searchPaletteRepository(query: string, family?: string): PalettePreset[] {
  return filterPalettePresets({ query: query.trim() || undefined, family: family || undefined }).slice(0, 12);
}

export function paletteFamiliesList(): string[] {
  return [...new Set(buildPalettePresets().map((preset) => preset.family).filter(Boolean))];
}

/** Contrast results on the five roles with repair suggestions. */
export function contrastReport(colors: PaletteColors, locked: PrimaryRole[]): ContrastRepairResult {
  return repairContrast(colors, locked as PaletteRole[]);
}

/** Readable contrast ratios for the five roles as shown in the preview. */
export function previewContrast(colors: PaletteColors): Array<{ label: string; ratio: number; pass: boolean; min: number }> {
  const report = repairContrast(colors, []);
  const wanted: Array<[string, string]> = [['Ink on background', 'ink-ground'], ['Ink on surface', 'ink-surface'], ['Support on surface', 'soft-surface'], ['Accent mark on background', 'accent-ground']];
  const rows = wanted.map(([label, id]) => {
    const pair = report.before.find((item) => item.id === id);
    return { label, ratio: pair?.ratio ?? 0, pass: pair?.pass ?? true, min: pair?.min ?? 4.5 };
  });
  const buttonRatio = Math.round(contrastRatio(bestOnAccent(colors), colors.accent) * 100) / 100;
  rows.push({ label: 'Button label on accent', ratio: buttonRatio, pass: buttonRatio >= 4.5, min: 4.5 });
  return rows;
}

/** True when a chosen accent cannot carry readable text on the surface. */
export function accentTextRisk(colors: PaletteColors): { risky: boolean; ratio: number; plain: string } {
  const ratio = Math.round(contrastRatio(bestOnAccent(colors), colors.accent) * 100) / 100;
  const risky = ratio < 4.5;
  return {
    risky,
    ratio,
    plain: risky
      ? `Accent text is hard to read (${ratio.toFixed(2)}:1). Fix it by darkening the accent, putting text in Ink instead, or keeping Accent for large shapes only.`
      : `Text on the accent passes at ${ratio.toFixed(2)}:1.`,
  };
}

/** Pick a button label colour that reads on the accent: ink, ground, black or white, whichever contrasts most. */
export function bestOnAccent(colors: PaletteColors): string {
  const candidates = [colors.ink, colors.ground, '#111111', '#FFFFFF'];
  return candidates.reduce((best, candidate) => (contrastRatio(candidate, colors.accent) > contrastRatio(best, colors.accent) ? candidate : best), colors.ink);
}

export { PALETTE_ROLES };
