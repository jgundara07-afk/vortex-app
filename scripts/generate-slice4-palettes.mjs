// Generates 100 authored Slice 4 palette presets with contrast-checked role hexes.
// Deterministic; no network, no model lane.
// Run: node --experimental-strip-types scripts/generate-slice4-palettes.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function hexToRgb(hex) { const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgbToHex(r, g, b) { const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase(); return `#${to(r)}${to(g)}${to(b)}`; }
function mix(a, b, t) { const A = hexToRgb(a); const B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function lum(hex) { const c = hexToRgb(hex).map((v) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function contrast(a, b) { const la = lum(a); const lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function ensure(fg, bg, min, targetHex) {
  if (contrast(fg, bg) >= min) return fg;
  const targets = targetHex ? [targetHex] : (lum(bg) > 0.45 ? ['#000000', '#FFFFFF'] : ['#FFFFFF', '#000000']);
  let best = fg; let bestRatio = contrast(fg, bg);
  for (const target of targets) {
    for (let step = 1; step <= 100; step += 1) {
      const candidate = mix(fg, target, step / 100);
      const ratio = contrast(candidate, bg);
      if (ratio > bestRatio) { best = candidate; bestRatio = ratio; }
      if (ratio >= min + 0.05) return candidate;
    }
  }
  return best;
}
function hsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); let h = 0; const l = (max + min) / 2; const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) { if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, s, l];
}
function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s; const x = c * (1 - Math.abs(((h / 60) % 2) - 1)); const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
function slug(text) { return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

const FAMILIES = [
  {
    key: 'warm-paper', family: 'Warm Paper', mood: 'calm warm daylight paper', temperature: 'warm', dark: false, limitedEvery: 5,
    names: ['Parchment & Tea', 'Toast & Linen', 'Butter & Biscuit', 'Oat & Clay', 'Sand & Sepia', 'Cream & Cinnamon', 'Honey & Husk', 'Almond & Amber', 'Vanilla & Ink', 'Wheat & Walnut'],
    ground: '#F6F1E7', ink: '#2B2520', accents: ['#2F6F5E', '#A84F2C', '#8A5A1F', '#6B4E2E', '#3E5E7A', '#7A4E57', '#4A6B3A', '#9A5B2D', '#56513F', '#78502C'],
  },
  {
    key: 'editorial-ink', family: 'Editorial Ink', mood: 'crisp newsroom clarity', temperature: 'cool', dark: false,
    names: ['Broadsheet', 'Newsroom', 'Ink & Newsprint', 'Column & Rule', 'Pressroom', 'Folio', 'Masthead', 'Gazette', 'Paper & Type', 'Sunday Edition'],
    ground: '#F2F1EC', ink: '#15161A', accents: ['#B42318', '#1D4FA1', '#111827', '#0F766E', '#7C2D12', '#4338CA', '#9F1239', '#374151', '#0369A1', '#4D7C0F'],
  },
  {
    key: 'midnight-glass', family: 'Midnight Glass', mood: 'quiet night focus', temperature: 'cool', dark: true,
    names: ['Deep Orbit', 'Night Signal', 'Obsidian Tide', 'After Hours', 'Dark Matter', 'Midnight Oil', 'Night Shift', 'Black Mirror', 'Cobalt Night', 'Event Horizon'],
    ground: '#0B1020', ink: '#F3F5FA', accents: ['#818CF8', '#38BDF8', '#C084FC', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#A78BFA', '#22D3EE', '#FB7185'],
  },
  {
    key: 'botanical', family: 'Botanical', mood: 'soft garden calm', temperature: 'neutral', dark: false,
    names: ['Sage & Linen', 'Fern & Cream', 'Moss & Chalk', 'Olive & Bone', 'Eucalyptus', 'Garden Path', 'Leaf & Stone', 'Herb Garden', 'Wild Mint', 'Thyme & Paper'],
    ground: '#EEF2E8', ink: '#1F2A22', accents: ['#3F6B4E', '#5A7247', '#2F5D50', '#6B7A3A', '#26705A', '#486B3A', '#3E5D4A', '#557A46', '#2E6B62', '#5B6B45'],
  },
  {
    key: 'coastal', family: 'Coastal', mood: 'airy salt and sky', temperature: 'cool', dark: false,
    names: ['Sea Glass', 'Harbor Mist', 'Salt & Driftwood', 'Tide Pool', 'Coastal Fog', 'Shoreline', 'Marine Layer', 'Dune & Wave', 'Cove Light', 'Sailcloth'],
    ground: '#F0F4F4', ink: '#17252D', accents: ['#0E7490', '#2563EB', '#0F766E', '#0369A1', '#1D4ED8', '#155E75', '#2A6F97', '#0D9488', '#1E40AF', '#3B6E8F'],
  },
  {
    key: 'terracotta-studio', family: 'Terracotta Studio', mood: 'earthy handmade warmth', temperature: 'warm', dark: false,
    names: ['Terracotta', 'Sunbaked', 'Kiln & Clay', 'Adobe', 'Burnt Sienna', 'Tile & Sand', 'Earth & Ember', 'Pottery Studio', 'Canyon Dust', 'Brick & Bone'],
    ground: '#F5EDE4', ink: '#2E211B', accents: ['#B34A26', '#9A3412', '#A84F2C', '#C2410C', '#7C2D12', '#B45309', '#9F4B2A', '#8B4513', '#A16207', '#7A3E2A'],
  },
  {
    key: 'monochrome', family: 'Monochrome', mood: 'neutral graphic restraint', temperature: 'neutral', dark: false, darkEvery: 3,
    names: ['Newsprint Mono', 'Carbon', 'Graphite & Snow', 'Silver Gelatin', 'Ash & Slate', 'Black & White', 'Pewter', 'Charcoal Study', 'Frost & Iron', 'Static Grey'],
    ground: '#F4F4F2', ink: '#111111', accents: ['#1F2937', '#374151', '#4B5563', '#111827', '#52525B', '#3F3F46', '#27272A', '#404040', '#57534E', '#334155'],
  },
  {
    key: 'pop-signal', family: 'Pop Signal', mood: 'loud bright notice', temperature: 'neutral', dark: false, darkEvery: 4,
    names: ['Signal Yellow', 'Hot Pink Dot', 'Electric Blue', 'Acid Green', 'Orange Alert', 'Electric Violet', 'Cyan Burst', 'Red Flag', 'Bubblegum', 'Lime Light'],
    ground: '#FFF9E8', ink: '#17140F', accents: ['#B45309', '#BE185D', '#1D4ED8', '#3F6212', '#C2410C', '#6D28D9', '#0E7490', '#B91C1C', '#9D174D', '#4D7C0F'],
  },
  {
    key: 'retro-terminal', family: 'Retro Terminal', mood: 'phosphor screen focus', temperature: 'cool', dark: true,
    names: ['Phosphor Amber', 'Green Screen', 'Cyan CRT', 'Amber Terminal', 'Monochrome Monitor', 'Retro Teal', 'Scanline', 'Boot Sequence', 'Command Line', 'Dial-Up'],
    ground: '#0A0F0C', ink: '#E7F3E4', accents: ['#F59E0B', '#22C55E', '#22D3EE', '#FBBF24', '#A3E635', '#14B8A6', '#84CC16', '#38BDF8', '#FB923C', '#4ADE80'],
  },
  {
    key: 'luxury-brass', family: 'Luxury Brass', mood: 'deep quiet luxury', temperature: 'warm', dark: true,
    names: ['Brass & Ink', 'Gold Leaf', 'Velvet & Bronze', 'Champagne Dark', 'Cognac', 'Brown & Brass', 'Antique Gold', 'Onyx & Brass', 'Ivory & Copper', 'Gilded Night'],
    ground: '#12100D', ink: '#F5EFE2', accents: ['#C9A45C', '#D4AF37', '#B08D57', '#D9B36C', '#C08A4E', '#B58852', '#C6A15B', '#D6B25E', '#C97C4A', '#E0BC6A'],
  },
];

const HARMONIES = ['analogous', 'complementary', 'split-complementary', 'triadic', 'monochromatic'];
const presets = [];
for (const [fIndex, family] of FAMILIES.entries()) {
  for (let i = 0; i < 10; i += 1) {
    const globalIndex = fIndex * 10 + i;
    const name = family.names[i];
    const dark = family.dark || (family.darkEvery ? (i + 1) % family.darkEvery === 0 : false);
    const limited = family.limitedEvery ? (i + 1) % family.limitedEvery === 0 : false;
    const groundHsl = hsl(family.ground);
    const ground = dark
      ? (family.dark ? fromHsl(groundHsl[0] + (i - 5) * 4, Math.min(0.35, groundHsl[1] + 0.04), 0.055 + (i % 4) * 0.012) : '#101114')
      : fromHsl(groundHsl[0] + (i - 5) * 2, Math.max(0.04, groundHsl[1] + (i % 3 - 1) * 0.04), 0.93 - (i % 4) * 0.012);
    const surface = dark ? mix(ground, family.ink, 0.08 + (i % 3) * 0.015) : mix(ground, '#FFFFFF', 0.55 + (i % 3) * 0.1);
    const inkBase = dark ? '#F3F5FA' : '#15161A';
    const ink = ensure(mix(inkBase, ground, (i % 3) * 0.03), ground, 12.5);
    const softRaw = dark ? mix(ink, ground, 0.28) : mix(ink, ground, 0.42);
    const soft = ensure(softRaw, surface, 4.6);
    const accent = ensure(family.accents[i % family.accents.length], ground, 3.1);
    const line = dark ? mix(ground, ink, 0.22) : mix(ground, ink, 0.18);
    const harmony = HARMONIES[(fIndex + i) % HARMONIES.length];
    const colors = limited
      ? { ground, surface: ground, ink, soft: ink, accent, line: ink }
      : { ground, surface, ink, soft, accent, line };
    const id = `palette-preset:${slug(name)}`;
    const tags = [family.family.toLowerCase(), family.temperature, dark ? 'dark' : 'light', harmony, limited ? 'limited' : 'full'];
    presets.push({
      id,
      name,
      family: family.family,
      mood: family.mood,
      description: `${name}: ${family.mood}; ${harmony} accent, ${dark ? 'dark' : 'light'} surface${limited ? ', limited' : ''}.`,
      temperature: family.temperature,
      lightness: dark ? 'dark' : 'light',
      contrast: contrast(ink, ground) >= 7 ? 'high' : 'medium',
      colorfulness: limited ? 'limited' : family.key === 'monochrome' ? 'muted' : 'balanced',
      harmony,
      limited,
      tags,
      colors,
      rights: 'Authored palette values in this repo; export allowed.',
      distinctTrait: `${name} (${family.family} / ${harmony} / ${dark ? 'dark' : 'light'}): ${Object.values(colors).join(' ')}`,
      tokenSource: 'authored-slice4-seed',
    });
  }
}
if (presets.length !== 100) throw new Error(`expected 100 presets, got ${presets.length}`);
for (const key of ['id', 'name', 'distinctTrait']) if (new Set(presets.map((p) => p[key])).size !== 100) throw new Error(`duplicate ${key}`);
for (const preset of presets) {
  const c = preset.colors;
  if (contrast(c.ink, c.ground) < 4.5) throw new Error(`${preset.id} ink/ground ${contrast(c.ink, c.ground)}`);
  if (contrast(c.ink, c.surface) < 4.5) throw new Error(`${preset.id} ink/surface`);
  if (contrast(c.soft, c.surface) < 4.5) throw new Error(`${preset.id} soft/surface ${contrast(c.soft, c.surface)}`);
  if (contrast(c.accent, c.ground) < 3) throw new Error(`${preset.id} accent/ground ${contrast(c.accent, c.ground)}`);
}
const header = `// Generated by scripts/generate-slice4-palettes.mjs. Do not edit by hand.\n// Built from Vortex rules. No model lane ran.\nimport type { PalettePreset } from './slice4Palettes.ts';\n\nexport const PALETTE_PRESETS_DATA: PalettePreset[] = `;
writeFileSync(join(root, 'src/designLibrary/paletteData.generated.ts'), `${header}${JSON.stringify(presets, null, 2)} as unknown as PalettePreset[];\n`);
console.log(`generated ${presets.length} palette presets; ${presets.filter((p) => p.limited).length} limited-friendly; ${presets.filter((p) => p.lightness === 'dark').length} dark`);
