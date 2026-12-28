// Palette three ways (Gate 2): custom hex entry, describe in words, extract from supplied image pixels.
// Every token value carries provenance 'explicit' (from the user's hex, words or image) or
// 'style-pack' (filled from the chosen style pack) plus its source string.
import type { ContrastPair, DesignGraph, PaletteToken } from './types.ts';
import { ratioText } from './packs/style/pixel16bit.ts';
import { buildStylePack, SHIPPED_STYLE_PACK_IDS, styleSpecById } from './packs/style/index.ts';
import type { PaletteProvenance } from './types.ts';

export type PaletteInput = { mode: 'custom-hex' | 'describe' | 'extract'; value: string | number[]; imageName?: string };

const ROLE_NAMES = ['ground', 'surface', 'ink', 'soft', 'accent', 'line'] as const;
type RoleName = (typeof ROLE_NAMES)[number];

// Named tokens beyond the six contrast roles. They keep the project's own role names
// (for example Galaxy's raised, bright and glow) and are rendered beside the core roles.
const EXTRA_ROLE_NAMES = ['raised', 'bright', 'glow', 'danger', 'rose'] as const;
const LABEL_ALIASES: Record<string, RoleName> = {
  ground: 'ground', bg: 'ground', background: 'ground', canvas: 'ground', page: 'ground',
  surface: 'surface',
  ink: 'ink', text: 'ink', foreground: 'ink',
  soft: 'soft', muted: 'soft', secondary: 'soft',
  accent: 'accent', tyrian: 'accent', primary: 'accent', button: 'accent', action: 'accent',
  line: 'line', border: 'line', divider: 'line',
};
interface ExtraToken { name: string; hex: string; source: string }

const WORD_HEX: Array<[RegExp, string, string]> = [
  [/\bred\b|\bscarlet\b|\bcrimson\b|\bruby\b/i, '#A11B1B', 'red'],
  [/\bdeep red\b|\bwine\b|\bburgundy\b|\bmaroon\b/i, '#6E1111', 'deep red'],
  [/\bblack\b|\bjet\b|\bebony\b/i, '#141210', 'black'],
  [/\bbeige\b|\bparchment\b|\bsand\b|\bkraft\b/i, '#EFE3CE', 'beige'],
  [/\bcream\b|\boff[- ]?white\b|\bivory\b/i, '#FFF7E8', 'cream'],
  [/\bwhite\b|\bpaper\b/i, '#FFFFFF', 'white'],
  [/\bcharcoal\b|\bgraphite\b|\bconcrete\b/i, '#1E1C18', 'charcoal'],
  [/\b(?:slate|grey|gray)\b/i, '#5B6166', 'slate grey'],
  [/\bnavy\b|\bmidnight blue\b/i, '#0F2542', 'navy'],
  [/\bblue\b|\bcobalt\b|\bazure\b/i, '#1D4FA1', 'blue'],
  [/\bteal\b|\bturquoise\b|\bcyan\b/i, '#0E7C86', 'teal'],
  [/\bgreen\b|\bforest\b|\bmoss\b|\blime\b/i, '#2F6F5E', 'forest green'],
  [/\bcoral\b/i, '#D6336C', 'coral'],
  [/\bpink\b|\bmagenta\b/i, '#C2255C', 'pink'],
  [/\bpurple\b|\bviolet\b|\btyrian\b/i, '#6B3FA0', 'purple'],
  [/\bamber\b|\borange\b|\bsignal orange\b/i, '#E07A1F', 'amber orange'],
  [/\byellow\b|\bsun\b|\bgold\b|\bmustard\b/i, '#D9B36C', 'gold'],
  [/\bbrown\b|\bclay\b|\brust\b|\bterracotta\b/i, '#A84F2C', 'clay brown'],
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').slice(0, 6);
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
  return `#${to(r)}${to(g)}${to(b)}`;
}

