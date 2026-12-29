// Slice 4 palette studio: 100 authored presets, search, custom anchors, describe/extract/mix,
// harmony variants, contrast repair that never changes locked colours, role assignment, token export, limited mode.
// Built from Vortex rules. No model lane ran.
import type { DesignOption, OptionCompatibility } from './schema.ts';
import { PALETTE_PRESETS_DATA } from './paletteData.generated.ts';

export const PALETTE_ROLES = ['ground', 'surface', 'ink', 'soft', 'accent', 'line'] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export type PaletteColors = Record<PaletteRole, string>;
export type HarmonyType = 'analogous' | 'complementary' | 'split-complementary' | 'triadic' | 'monochromatic';
export type PaletteMode = 'preset' | 'custom' | 'custom-anchors' | 'describe' | 'extract' | 'mix' | 'harmony' | 'limited';

export interface PalettePreset {
  id: string;
  name: string;
  family: string;
  mood: string;
  description: string;
  temperature: 'warm' | 'cool' | 'neutral';
  lightness: 'light' | 'dark';
  contrast: 'low' | 'medium' | 'high';
  colorfulness: 'muted' | 'balanced' | 'limited' | 'vivid';
  harmony: HarmonyType;
  limited: boolean;
  tags: string[];
  colors: PaletteColors;
  rights: string;
  distinctTrait: string;
  tokenSource: string;
}

export interface PaletteRoleState {
  hex: string;
  locked: boolean;
  source: string;
}
export type PaletteState = Record<PaletteRole, PaletteRoleState>;

export interface PaletteContrastPair {
  id: string;
  label: string;
  fg: PaletteRole;
  bg: PaletteRole;
  ratio: number;
  min: number;
  pass: boolean;
}

export interface ContrastRepairResult {
  colors: PaletteColors;
  lockedRoles: PaletteRole[];
  changedRoles: PaletteRole[];
  unrepaired: Array<{ pair: string; ratio: number; min: number; reason: string }>;
  before: PaletteContrastPair[];
  after: PaletteContrastPair[];
  ok: boolean;
  message: string;
}

export interface HarmonyVariant {
  id: HarmonyType;
  label: string;
  colors: PaletteColors;
  changedRoles: PaletteRole[];
  lockedPreserved: boolean;
  contrastOk: boolean;
}

export interface MixResult {
  colors: PaletteColors;
  ratio: number;
  label: string;
  repair: ContrastRepairResult;
}

export interface CustomAnchorsResult {
  colors: PaletteColors;
  lockedRoles: PaletteRole[];
  errors: string[];
  repair: ContrastRepairResult;
}

export interface DescribeResult {
  colors: PaletteColors;
  label: string;
  matchedWords: string[];
  repair: ContrastRepairResult;
}

export interface ExtractResult {
  colors: PaletteColors;
  clusters: number;
  label: string;
  repair: ContrastRepairResult;
}

export interface LimitedPaletteResult {
  ok: boolean;
  colors: PaletteColors;
  distinctHexes: string[];
  maxColors: number;
  lockedPreserved: boolean;
  message: string;
  repair: ContrastRepairResult;
}

export interface PaletteFilters {
  query?: string;
  family?: string;
  temperature?: string;
  lightness?: string;
  harmony?: string;
  limited?: boolean;
  minContrast?: number;
}

