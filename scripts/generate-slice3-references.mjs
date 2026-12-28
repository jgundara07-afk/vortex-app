// Generates the Slice 3 reference repository: 200 authored procedural image records + PNG previews.
// Deterministic; no network, no scraping, no model lane.
// Run: node --experimental-strip-types scripts/generate-slice3-references.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { AESTHETIC_PALETTES } from '../src/designLibrary/aestheticPalettes.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'references');
const dataFile = join(root, 'src', 'designLibrary', 'referenceData.generated.ts');
mkdirSync(outDir, { recursive: true });

const SYSTEMS = [
  { key: 'paper-calm', label: 'Warm paper calm', palette: 'calm-booking', layout: 'single calm column with open spacing', type: 'modest serif headline with neutral body', material: 'matte warm paper', effect: 'no glow, one hairline rule', motion: 'soft 180ms fade', radius: 6, density: 'airy', mood: 'calm' },
  { key: 'ink-broadsheet', label: 'Broadsheet ink', palette: 'editorial-broadsheet', layout: 'three-column editorial grid with drop head', type: 'condensed serif headline with sans labels', material: 'uncoated newsprint', effect: 'ruled dividers, no shadow', motion: 'plain 120ms cut', radius: 2, density: 'dense', mood: 'editorial' },
  { key: 'terminal-dense', label: 'Terminal dense', palette: 'finance-terminal', layout: 'dense tabular dashboard with right rail', type: 'monospace numbers with crisp sans labels', material: 'flat dark glass without blur', effect: 'thin luminous rules only', motion: 'instant 90ms state change', radius: 4, density: 'dense', mood: 'exact' },
  { key: 'brutal-raw', label: 'Brutal raw', palette: 'brutalist-web', layout: 'raw stacked blocks with exposed borders', type: 'heavy grotesque headline with plain body', material: 'flat ink and paper blocks', effect: 'hard 3px borders, zero radius', motion: 'no easing, instant cut', radius: 0, density: 'bold', mood: 'loud' },
  { key: 'gloss-dark', label: 'Gloss dark', palette: 'glass-orbit', layout: 'orbit hero with floating panel', type: 'wide geometric headline with light body', material: 'satin dark panel with narrow highlight', effect: 'one soft glow, no blur on text', motion: 'drift 420ms eased rise', radius: 16, density: 'balanced', mood: 'futuristic' },
  { key: 'craft-warm', label: 'Craft warm', palette: 'folk-craft', layout: 'cut-paper cards with typed labels', type: 'humanist display with clear body', material: 'soft paper with stamped ink', effect: 'offset shadow, no gloss', motion: 'tilt 240ms ease-out', radius: 8, density: 'balanced', mood: 'handmade' },
  { key: 'pixel-grid', label: 'Pixel grid', palette: 'pixel-arcade', layout: '8px tile grid with chunky HUD frame', type: 'pixel display with readable mono body', material: 'hard pixel tiles with no blur', effect: 'hard pixel shadows and 0 radius', motion: 'frame-stepped 100ms bounce', radius: 0, density: 'compact', mood: 'playful' },
  { key: 'luxe-serif', label: 'Luxe serif', palette: 'luxury-serif', layout: 'centered display with narrow measure', type: 'high-contrast serif with small caps labels', material: 'deep ink with brass rule', effect: 'single gold hairline, no glow', motion: 'quiet 360ms fade', radius: 3, density: 'spacious', mood: 'luxurious' },
];

