// Generates the Slice 3 reference repository: 200 authored procedural image records + PNG previews.
// Deterministic; no network, no scraping, no model lane.
// Run: node --experimental-strip-types scripts/generate-slice3-references.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { AESTHETIC_PALETTES } from '../src/designLibrary/aestheticPalettes.ts';
import { renderReferencePixels } from './reference-renderer.mjs';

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
function makeImage(width, height, palette, system, archetype, index, subjectIndex, variant) {
  const rendered = renderReferencePixels(width, height, palette, system, archetype, index, subjectIndex, variant);
  return { buf: encodePng(width, height, rendered.pixels), elements: rendered.elements };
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
      const previewMade = makeImage(360, 240, palette, system, archetype, index, subjectIndex, made);
      const thumbMade = makeImage(180, 120, palette, system, archetype, index, subjectIndex, made);
      const previewBuf = previewMade.buf;
      const thumbBuf = thumbMade.buf;
      const structure = { archetype, elements: previewMade.elements, signature: createHash('sha256').update(`${archetype}|${previewMade.elements.join(',')}|${system.key}|${subjectIndex}`).digest('hex').slice(0, 16) };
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
        previewOption: { kind: 'image', asset: `/references/${slugBase}.png`, archetype, alt: `${name} procedural preview on ${archetype}`, structure },
        previewStructure: structure,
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