/* ---------- colour math ---------- */
export function hexToRgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex)?.slice(1) ?? '000000';
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}
export function normalizeHex(value: string): string | null {
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec((value ?? '').trim());
  if (!match) return null;
  const raw = match[1].length === 3 ? match[1].split('').map((c) => c + c).join('') : match[1];
  return `#${raw.toUpperCase()}`;
}
export function mixHex(a: string, b: string, ratio: number): string {
  const t = Math.max(0, Math.min(1, ratio));
  const A = hexToRgb(a); const B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((v) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a); const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function hslOf(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const l = (max + min) / 2; const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, s, l];
}
function fromHsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360; const sat = Math.max(0, Math.min(1, s)); const lig = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * lig - 1)) * sat; const x = c * (1 - Math.abs(((hue / 60) % 2) - 1)); const m = lig - c / 2;
  let r = 0; let g = 0; let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0]; else if (hue < 120) [r, g, b] = [x, c, 0]; else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c]; else if (hue < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
function saturationOf(hex: string): number { return hslOf(hex)[1]; }
export function colorSaturation(hex: string): number { return saturationOf(hex); }
function adjustForContrast(fg: string, bg: string, min: number): string {
  if (contrastRatio(fg, bg) >= min) return fg;
  const targets = relativeLuminance(bg) > 0.45 ? ['#000000', '#FFFFFF'] : ['#FFFFFF', '#000000'];
  let best = fg; let bestRatio = contrastRatio(fg, bg);
  for (const target of targets) {
    for (let step = 1; step <= 100; step += 1) {
      const candidate = mixHex(fg, target, step / 100);
      const ratio = contrastRatio(candidate, bg);
      if (ratio > bestRatio) { best = candidate; bestRatio = ratio; }
      if (ratio >= min + 0.03) return candidate;
    }
  }
  return best;
}

/* ---------- presets ---------- */
function presetLuminance(preset: PalettePreset): number {
  const hex = preset.colors.ground.replace('#', '');
  return (parseInt(hex.slice(0, 2), 16) + parseInt(hex.slice(2, 4), 16) + parseInt(hex.slice(4, 6), 16)) / 3;
}

/** Interleave families and alternate light/dark so the first grid screen shows range, not one warm-paper family. */
export function interleavePalettePresets(presets: PalettePreset[]): PalettePreset[] {
  const byFamily = new Map<string, PalettePreset[]>();
  for (const preset of presets) byFamily.set(preset.family, [...(byFamily.get(preset.family) ?? []), preset]);
  const queues = [...byFamily.entries()].map(([family, list]) => {
    const light = list.filter((p) => presetLuminance(p) >= 128).sort((a, b) => presetLuminance(b) - presetLuminance(a));
    const dark = list.filter((p) => presetLuminance(p) < 128).sort((a, b) => presetLuminance(a) - presetLuminance(b));
    const mixed: PalettePreset[] = [];
    for (let i = 0; i < Math.max(light.length, dark.length); i += 1) {
      if (light[i]) mixed.push(light[i]);
      if (dark[i]) mixed.push(dark[i]);
    }
    return { family, list: mixed };
  });
  const out: PalettePreset[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const queue of queues) {
      const next = queue.list.shift();
      if (next) { out.push(next); added = true; }
    }
  }
  return out;
}

export function buildPalettePresets(): PalettePreset[] {
  return interleavePalettePresets(PALETTE_PRESETS_DATA);
}
export function palettePresetById(id: string): PalettePreset | undefined {
  return PALETTE_PRESETS_DATA.find((preset) => preset.id === id);
}
export function filterPalettePresets(filters: PaletteFilters = {}): PalettePreset[] {
  const query = (filters.query ?? '').trim().toLowerCase();
  return interleavePalettePresets(PALETTE_PRESETS_DATA.filter((preset) => {
    if (filters.family && preset.family !== filters.family) return false;
    if (filters.temperature && preset.temperature !== filters.temperature) return false;
    if (filters.lightness && preset.lightness !== filters.lightness) return false;
    if (filters.harmony && preset.harmony !== filters.harmony) return false;
    if (filters.limited !== undefined && preset.limited !== filters.limited) return false;
    if (filters.minContrast !== undefined && contrastRatio(preset.colors.ink, preset.colors.ground) < filters.minContrast) return false;
    if (!query) return true;
    const haystack = [preset.name, preset.family, preset.mood, preset.harmony, preset.temperature, preset.lightness, preset.tags.join(' '), ...Object.values(preset.colors)].join(' ').toLowerCase();
    return query.split(/\s+/).every((word) => haystack.includes(word));
  }));
}
export function paletteFamilies(): string[] {
  return [...new Set(PALETTE_PRESETS_DATA.map((preset) => preset.family))];
}