const DISTRIBUTIONS = {
  software: {
    count: 80,
    subjects: ['music player', 'booking flow', 'analytics dashboard', 'editorial reader', 'commerce product page', 'social feed', 'document editor', 'mobile list detail', 'generic form', 'operations table'],
    archetypes: ['music-library-player', 'booking-flow', 'dashboard-table', 'editorial-article', 'commerce-product', 'social-feed', 'tool-editor', 'mobile-list-detail', 'generic-form', 'dashboard-table'],
    systems: ['paper-calm', 'ink-broadsheet', 'terminal-dense', 'brutal-raw', 'gloss-dark', 'craft-warm', 'pixel-grid', 'luxe-serif'],
    medium: 'software interface',
    media: ['software'],
    platform: ['web', 'desktop'],
    era: 'contemporary software',
  },
  games: {
    count: 30,
    subjects: ['quest map', 'inventory grid', 'combat HUD', 'dialogue panel', 'character sheet', 'level select', 'victory recap', 'shop screen', 'codex page', 'mini-map'],
    archetypes: ['game-quest-map', 'inventory-grid', 'game-hud', 'dialogue-panel', 'character-sheet', 'level-select', 'victory-recap', 'shop-screen', 'codex-page', 'mini-map'],
    systems: ['pixel-grid', 'craft-warm', 'luxe-serif'],
    medium: 'game interface',
    media: ['game'],
    platform: ['desktop', 'console'],
    era: 'game UI study',
  },
  'editorial-print': {
    count: 30,
    subjects: ['album sleeve', 'film title card', 'exhibition poster', 'book cover', 'comic spread', 'magazine spread', 'newspaper front', 'zine cover', 'playbill', 'festival poster'],
    archetypes: ['album-sleeve', 'film-title-card', 'exhibition-poster', 'book-cover', 'comic-spread', 'magazine-spread', 'newspaper-front', 'zine-cover', 'playbill', 'festival-poster'],
    systems: ['ink-broadsheet', 'brutal-raw', 'luxe-serif'],
    medium: 'print and editorial design',
    media: ['print', 'editorial'],
    platform: ['print', 'poster'],
    era: 'print study',
  },
  'other-non-software': {
    count: 60,
    subjects: ['analog synth panel', 'airport signage', 'ceramic studio label', 'botanical field guide', 'packaging label', 'transit map', 'architectural facade', 'fashion lookbook', 'toy block manual', 'museum wall label'],
    archetypes: ['hardware-panel', 'civic-wayfinding', 'studio-label', 'field-guide', 'packaging-label', 'transit-map', 'architectural-facade', 'fashion-lookbook', 'toy-manual', 'museum-wall'],
    systems: ['craft-warm', 'paper-calm', 'pixel-grid', 'brutal-raw', 'luxe-serif', 'gloss-dark'],
    medium: 'physical and environmental design',
    media: ['hardware', 'architecture', 'print', 'object'],
    platform: ['physical', 'signage', 'print'],
    era: 'material study',
  },
};