function lum(hex: string): number {
  const c = hexToRgb(hex).map((v) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrastOf(a: string, b: string): number {
  const la = lum(a);
  const lb = lum(b);
  return Math.max(la, lb) / Math.min(la, lb);
}

function saturation(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function normaliseHex(input: string): string | null {
  const m = /#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/.exec(input.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return `#${h.toUpperCase()}`;
}

interface BaseTokens {
  packId: string;
  tokens: PaletteToken[];
  paletteName: string;
  fonts: DesignGraph['typography'];
}

function baseFor(stylePackId?: string): BaseTokens {
  // Keep default-clean as default-clean: palette input must never switch the pack to
  // minimal-utility and leave its typography and style gate out of step.
  const id = stylePackId && SHIPPED_STYLE_PACK_IDS.includes(stylePackId) ? stylePackId : 'default-clean';
  const d = buildStylePack(id);
  return { packId: d.packId, tokens: d.tokens, paletteName: d.paletteName, fonts: d.typography };
}

function baseToken(base: BaseTokens, role: RoleName): PaletteToken {
  return base.tokens.find((t) => t.name === role)
    ?? base.tokens.find((t) => t.name.includes(role))
    ?? base.tokens[0];
}

function buildResult(base: BaseTokens, assigned: Partial<Record<RoleName, { hex: string; source: string }>>, mode: DesignGraph['paletteMode'], label: string, extras: ExtraToken[] = []): DesignGraph {
  const tokens: PaletteToken[] = [];
  const provenance: PaletteProvenance[] = [];
  const modeLabel = mode === 'custom-hex' ? 'custom hex' : mode === 'describe' ? 'described' : 'extracted from image';
  for (const role of ROLE_NAMES) {
    const hit = assigned[role];
    if (hit) {
      tokens.push({ name: role, hex: hit.hex, role: `${role} (${modeLabel})` });
      provenance.push({ name: role, hex: hit.hex, provenance: 'explicit', source: hit.source });
    } else {
      const fallback = baseToken(base, role);
      tokens.push({ name: role, hex: fallback.hex, role: `${role} (filled from ${base.packId})` });
      provenance.push({ name: role, hex: fallback.hex, provenance: 'style-pack', source: `${base.packId} token ${fallback.name}` });
    }
  }
  for (const extra of extras) {
    tokens.push({ name: extra.name, hex: extra.hex, role: `${extra.name} (${modeLabel})` });
    provenance.push({ name: extra.name, hex: extra.hex, provenance: 'explicit', source: extra.source });
  }
  const hexOf = (name: RoleName) => tokens.find((t) => t.name === name)?.hex ?? '#000000';
  const contrastPairs: ContrastPair[] = [
    { pair: 'ink on ground', ratio: ratioText(hexOf('ink'), hexOf('ground')), use: 'Body text on the page ground; target 4.5:1 or better.' },
    { pair: 'ink on surface', ratio: ratioText(hexOf('ink'), hexOf('surface')), use: 'Body text on panels; target 4.5:1 or better.' },
    { pair: 'soft on surface', ratio: ratioText(hexOf('soft'), hexOf('surface')), use: 'Secondary text; target 4.5:1 or better.' },
    { pair: 'accent on ground', ratio: ratioText(hexOf('accent'), hexOf('ground')), use: 'Accent labels and focus ring; large or icon weight below 4.5:1.' },
  ];
  const baseDesign = buildStylePack(base.packId);
  return {
    ...baseDesign,
    paletteName: label,
    tokens,
    contrastPairs,
    paletteMode: mode,
    paletteProvenance: provenance,
  };
}

/** Method 1: custom hex entry. Accepts #hex, role=#hex, role:#hex or CSS variables. */
export function parseCustomHexes(input: string, stylePackId?: string): DesignGraph {
  const base = baseFor(stylePackId);
  const text = input ?? '';
  const assigned: Partial<Record<RoleName, { hex: string; source: string }>> = {};
  const extras: ExtraToken[] = [];
  // Accept name #hex as well as name: #hex, name=#hex and --color-name: #hex.
  // Role names are not guessed from lightness when the brief already names them.
  const labelNames = [...Object.keys(LABEL_ALIASES), ...EXTRA_ROLE_NAMES].sort((a, b) => b.length - a.length).join('|');
  const labelled = new RegExp(`(?:--?)?(?:color-)?(${labelNames})\\s*(?:[:=]\\s*|\\s+)(#[0-9a-fA-F]{3,6})\\b`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = labelled.exec(text)) !== null) {
    const rawName = m[1].toLowerCase();
    const hex = normaliseHex(m[2]);
    if (!hex) continue;
    const role = LABEL_ALIASES[rawName];
    if (role) {
      if (!assigned[role]) assigned[role] = { hex, source: `custom hex: ${rawName} = ${hex}` };
    } else if ((EXTRA_ROLE_NAMES as readonly string[]).includes(rawName) && !extras.some((e) => e.name === rawName)) {
      extras.push({ name: rawName, hex, source: `custom hex: ${rawName} = ${hex}` });
    }
  }
  labelled.lastIndex = 0;
  const unlabelled = text.replace(labelled, ' ').match(/#[0-9a-fA-F]{3,6}\b/g) ?? [];
  const extra = unlabelled.map((h) => normaliseHex(h)).filter((h): h is string => Boolean(h));
  if (extra.length > 0) {
    const unique = [...new Set(extra)];
    const byLum = [...unique].sort((a, b) => lum(b) - lum(a));
    const bySat = [...unique].sort((a, b) => saturation(b) - saturation(a));
    const fill = (role: RoleName, hex: string | undefined) => {
      if (!hex || assigned[role]) return;
      assigned[role] = { hex, source: `custom hex: ${hex} (assigned to ${role} by lightness/saturation)` };
    };
    fill('ground', byLum[0]);
    fill('ink', byLum[byLum.length - 1]);
    fill('accent', bySat.find((h) => h !== assigned.ground?.hex && h !== assigned.ink?.hex) ?? bySat.find((h) => h !== assigned.ground?.hex) ?? bySat[0]);
    if (!assigned.surface && assigned.ground) assigned.surface = { hex: mixHex(assigned.ground.hex, '#FFFFFF', 0.06), source: `custom hex: surface derived from ground ${assigned.ground.hex} with 6% white` };
    if (!assigned.line && assigned.ground && assigned.ink) assigned.line = { hex: mixHex(assigned.ground.hex, assigned.ink.hex, 0.25), source: `custom hex: line derived from ground ${assigned.ground.hex} and ink ${assigned.ink.hex}` };
  }
  const label = `Custom hex palette (${[...Object.values(assigned).map((a) => a.hex), ...extras.map((e) => e.hex)].join(', ') || 'none entered'})`;
  return buildResult(base, assigned, 'custom-hex', label, extras);
}

/** Method 2: describe the palette in words. Words resolve to concrete hex tokens, never vibes. */
export function describePalette(input: string, stylePackId?: string): DesignGraph {
  const base = baseFor(stylePackId);
  const text = (input ?? '').toLowerCase();
  const found: Array<{ hex: string; word: string; index: number; role?: RoleName }> = [];
  const taken: Array<[number, number]> = [];
  for (const [re, hex, word] of WORD_HEX) {
    const g = new RegExp(re.source, 'gi');
    let m: RegExpExecArray | null;
    while ((m = g.exec(text)) !== null) {
      if (taken.some(([a, b]) => m!.index < b && m!.index + m![0].length > a)) continue;
      const before = text.slice(Math.max(0, m.index - 36), m.index);
      const after = text.slice(m.index + m[0].length, m.index + m[0].length + 24);
      const around = `${before} <> ${after}`;
      const head = (words: string) => new RegExp(`(?:${words})\\s*(?:is|:)?\\s*(?:<>|$)`).test(before) || new RegExp(`^\\s*(?:<>)?\\s*(?:${words})\\b`).test(around);
      const role: RoleName | undefined =
        head('background|ground|page|canvas|base') ? 'ground'
          : head('surface|panel|card|sheet|window') ? 'surface'
            : head('text|ink|type|headline|foreground') ? 'ink'
              : head('button|action|accent|link|highlight|primary|seal|stamp') ? 'accent'
                : head('muted|secondary|soft|caption|grey text|gray text') ? 'soft'
                  : head('line|border|rule|divider') ? 'line'
                    : undefined;
      found.push({ hex, word, index: m.index, role });
      taken.push([m.index, m.index + m[0].length]);
    }
  }
  found.sort((a, b) => a.index - b.index);
  const assigned: Partial<Record<RoleName, { hex: string; source: string }>> = {};
  for (const f of found) {
    if (f.role && !assigned[f.role]) assigned[f.role] = { hex: f.hex, source: `described words: "${f.word}" -> ${f.hex}` };
  }
  // Unassigned words fill empty roles by lightness and saturation.
  const leftovers = found.filter((f) => !f.role || assigned[f.role]?.hex !== f.hex);
  const uniqueLeft = [...new Map(leftovers.map((f) => [f.hex, f])).values()];
  const byLum = [...uniqueLeft].sort((a, b) => lum(b.hex) - lum(a.hex));
  const mostSat = [...uniqueLeft].sort((a, b) => saturation(b.hex) - saturation(a.hex))[0];
  const assign = (role: RoleName, f: { hex: string; word: string } | undefined) => {
    if (!f || assigned[role]) return;
    assigned[role] = { hex: f.hex, source: `described words: "${f.word}" -> ${f.hex}` };
  };
  assign('ground', byLum[0]);
  assign('ink', byLum[byLum.length - 1]);
  if (uniqueLeft.length >= 3) assign('accent', mostSat);
  void uniqueLeft;
  const label = `Described palette (${found.map((f) => f.word).join(', ') || 'no colour words found'})`;
  return buildResult(base, assigned, 'describe', label);
}

/** Method 3: extract from supplied image pixels (flat RGBA array from a local image decode). */
export function extractPaletteFromPixels(pixels: number[], stylePackId?: string, imageName = 'supplied image'): DesignGraph {
  const base = baseFor(stylePackId);
  const counts = new Map<string, { hex: string; n: number }>();
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const q = (v: number) => Math.round(v / 16) * 16;
    const hex = rgbToHex(q(pixels[i]), q(pixels[i + 1]), q(pixels[i + 2]));
    const prev = counts.get(hex);
    if (prev) prev.n += 1;
    else counts.set(hex, { hex, n: 1 });
  }
  const clusters = [...counts.values()].sort((a, b) => b.n - a.n || a.hex.localeCompare(b.hex));
  if (clusters.length === 0) {
    // No pixels: keep style pack values, all labelled style-pack.
    return buildResult(base, {}, 'extract', `Extracted palette (${imageName}: no opaque pixels; style pack values used)`);
  }
  const ground = clusters[0];
  const rest = clusters.slice(1);
  const accent = [...rest].sort((a, b) => saturation(b.hex) - saturation(a.hex) || b.n - a.n)[0];
  const ink = [...clusters].sort((a, b) => contrastOf(b.hex, ground.hex) - contrastOf(a.hex, ground.hex))[0];
  const surfaceCandidate = rest.find((c) => c.hex !== accent?.hex && contrastOf(c.hex, ground.hex) < 2.2) ?? rest.find((c) => c.hex !== accent?.hex) ?? ink;
  const src = (c: { hex: string; n: number }) => `image: ${imageName} cluster ${c.hex} (${c.n} px)`;
  const assigned: Partial<Record<RoleName, { hex: string; source: string }>> = {
    ground: { hex: ground.hex, source: src(ground) },
    ink: { hex: ink.hex, source: src(ink) },
  };
  if (surfaceCandidate) assigned.surface = { hex: surfaceCandidate.hex, source: src(surfaceCandidate) };
  if (accent && accent.hex !== ground.hex) assigned.accent = { hex: accent.hex, source: src(accent) };
  assigned.soft = { hex: mixHex(ground.hex, ink.hex, 0.7), source: `image: ${imageName} derived soft as 70% ink over ground` };
  assigned.line = { hex: mixHex(ground.hex, ink.hex, 0.25), source: `image: ${imageName} derived line as 25% ink over ground` };
  return buildResult(base, assigned, 'extract', `Extracted palette (${imageName}: ${clusters.length} colour clusters)`);
}

/** Apply six explicit role colours (preset, custom, harmony, limited or mixed) with full provenance. */
export function applyPaletteColors(
  base: DesignGraph,
  colors: Record<string, string>,
  mode: DesignGraph['paletteMode'],
  paletteName: string,
  source: string,
): DesignGraph {
  const css = ROLE_NAMES.map((role) => `${role}=${colors[role] ?? base.tokens.find((token) => token.name === role)?.hex ?? '#000000'}`).join(' ');
  const parsed = parseCustomHexes(css, base.packId);
  return {
    ...parsed,
    typography: base.typography,
    paletteName,
    paletteMode: mode,
    paletteProvenance: ROLE_NAMES.map((role) => ({
      name: role,
      hex: colors[role] ?? base.tokens.find((token) => token.name === role)?.hex ?? '#000000',
      provenance: 'explicit' as const,
      source: `${source}: ${role} ${colors[role] ?? ''}`.trim(),
    })),
  };
}

/** Apply one of the three palette methods to an existing design; style pack fields stay intact. */
export function applyPaletteInput(base: DesignGraph, input: PaletteInput): DesignGraph {
  const spec = styleSpecById(base.packId);
  const label = spec?.name ?? base.aestheticName;
  void label;
  if (input.mode === 'custom-hex' && typeof input.value === 'string') return { ...parseCustomHexes(input.value, base.packId), typography: base.typography };
  if (input.mode === 'describe' && typeof input.value === 'string') return { ...describePalette(input.value, base.packId), typography: base.typography };
  if (input.mode === 'extract' && Array.isArray(input.value)) return { ...extractPaletteFromPixels(input.value, base.packId, input.imageName), typography: base.typography };
  return base;
}