/* ---------- role state, assignment and locks ---------- */
export function paletteStateFromColors(colors: PaletteColors, source = 'preset', lockedRoles: PaletteRole[] = []): PaletteState {
  const out = {} as PaletteState;
  for (const role of PALETTE_ROLES) {
    out[role] = { hex: normalizeHex(colors[role]) ?? '#000000', locked: lockedRoles.includes(role), source };
  }
  return out;
}
export function colorsFromPaletteState(state: PaletteState): PaletteColors {
  const out = {} as PaletteColors;
  for (const role of PALETTE_ROLES) out[role] = normalizeHex(state[role].hex) ?? '#000000';
  return out;
}
export function assignPaletteRole(state: PaletteState, role: PaletteRole, hex: string, locked?: boolean): PaletteState {
  const normalized = normalizeHex(hex);
  if (!normalized) return state;
  return {
    ...state,
    [role]: { ...state[role], hex: normalized, locked: locked ?? state[role].locked, source: state[role].source === 'preset' ? 'role-assigned' : state[role].source },
  };
}
export function togglePaletteLock(state: PaletteState, role: PaletteRole): PaletteState {
  return { ...state, [role]: { ...state[role], locked: !state[role].locked } };
}
export function lockedRolesOf(state: PaletteState): PaletteRole[] {
  return PALETTE_ROLES.filter((role) => state[role].locked);
}

/* ---------- contrast pairs and repair ---------- */
export function paletteContrastPairs(colors: PaletteColors): PaletteContrastPair[] {
  const checks: Array<[string, string, PaletteRole, PaletteRole, number]> = [
    ['ink-ground', 'Ink text on ground (body)', 'ink', 'ground', 4.5],
    ['ink-surface', 'Ink text on surface (panels)', 'ink', 'surface', 4.5],
    ['soft-surface', 'Soft secondary text on surface', 'soft', 'surface', 4.5],
    ['accent-ground', 'Accent label and focus ring on ground', 'accent', 'ground', 3],
  ];
  return checks.map(([id, label, fg, bg, min]) => {
    const ratio = contrastRatio(colors[fg], colors[bg]);
    return { id, label, fg, bg, ratio: Math.round(ratio * 100) / 100, min, pass: ratio >= min };
  });
}

/**
 * Repairs failing contrast pairs. Locked roles are never changed.
 * If a failing pair has both roles locked, it is reported in `unrepaired` and left exactly as supplied.
 */