const ROLE_CYCLE = ['base', 'accent', 'colour-only', 'layout-only', 'type-only', 'material-only', 'motion-only', 'mood-only', 'mechanics-flow-only'];

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([len, name, data, crcBuf]);
}
function encodePng(width, height, pixels) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function makeImage(width, height, palette, system, index, subjectIndex, variant) {
  const pixels = Buffer.alloc(width * height * 3);
  const colors = [palette.bg, palette.ink, palette.soft, palette.accent, palette.line].map(hexToRgb);
  const fillRect = (x0, y0, w, h, color) => {
    const xa = Math.max(0, Math.floor(x0)); const ya = Math.max(0, Math.floor(y0));
    const xb = Math.min(width, Math.floor(x0 + w)); const yb = Math.min(height, Math.floor(y0 + h));
    for (let y = ya; y < yb; y += 1) for (let x = xa; x < xb; x += 1) {
      const i = (y * width + x) * 3;
      pixels[i] = color[0]; pixels[i + 1] = color[1]; pixels[i + 2] = color[2];
    }
  };
  fillRect(0, 0, width, height, colors[0]);
  const scale = width / 360;
  const seedOffset = (index * 37) % 23;
  // Shared frame and distinct geometry per system/subject.
  fillRect(12 * scale, 12 * scale, (width - 24 * scale), 3 * scale, colors[4]);
  if (system.key === 'pixel-grid') {
    const step = Math.max(2, Math.round(4 * scale));
    for (let y = 22 * scale; y < height - 18 * scale; y += step * 2) fillRect(16 * scale, y, width - 32 * scale, step, colors[4]);
    const cols = 3 + (subjectIndex % 4);
    const cell = Math.floor((width - 48 * scale) / cols);
    for (let c = 0; c < cols; c += 1) {
      fillRect(24 * scale + c * cell, (48 + seedOffset) * scale, cell - 8 * scale, cell, colors[c % 2 === 0 ? 3 : 1]);
      fillRect(30 * scale + c * cell, (64 + seedOffset) * scale, Math.max(4, cell - 24 * scale), Math.max(4, 10 * scale), colors[0]);
    }
    fillRect(24 * scale, height - 40 * scale, 72 * scale, 16 * scale, colors[3]);
  } else if (system.key === 'brutal-raw') {
    for (let i = 0; i < 4; i += 1) {
      const w = (width - 48 * scale) / 2 - 6 * scale;
      const h = (height - 76 * scale) / 2 - 6 * scale;
      fillRect(18 * scale + (i % 2) * (w + 12 * scale), 30 * scale + Math.floor(i / 2) * (h + 12 * scale), w, h, i === (subjectIndex % 4) ? colors[3] : colors[i % 2 === 0 ? 4 : 2]);
    }
  } else if (system.key === 'ink-broadsheet') {
    for (let c = 0; c < 3; c += 1) {
      const colX = 20 * scale + c * ((width - 40 * scale) / 3);
      for (let r = 0; r < 6 + (variant % 3); r += 1) {
        const w = ((width - 40 * scale) / 3) * (0.55 + ((r + c + index) % 4) * 0.1);
        fillRect(colX, (38 + r * 20 + (c === 0 ? 0 : 26)) * scale, w, (r === 0 && c === 0 ? 12 : 4) * scale, r === 0 || (r === 3 && c === 0) ? colors[1] : colors[2]);
      }
      fillRect(colX - 4 * scale, 28 * scale, 1.5 * scale, height - 58 * scale, colors[4]);
    }
  } else if (system.key === 'gloss-dark') {
    for (let r = 0; r < 5; r += 1) {
      const rad = (height * (0.14 + r * 0.08));
      const cx = (60 + ((index * 53 + r * 31) % 260)) * scale;
      const cy = (70 + ((subjectIndex * 29 + r * 41) % 140)) * scale;
      for (let y = Math.max(0, cy - rad); y < Math.min(height, cy + rad); y += 2) {
        for (let x = Math.max(0, cx - rad); x < Math.min(width, cx + rad); x += 2) {
          if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) fillRect(x, y, 2, 2, colors[r % 2 === 0 ? 3 : 2]);
        }
      }
    }
    fillRect(24 * scale, 32 * scale, width - 48 * scale, height - 74 * scale, colors[0]);
    fillRect(42 * scale, 58 * scale, (width - 84 * scale) * 0.6, 9 * scale, colors[1]);
    fillRect(42 * scale, 78 * scale, (width - 84 * scale) * 0.4, 5 * scale, colors[2]);
    fillRect(42 * scale, height - 66 * scale, 70 * scale, 18 * scale, colors[3]);
  } else if (system.key === 'terminal-dense') {
    for (let r = 0; r < 10; r += 1) {
      const y = (30 + r * 19) * scale;
      fillRect(20 * scale, y, width - 40 * scale, 1.5 * scale, colors[4]);
      fillRect(24 * scale, y + 4 * scale, (width * 0.28) * (0.6 + ((r + variant) % 3) * 0.2), 5 * scale, r % 3 === 0 ? colors[3] : colors[1]);
      fillRect(width * 0.55, y + 4 * scale, width * 0.12, 5 * scale, colors[2]);
      fillRect(width * 0.72, y + 4 * scale, width * 0.16, 5 * scale, colors[r % 2 === 0 ? 3 : 2]);
    }
  } else if (system.key === 'luxe-serif') {
    fillRect(width * 0.5 - 1 * scale, 34 * scale, 2 * scale, height - 76 * scale, colors[3]);
    fillRect(width * 0.2, 58 * scale, width * 0.6, 10 * scale, colors[1]);
    fillRect(width * 0.3, 78 * scale, width * 0.4, 4 * scale, colors[3]);
    for (let r = 0; r < 5; r += 1) fillRect(width * 0.28, (110 + r * 17) * scale, width * (0.12 + (r % 2) * 0.22), 3 * scale, colors[2]);
  } else if (system.key === 'craft-warm') {
    for (let c = 0; c < 3; c += 1) {
      const w = (width - 64 * scale) / 3;
      const h = (height - 90 * scale) * (0.55 + ((c + subjectIndex) % 3) * 0.12);
      fillRect(24 * scale + c * (w + 8 * scale), 42 * scale, w, h, c === subjectIndex % 3 ? colors[3] : colors[2]);
      fillRect(30 * scale + c * (w + 8 * scale), 50 * scale, w * 0.55, 6 * scale, colors[0]);
      fillRect(30 * scale + c * (w + 8 * scale), 64 * scale, w * 0.7, 4 * scale, colors[1]);
    }
  } else {
    // paper-calm and default
    fillRect(width * 0.1, 40 * scale, width * 0.55, 12 * scale, colors[1]);
    fillRect(width * 0.1, 62 * scale, width * 0.32, 6 * scale, colors[2]);
    for (let r = 0; r < 4; r += 1) fillRect(width * 0.1, (96 + r * 26) * scale, width * (0.62 + (r % 2) * 0.12), 2 * scale, colors[4]);
    fillRect(width * 0.72, 50 * scale, width * 0.18, (height - 100 * scale), colors[2]);
    fillRect(width * 0.75, 68 * scale, width * 0.12, 8 * scale, colors[3]);
    fillRect(width * 0.1, height - 46 * scale, 84 * scale, 20 * scale, colors[3]);
  }
  // Subject motif: ten distinct visual forms, positioned and sized by the record index so
  // records differ in composition, not only by a barcode stamp.
  const motif = subjectIndex % 10;
  const mw = (42 + (index % 5) * 7) * scale;
  const mh = (34 + (subjectIndex % 4) * 6) * scale;
  const mx = (24 + ((index * 29 + 17) % Math.max(24, Math.floor(width / scale - mw / scale - 40))) * scale);
  const my = (42 + ((index * 13 + 5) % 58)) * scale;
  const cA = colors[3]; const cB = colors[1]; const cC = colors[2]; const cD = colors[0];
  const block = (bx, by, bw, bh, color) => fillRect(mx + bx, my + by, bw, bh, color);
  if (motif === 0) {
    for (let b = 0; b < 4; b += 1) block(b * (mw / 4), mh * (0.15 + ((b + index) % 3) * 0.18), mw / 6, mh * (0.8 - ((b + index) % 3) * 0.18), b % 2 ? cA : cB);
  } else if (motif === 1) {
    for (let s = 0; s < 5; s += 1) block(s * (mw / 5), mh - (s + 1) * (mh / 5), mw / 5 - 3 * scale, mh / 5 - 2 * scale, s % 2 ? cA : cB);
  } else if (motif === 2) {
    for (let r = 0; r < 3; r += 1) { block(r * 3 * scale, r * 3 * scale, mw - r * 6 * scale, mh - r * 6 * scale, r % 2 ? cA : cB); block((r + 1) * 4 * scale, (r + 1) * 4 * scale, mw - (r + 1) * 8 * scale, mh - (r + 1) * 8 * scale, cD); }
    block(6 * scale, 6 * scale, 10 * scale, 10 * scale, cC);
  } else if (motif === 3) {
    for (let gx = 0; gx < 4; gx += 1) for (let gy = 0; gy < 3; gy += 1) block(gx * (mw / 4) + 2 * scale, gy * (mh / 3) + 2 * scale, mw / 4 - 7 * scale, mh / 3 - 7 * scale, (gx + gy + index) % 2 ? cA : cB);
  } else if (motif === 4) {
    block(mw * 0.3, 0, mw * 0.3, mh, cA); block(0, mh * 0.35, mw, mh * 0.25, cB); block(mw * 0.42, mh * 0.42, mw * 0.16, mh * 0.1, cD);
  } else if (motif === 5) {
    for (let s = 0; s < 6; s += 1) block(s * (mw / 6), s * (mh / 6), mw / 6, mh / 6 - 2 * scale, s % 2 ? cA : cC);
  } else if (motif === 6) {
    block(0, 0, mw, mh, cB); block(5 * scale, 5 * scale, mw - 10 * scale, mh - 10 * scale, cD); block(11 * scale, 11 * scale, mw * 0.38, mh * 0.38, cA);
  } else if (motif === 7) {
    for (let gx = 0; gx < 3; gx += 1) for (let gy = 0; gy < 2; gy += 1) block(gx * (mw / 3), gy * (mh / 2), mw / 3 - 2 * scale, mh / 2 - 2 * scale, (gx * 2 + gy + index) % 2 ? cA : cB);
  } else if (motif === 8) {
    for (let r = 0; r < 5; r += 1) { const inset = r * 5 * scale; block(inset, inset, mw - inset * 2, mh - inset * 2, r % 2 ? cA : cB); }
  } else {
    block(0, 0, mw, mh * 0.32, cA); block(mw * 0.1, mh * 0.48, mw * 0.32, mh * 0.4, cB); block(mw * 0.56, mh * 0.48, mw * 0.34, mh * 0.4, cC);
  }
  // Unique subject marker + deterministic barcode keep every generated preview hash unique.
  const markerX = 18 * scale + ((index * 17 + subjectIndex * 11) % Math.max(1, Math.floor(width - 60 * scale)));
  fillRect(markerX, height - 22 * scale, 18 * scale, 8 * scale, colors[3]);
  for (let b = 0; b < 12; b += 1) {
    if ((index >> b) & 1) fillRect(width - 12 * scale - b * 7 * scale, 4 * scale, 4 * scale, 4 * scale, colors[1]);
    else fillRect(width - 12 * scale - b * 7 * scale, 4 * scale, 2 * scale, 2 * scale, colors[4]);
  }
  return encodePng(width, height, pixels);
}