export function repairContrast(colors: PaletteColors, lockedRoles: PaletteRole[] = []): ContrastRepairResult {
  const locked = [...new Set(lockedRoles)];
  const next: PaletteColors = { ...colors };
  const before = paletteContrastPairs(colors);
  const changed = new Set<PaletteRole>();
  const unrepaired: ContrastRepairResult['unrepaired'] = [];
  const checks: Array<[PaletteRole, PaletteRole, number]> = [
    ['ink', 'ground', 4.5],
    ['ink', 'surface', 4.5],
    ['soft', 'surface', 4.5],
    ['accent', 'ground', 3],
  ];
  // Iterate until a full pass makes no change. A later adjustment (for example ground for accent or ink)
  // can break an earlier pair, so success is derived only from a final revalidation of all pairs.
  for (let pass = 0; pass < 8; pass += 1) {
    let failing = 0;
    let progressed = false;
    for (const [fg, bg, min] of checks) {
      if (contrastRatio(next[fg], next[bg]) >= min) continue;
      failing += 1;
      if (!locked.includes(fg)) {
        const adjusted = adjustForContrast(next[fg], next[bg], min);
        if (adjusted !== next[fg]) { next[fg] = adjusted; changed.add(fg); progressed = true; }
      }
      if (contrastRatio(next[fg], next[bg]) < min && !locked.includes(bg)) {
        const adjusted = adjustForContrast(next[bg], next[fg], min);
        if (adjusted !== next[bg]) { next[bg] = adjusted; changed.add(bg); progressed = true; }
      }
    }
    if (failing === 0 || !progressed) break;
  }
  const lockedPreserved = locked.every((role) => next[role] === colors[role]);
  const after = paletteContrastPairs(next);
  for (const pair of after) {
    if (pair.pass) continue;
    unrepaired.push({
      pair: `${pair.fg} on ${pair.bg}`,
      ratio: pair.ratio,
      min: pair.min,
      reason: locked.includes(pair.fg) && locked.includes(pair.bg)
        ? `Both ${pair.fg} and ${pair.bg} are locked; contrast stays ${pair.ratio.toFixed(2)}:1 below ${pair.min}:1. Unlock one role to repair.`
        : `Could not reach ${pair.min}:1 without a larger change; contrast is ${pair.ratio.toFixed(2)}:1.`,
    });
  }
  const ok = after.every((pair) => pair.pass) && lockedPreserved;
  const changedList = PALETTE_ROLES.filter((role) => changed.has(role));
  const message = ok
    ? changedList.length
      ? `Contrast repaired by changing ${changedList.join(', ')}; locked roles (${locked.join(', ') || 'none'}) stayed exact.`
      : `Contrast already passes; no colour changed.${locked.length ? ` Locked roles (${locked.join(', ')}) stayed exact.` : ''}`
    : `Contrast repair left ${unrepaired.length} pair(s) unresolved and never changed locked roles (${locked.join(', ') || 'none'}): ${unrepaired.map((item) => `${item.pair} ${item.ratio}:1 < ${item.min}:1`).join('; ')}.`;
  return { colors: next, lockedRoles: locked, changedRoles: changedList, unrepaired, before, after, ok, message };
}

/* ---------- custom anchors, describe, extract, mix ---------- */
function deriveFromAnchors(anchors: Partial<PaletteColors>, fallback: PaletteColors): PaletteColors {
  const colors: PaletteColors = { ...fallback };
  for (const role of PALETTE_ROLES) {
    const normalized = anchors[role] ? normalizeHex(anchors[role]!) : null;
    if (normalized) colors[role] = normalized;
  }
  const hasGround = Boolean(anchors.ground);
  const hasInk = Boolean(anchors.ink);
  if (hasGround && !hasInk) {
    colors.ink = contrastRatio('#151515', colors.ground) >= contrastRatio('#FAFAF7', colors.ground) ? '#151515' : '#FAFAF7';
  }
  if (hasGround && !anchors.surface) colors.surface = relativeLuminance(colors.ground) > 0.45 ? mixHex(colors.ground, '#FFFFFF', 0.55) : mixHex(colors.ground, '#FFFFFF', 0.07);
  if ((hasGround || hasInk) && !anchors.soft) colors.soft = adjustForContrast(mixHex(colors.ink, colors.ground, 0.4), colors.surface, 4.6);
  if ((hasGround || hasInk) && !anchors.line) colors.line = relativeLuminance(colors.ground) > 0.45 ? mixHex(colors.ground, colors.ink, 0.18) : mixHex(colors.ground, colors.ink, 0.22);
  return colors;
}

export function customAnchorsPalette(
  anchors: Partial<PaletteColors>,
  baseColors: PaletteColors = PALETTE_PRESETS_DATA[0].colors,
  options: { lockedRoles?: PaletteRole[] } = {},
): CustomAnchorsResult {
  const errors: string[] = [];
  const validAnchors: Partial<PaletteColors> = {};
  for (const role of PALETTE_ROLES) {
    if (anchors[role] === undefined || anchors[role] === '') continue;
    const normalized = normalizeHex(anchors[role]!);
    if (normalized) validAnchors[role] = normalized;
    else errors.push(`${role}: "${anchors[role]}" is not a 3 or 6 digit hex colour; kept the base ${role}.`);
  }
  const colors = deriveFromAnchors(validAnchors, baseColors);
  const lockedRoles = options.lockedRoles ?? (Object.keys(validAnchors) as PaletteRole[]);
  const repair = repairContrast(colors, lockedRoles);
  return { colors: repair.colors, lockedRoles, errors, repair };
}

const COLOR_WORDS: Array<[RegExp, string, string]> = [
  [/deep red|wine|burgundy|maroon/i, '#6E1111', 'deep red'],
  [/\bred\b|scarlet|crimson|ruby/i, '#B42318', 'red'],
  [/orange|amber|tangerine/i, '#D97706', 'orange'],
  [/yellow|gold|mustard|sun/i, '#B58900', 'yellow'],
  [/lime|olive/i, '#4D7C0F', 'lime'],
  [/green|forest|moss/i, '#2F6F5E', 'green'],
  [/teal|turquoise|cyan/i, '#0E7490', 'teal'],
  [/\bblue\b|cobalt|navy|azure/i, '#1D4FA1', 'blue'],
  [/purple|violet|plum|lavender/i, '#6D28D9', 'purple'],
  [/pink|magenta|rose/i, '#BE185D', 'pink'],
  [/clay|terracotta|rust/i, '#A84F2C', 'clay'],
  [/brass|bronze|copper/i, '#B08D57', 'brass'],
  [/cream|ivory|parchment/i, '#F4EFE6', 'cream'],
  [/sand|beige|oat|linen/i, '#E8DFCF', 'sand'],
  [/paper|white/i, '#FAF8F2', 'paper'],
  [/black|ebony|obsidian/i, '#121212', 'black'],
  [/charcoal|graphite/i, '#2B2B2B', 'charcoal'],
  [/slate|grey|gray/i, '#5B6166', 'grey'],
];

/** Describe in words: picks a ground/ink/accent from plain colour words and light/dark cues. */
export function describePaletteText(text: string, baseColors: PaletteColors = PALETTE_PRESETS_DATA[0].colors): DescribeResult {
  const input = text ?? '';
  const words: string[] = [];
  let ground: string | undefined;
  let ink: string | undefined;
  let accent: string | undefined;
  const consumed: Array<[number, number]> = [];
  for (const [pattern, hex, label] of COLOR_WORDS) {
    const match = input.match(pattern);
    if (!match || match.index === undefined) continue;
    const start = match.index;
    const end = start + match[0].length;
    if (consumed.some(([s, e]) => start < e && end > s)) continue;
    consumed.push([start, end]);
    words.push(label);
    const light = relativeLuminance(hex) > 0.45;
    if (light && !ground) ground = hex;
    if (!light && !ink && /^(black|charcoal|grey)$/i.test(label)) ink = hex;
    else if (!accent && !/^(paper|cream|ivory|sand|white)$/i.test(label)) accent = hex;
  }
  if (/\bdark\b|\bnight\b|\bmidnight\b/i.test(input) && !ground) { ground = '#101114'; ink = '#F3F5FA'; }
  if (/\blight\b|\bdaylight\b|\bair(y|ier)\b/i.test(input) && !ground) { ground = '#F4EFE6'; ink = '#2B2520'; }
  if (!ground && !accent && !ink) {
    return { colors: baseColors, label: `Described palette (no colour words matched; base ${baseColors.ground} kept)`, matchedWords: [], repair: repairContrast(baseColors, []) };
  }
  const anchors: Partial<PaletteColors> = {};
  if (ground) anchors.ground = ground;
  if (ink) anchors.ink = ink;
  if (accent) anchors.accent = accent;
  const result = customAnchorsPalette(anchors, baseColors, { lockedRoles: Object.keys(anchors) as PaletteRole[] });
  return { colors: result.colors, label: `Described palette: ${words.join(', ') || 'base'}`, matchedWords: words, repair: result.repair };
}