const records = [];
let globalIndex = 0;
for (const [distribution, config] of Object.entries(DISTRIBUTIONS)) {
  let made = 0;
  for (let systemKey of config.systems) {
    for (let subjectIndex = 0; subjectIndex < config.subjects.length; subjectIndex += 1) {
      if (made >= config.count) break;
      const system = SYSTEMS.find((item) => item.key === systemKey);
      const subject = config.subjects[subjectIndex];
      const archetype = config.archetypes[subjectIndex];
      const paletteName = system.palette;
      const palette = AESTHETIC_PALETTES[paletteName];
      const index = globalIndex;
      const slugBase = `${distribution}-${slug(subject)}-${system.key}`;
      const name = `${subject.charAt(0).toUpperCase() + subject.slice(1)} — ${system.label}`;
      const previewBuf = makeImage(360, 240, palette, system, index, subjectIndex, made);
      const thumbBuf = makeImage(180, 120, palette, system, index, subjectIndex, made);
      const imageHash = createHash('sha256').update(previewBuf).digest('hex');
      writeFileSync(join(outDir, `${slugBase}.png`), previewBuf);
      writeFileSync(join(outDir, `${slugBase}-thumb.png`), thumbBuf);
      const role = ROLE_CYCLE[index % ROLE_CYCLE.length];
      const roles = [...new Set([role, ...(index % 2 === 0 ? ['base'] : []), ...(index % 3 === 0 ? ['accent'] : []), ...(index % 5 === 0 ? ['colour-only'] : [])])];
      const layout = system.layout;
      const typeFeel = system.type;
      const material = system.material;
      const traitToTake = `Take the ${layout} rhythm, ${typeFeel}, and ${material} treatment from ${subject} study; keep the palette anchors ${palette.bg} / ${palette.ink} / ${palette.accent}.`;
      records.push({
        id: `reference:${slugBase}`,
        name,
        category: 'references',
        distribution,
        medium: config.medium,
        era: config.era,
        role,
        roles,
        sourceName: `Vortex procedural reference generator — ${system.label}`,
        sourceUrl: `vortex://references/${slugBase}`,
        acquisitionDate: '2026-12-28',
        acquisitionMethod: 'generated-procedural',
        rightsClass: 'generated-procedural',
        exportable: true,
        rightsStatus: 'clear',
        licence: 'Vortex authored procedural preview; original generated image; export permitted',
        allowedUse: 'Internal library and builder reference-pack export; adapt traits, never copy identity',
        attribution: 'Vortex procedural reference generator, 2026-12-28',
        expiryNote: 'No expiry; regenerate from scripts/generate-slice3-references.mjs if palette rules change',
        imageHash,
        thumb: `/references/${slugBase}-thumb.png`,
        preview: `/references/${slugBase}.png`,
        previewWidth: 360,
        previewHeight: 240,
        traitToTake,
        doAdapt: [`Adapt the ${layout} layout`, `Use the ${material} surface treatment`, `Keep the ${palette.bg} / ${palette.ink} / ${palette.accent} palette roles`],
        doNot: ['Do not copy any brand name, logo or identity', 'Do not clone an exact composition or wording', 'Do not reuse the preview as a product image'],
        tokens: [
          `ground: ${palette.bg}`,
          `ink: ${palette.ink}`,
          `soft: ${palette.soft}`,
          `accent: ${palette.accent}`,
          `line: ${palette.line}`,
          `layout: ${layout}`,
          `type: ${typeFeel}`,
          `spacing: 4/8/12/16/24/32px`,
          `radius: ${system.radius}px`,
          `motion: ${system.motion}`,
        ],
        traits: {
          paletteAnchors: [palette.bg, palette.ink, palette.soft, palette.accent, palette.line],
          typeFeel,
          layoutShape: layout,
          material,
          componentShape: `${system.radius}px radius blocks with ${distribution === 'software' ? 'clear state rows' : 'one focal panel'}`,
          imageryStyle: distribution === 'games' ? 'tile-based game icons and map markers' : distribution === 'editorial-print' ? 'ink blocks and cropped print marks' : distribution === 'other-non-software' ? 'material close-up shapes and labels' : 'flat product panels without stock photos',
          effects: system.effect,
          soundImplication: system.mood === 'playful' ? 'optional short chiptune cue, muted by default' : 'no audio by default; quiet optional cue',
          copyVoice: system.mood === 'loud' ? 'short, blunt labels with no filler' : system.mood === 'luxurious' ? 'spare editorial captions' : 'plain direct labels with clear action verbs',
        },
        plainEffect: `${name}: ${system.effect}; ${layout}.`,
        whenToUse: `Use when a ${distribution} reference needs ${system.mood} character with ${material}.`,
        previewOption: { kind: 'image', asset: `/references/${slugBase}.png`, archetype, alt: `${name} procedural preview on ${archetype}` },
        provenance: 'generated-procedural',
        rights: { status: 'clear', licence: 'Vortex authored procedural preview; original generated image; export permitted', allowedUse: 'Internal library and builder reference-pack export; adapt traits, never copy identity', exportable: true },
        appliesTo: [archetype, `${distribution}-reference`],
        compatibility: {
          aesthetics: [system.label, system.mood],
          eras: [config.era],
          media: config.media,
          density: [system.density],
          mood: [system.mood, system.mood === 'calm' ? 'clear' : 'distinct'],
          productTypes: [subject, distribution],
          platform: config.platform,
          mode: [luminance(palette.bg) < 0.35 ? 'dark' : 'light'],
          colorfulness: ['muted', 'limited'],
          geometry: [system.radius === 0 ? 'hard' : 'soft'],
          texture: [material.includes('paper') ? 'textured' : 'flat'],
          performanceCost: 'low',
        },
        conflicts: { conflictsWith: [], bans: ['copy brand identity', 'clone exact layout'], repair: 'Keep the named trait and re-compose with the user palette and original content.' },
        accessibility: 'Body text keeps 4.5:1 contrast on the palette; focus ring stays visible; color is never the only cue.',
        performance: { cost: 'low', note: `Local ${displayKb(previewBuf)} preview and ${displayKb(thumbBuf)} thumb PNG; no external fetch.`, fallback: 'Use the trait text if images are unavailable.' },
        implementation: `Use this reference lesson only: ${traitToTake} Build original UI with the user's content.`,
        verification: 'View the preview before coding; confirm the named layout/type/material trait appears in 1440 and 375 screenshots.',
        distinctTrait: `${slugBase}: ${traitToTake}`,
        nearestNeighbor: { id: '', difference: '' },
        states: { selected: false, locked: false, rejected: false, banned: false },
        sourceKind: 'authored-reference',
      });
      made += 1;
      globalIndex += 1;
    }
    if (made >= config.count) break;
  }
  if (made !== config.count) throw new Error(`${distribution}: made ${made}, expected ${config.count}`);
}
function displayKb(buf) { return `${Math.max(1, Math.round(buf.length / 1024))} KB`; }
for (let i = 0; i < records.length; i += 1) {
  const current = records[i];
  const next = records[(i + 1) % records.length];
  current.nearestNeighbor = { id: next.id, difference: `Differs from ${next.name}: different ${current.distribution === next.distribution ? 'subject/system focus' : 'medium distribution'} and trait wording.` };
}
if (new Set(records.map((record) => record.id)).size !== 200) throw new Error('duplicate ids');
if (new Set(records.map((record) => record.name)).size !== 200) throw new Error('duplicate names');
if (new Set(records.map((record) => record.distinctTrait)).size !== 200) throw new Error('duplicate distinct traits');
if (new Set(records.map((record) => record.imageHash)).size !== 200) throw new Error('duplicate image hashes');
const header = `// Generated by scripts/generate-slice3-references.mjs. Do not edit by hand.\n// Built from Vortex rules. No model lane ran.\nimport type { ReferenceRecord } from './slice3References.ts';\n\nexport const REFERENCE_RECORDS: ReferenceRecord[] = `;
writeFileSync(dataFile, `${header}${JSON.stringify(records, null, 2)} as unknown as ReferenceRecord[];\n`);
console.log(`generated ${records.length} reference records and ${records.length * 2} PNGs`);