/** Extract from supplied local image pixels (flat RGBA). No image is fetched. */
export function extractPalette(pixels: number[], imageName = 'supplied image', baseColors: PaletteColors = PALETTE_PRESETS_DATA[0].colors): ExtractResult {
  const counts = new Map<string, number>();
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if ((pixels[i + 3] ?? 255) < 128) continue;
    const q = (v: number) => Math.max(0, Math.min(255, Math.round(v / 16) * 16));
    const hex = rgbToHex(q(pixels[i]), q(pixels[i + 1]), q(pixels[i + 2]));
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
    total += 1;
  }
  if (total === 0) {
    return { colors: baseColors, clusters: 0, label: `Extracted palette (${imageName}: no opaque pixels; base kept, nothing invented)`, repair: repairContrast(baseColors, []) };
  }
  const bucketCounts = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const quantizedBuckets = Math.min(bucketCounts.length, 32);
  const clusters = bucketCounts.slice(0, quantizedBuckets).map(([hex, n]) => ({ hex, n }));
  const ground = clusters[0].hex;
  const rest = clusters.slice(1);
  const accent = [...rest].sort((a, b) => saturationOf(b.hex) - saturationOf(a.hex) || b.n - a.n)[0]?.hex;
  const ink = [...clusters].sort((a, b) => contrastRatio(b.hex, ground) - contrastRatio(a.hex, ground))[0]?.hex ?? '#151515';
  const surface = rest.find((c) => c.hex !== accent && contrastRatio(c.hex, ground) < 2.2)?.hex ?? (relativeLuminance(ground) > 0.45 ? mixHex(ground, '#FFFFFF', 0.55) : mixHex(ground, '#FFFFFF', 0.07));
  const anchors: Partial<PaletteColors> = { ground, ink, surface, ...(accent && accent !== ground ? { accent } : {}) };
  const colors = deriveFromAnchors(anchors, baseColors);
  // Choose ink with enough contrast without locking the derived roles; extracted raw anchors stay exact.
  const result = customAnchorsPalette(anchors, colors, { lockedRoles: ['ground', 'surface'] });
  return { colors: result.colors, clusters: quantizedBuckets, label: `Extracted palette (${imageName}: ${quantizedBuckets} colour clusters)`, repair: result.repair };
}

/** Mix two palettes role by role. Locked roles keep the first palette's exact value. */
export function mixPalettes(a: PaletteColors, b: PaletteColors, ratio = 0.5, lockedRoles: PaletteRole[] = []): MixResult {
  const t = Math.max(0, Math.min(1, ratio));
  const colors = {} as PaletteColors;
  for (const role of PALETTE_ROLES) {
    colors[role] = lockedRoles.includes(role) ? a[role] : mixHex(a[role], b[role], t);
  }
  const repair = repairContrast(colors, lockedRoles);
  return { colors: repair.colors, ratio: t, label: `Mixed palette (${Math.round(t * 100)}% toward second palette; ${lockedRoles.length ? `locked ${lockedRoles.join(', ')} kept exact` : 'no locked roles'})`, repair };
}

/* ---------- harmony variants ---------- */
export function buildHarmonyVariants(colors: PaletteColors, lockedRoles: PaletteRole[] = []): HarmonyVariant[] {
  const rotations: Array<[HarmonyType, string, number]> = [
    ['analogous', 'Analogous (±30°)', 30],
    ['complementary', 'Complementary (180°)', 180],
    ['split-complementary', 'Split complementary (150°)', 150],
    ['triadic', 'Triadic (120°)', 120],
    ['monochromatic', 'Monochromatic (same hue, quieter)', 0],
  ];
  return rotations.map(([id, label, delta]) => {
    const next: PaletteColors = { ...colors };
    if (!lockedRoles.includes('accent')) {
      const [h, s, l] = hslOf(next.accent);
      const adjusted = fromHsl(h + delta, id === 'monochromatic' ? Math.max(0.1, s * 0.65) : s, id === 'monochromatic' ? Math.max(0.18, Math.min(0.55, l * 0.9)) : l);
      next.accent = adjustForContrast(adjusted, next.ground, 3.05);
    }
    if (!lockedRoles.includes('line') && id === 'monochromatic') {
      next.line = mixHex(next.ground, next.ink, 0.18);
    }
    const repair = repairContrast(next, lockedRoles);
    const changed = PALETTE_ROLES.filter((role) => repair.colors[role] !== colors[role]);
    const lockedPreserved = lockedRoles.every((role) => repair.colors[role] === colors[role]);
    return { id, label, colors: repair.colors, changedRoles: changed, lockedPreserved, contrastOk: repair.ok };
  });
}

/* ---------- limited palette mode ---------- */
/**
 * Limited mode maps roles onto at most `maxColors` distinct hexes.
 * Locked roles stay exact. If locked roles already need more distinct colours than maxColors, it returns ok:false unchanged.
 */
export function limitedPaletteMode(colors: PaletteColors, maxColors = 3, lockedRoles: PaletteRole[] = []): LimitedPaletteResult {
  const locked = [...new Set(lockedRoles)];
  const limitedColors: PaletteColors = {
    ground: colors.ground,
    surface: colors.ground,
    ink: colors.ink,
    soft: colors.ink,
    accent: colors.accent,
    line: colors.ink,
  };
  for (const role of locked) limitedColors[role] = colors[role];
  const distinct = [...new Set(Object.values(limitedColors))];
  if (distinct.length > maxColors) {
    const unchangedRepair = repairContrast(colors, locked);
    return {
      ok: false,
      colors,
      distinctHexes: distinct,
      maxColors,
      lockedPreserved: true,
      message: `Limited mode needs ${distinct.length} distinct colours because locked roles (${locked.join(', ')}) require them, above the ${maxColors}-colour limit; nothing was changed.`,
      repair: unchangedRepair,
    };
  }
  const repair = repairContrast(limitedColors, locked);
  const ok = repair.ok && new Set(Object.values(repair.colors)).size <= maxColors;
  return {
    ok,
    colors: ok ? repair.colors : colors,
    distinctHexes: [...new Set(Object.values(ok ? repair.colors : colors))],
    maxColors,
    lockedPreserved: locked.every((role) => (ok ? repair.colors[role] : colors[role]) === colors[role]),
    message: ok
      ? `Limited palette mode: ${new Set(Object.values(repair.colors)).size} distinct colours (max ${maxColors}); locked roles (${locked.join(', ') || 'none'}) stayed exact.`
      : `Limited palette mode could not keep ${maxColors} colours with contrast; original palette kept. ${repair.message}`,
    repair,
  };
}

/* ---------- token export ---------- */
export function exportPaletteTokens(colors: PaletteColors, format: 'css' | 'json' | 'tailwind' = 'css'): string {
  const pairs = paletteContrastPairs(colors);
  if (format === 'json') {
    return `${JSON.stringify({
      label: 'Built from Vortex rules. No model lane ran.',
      colors,
      roles: Object.fromEntries(PALETTE_ROLES.map((role) => [role, { hex: colors[role], variable: `--color-${role}` }])),
      contrast: pairs.map((pair) => ({ id: pair.id, fg: pair.fg, bg: pair.bg, ratio: pair.ratio, min: pair.min, pass: pair.pass })),
    }, null, 2)}\n`;
  }
  if (format === 'tailwind') {
    return `// Tailwind theme.extend.colors from Vortex palette\nconst colors = ${JSON.stringify(Object.fromEntries(PALETTE_ROLES.map((role) => [role, colors[role]])), null, 2)};\nmodule.exports = { theme: { extend: { colors } } };\n`;
  }
  return `:root {\n${PALETTE_ROLES.map((role) => `  --color-${role}: ${colors[role]};`).join('\n')}\n${pairs.map((pair) => `  --contrast-${pair.id}: ${pair.ratio.toFixed(2)}; /* ${pair.fg} on ${pair.bg}, min ${pair.min}:1, ${pair.pass ? 'pass' : 'fail'} */`).join('\n')}\n}\n`;
}

/* ---------- design-library option records ---------- */
function presetCompatibility(preset: PalettePreset): OptionCompatibility {
  return {
    aesthetics: [preset.family, preset.mood, 'calm booking surface'],
    eras: ['current'],
    media: ['software', 'print'],
    density: ['airy', 'balanced', 'compact'],
    mood: [preset.mood, preset.temperature],
    productTypes: ['booking-flow', 'dashboard-table', 'editorial-article', 'generic-form'],
    platform: ['web', 'mobile'],
    mode: [preset.lightness],
    colorfulness: [preset.colorfulness],
    geometry: ['any'],
    texture: ['flat'],
    performanceCost: 'low',
  };
}

export function buildPaletteOptions(): DesignOption[] {
  const presets = buildPalettePresets();
  return presets.map((preset, index) => {
    const next = presets[(index + 1) % presets.length];
    const pairs = paletteContrastPairs(preset.colors);
    const grid = Object.entries(preset.colors).map(([role, hex]) => `${role}: ${hex}`).join('; ');
    return {
      id: preset.id,
      category: 'palettes',
      name: preset.name,
      plainEffect: `${preset.description} Swatches render on the calm booking product surface; exact tokens ${grid}.`,
      whenToUse: `Use when the brief calls for ${preset.mood} with ${preset.lightness} surfaces and ${preset.harmony} accent relation.`,
      preview: { kind: 'procedural', asset: `palette:calm-booking-surface:${preset.id}`, archetype: 'booking-flow', alt: `${preset.name} palette swatches on the calm booking product surface` },
      provenance: 'authored',
      rights: { status: 'clear', licence: preset.rights, allowedUse: 'Internal library, compiler tokens and palette export; authored values in this repo.', exportable: true },
      tokens: [...PALETTE_ROLES.map((role) => `${role}: ${preset.colors[role]}`), `harmony: ${preset.harmony}`, `lightness: ${preset.lightness}`, `limited: ${preset.limited ? 'yes' : 'no'}`],
      appliesTo: ['booking-flow', 'dashboard-table', 'editorial-article', 'generic-form'],
      compatibility: presetCompatibility(preset),
      conflicts: { conflictsWith: [], bans: ['do not reuse pale grey body text on light paper to fake contrast'], repair: 'Keep the named palette trait and run contrast repair with locked roles preserved.' },
      accessibility: `Contrast: ink/ground ${pairs[0].ratio.toFixed(2)}:1, ink/surface ${pairs[1].ratio.toFixed(2)}:1, soft/surface ${pairs[2].ratio.toFixed(2)}:1, accent/ground ${pairs[3].ratio.toFixed(2)}:1. Focus ring uses accent.`,
      performance: { cost: 'low', note: 'Six CSS custom properties; 0 KB asset weight measured.', fallback: 'Use the hex tokens directly if CSS variables are unavailable.' },
      implementation: `Apply ${preset.name} tokens: ${grid}. Render swatches on the booking surface; preserve locked roles during repair.`,
      verification: 'View swatches on the calm booking surface at 1440 and 375; confirm body contrast and locked colours survive repair.',
      distinctTrait: preset.distinctTrait,
      nearestNeighbor: { id: next.id, difference: `Differs from ${next.name} by ${preset.family}/${preset.harmony}/${preset.lightness} and hex values.` },
      states: { selected: false, locked: false, rejected: false, banned: false },
      sourceKind: 'authored-palette',
    };
  });
}
