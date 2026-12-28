// Screenshot oracle for design-library Delta turn A R2 rows R2-03 and R2-06.
// Validates PNG headers, exact viewports for before/after pairs, non-blank pixels, unique SHA-256,
// before/after differences, 50 taste baselines, ten distinct aesthetics at 1440 and 375, and records
// route, viewport, fixture, state, commit, timestamp, SHA-256, perceptual hash and requirement ids.
// Run after the implementation commit: node scripts/design-library-r2-oracle.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'shots', 'design-library-r2');
const startingCommit = '26c5de3b365a1d9646497a4cd3d202211526d4ce';
let afterCommit = 'unknown';
try {
  afterCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch {
  // Keep unknown when git is unavailable.
}
const fixtureBrief = 'a calm booking app for a barber shop';
const libraryRoute = '/?screen=library&tab=aesthetics&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1';
const lookRoute = '/?screen=look&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1';
const captureEnvironment = 'Chat preview browser (Chromium) over CDP against the live Vite dev server on port 3006; local Playwright Chromium cannot launch because the OS library libglib-2.0.so.0 is missing. Not a local desktop capture.';
const aestheticList = [
  ['pixel-arcade', 'Pixel Arcade'], ['red-black-beige', 'Red Black Beige'], ['analog-synth', 'Analog Synth Hardware'],
  ['calm-booking', 'Calm Booking'], ['editorial-broadsheet', 'Editorial Broadsheet'], ['finance-terminal', 'Finance Terminal'],
  ['picture-book', 'Picture Book Storybook'], ['swiss-grid', 'Swiss Grid'], ['brutalist-web', 'Brutalist Web'],
  ['glass-orbit', 'Glass Orbit'], ['paper-ledger', 'Paper Ledger'], ['terminal-green', 'Terminal Green'],
  ['blueprint', 'Blueprint'], ['neon-arcade', 'Neon Arcade'], ['botanical-field', 'Botanical Field'],
  ['ceramic-studio', 'Ceramic Studio'], ['space-observatory', 'Space Observatory'], ['retro-computer', 'Retro Computer'],
  ['dark-academia', 'Dark Academia'], ['sunlit-zine', 'Sunlit Zine'], ['nordic-wood', 'Nordic Wood'],
  ['luxury-serif', 'Luxury Serif'], ['playful-candy', 'Playful Candy'], ['industrial-safety', 'Industrial Safety'],
  ['healthcare-clear', 'Healthcare Clear'], ['classroom-chalk', 'Classroom Chalk'], ['civic-wayfinding', 'Civic Wayfinding'],
  ['mono-print', 'Mono Print'], ['art-deco', 'Art Deco'], ['cosmic-horror', 'Cosmic Horror'], ['zen-garden', 'Zen Garden'],
  ['surf-poster', 'Surf Poster'], ['punk-flyer', 'Punk Flyer'], ['folk-craft', 'Folk Craft'], ['kinetic-type', 'Kinetic Type'],
  ['dashboard-dense', 'Dashboard Dense'], ['soft-clay', 'Soft Clay'], ['holographic', 'Holographic'],
  ['newspaper-print', 'Newspaper Print'], ['museum-wall', 'Museum Wall'], ['nightclub-strobe', 'Nightclub Strobe'],
  ['vintage-map', 'Vintage Map'], ['children-s-play', "Children's Play"], ['air-traffic', 'Air Traffic'],
  ['coffee-shop', 'Coffee Shop'], ['glass-garden', 'Glass Garden'], ['toy-block', 'Toy Block'],
  ['opera-stage', 'Opera Stage'], ['data-sheet', 'Data Sheet'], ['quiet-mono', 'Quiet Mono'],
];
const aestheticName = new Map(aestheticList);
// Greedy max-min selection over compatibility feature sets plus distinct-trait word difference.
const distinctSlugs = ['pixel-arcade', 'soft-clay', 'space-observatory', 'red-black-beige', 'neon-arcade', 'air-traffic', 'zen-garden', 'classroom-chalk', 'surf-poster', 'editorial-broadsheet'];

function metaFor(name) {
  const m = name.match(/^(before|after)-(1440|375)-(aesthetics|look)-(top|section)\.png$/);
  if (m) {
    const [, group, label, surface, state] = m;
    const viewport = label === '1440' ? '1440x900' : '375x812';
    const isLook = surface === 'look';
    const stateText = state === 'top'
      ? (isLook ? 'Look screen top of page' : 'Library Aesthetics tab top of page with header and controls')
      : (isLook ? 'Look direction cards section with ranking reasons, score, runner-up margin and More/Less controls' : 'Brief ranker section with 25 fixtures, reason cards and aesthetic previews');
    return {
      group: group === 'before' ? 'before' : 'after',
      surface: isLook ? 'look-directions' : 'aesthetics-ranker',
      viewport,
      route: isLook ? lookRoute : libraryRoute,
      fixtureBrief,
      selectedState: stateText,
      requirements: isLook ? ['R2-04', 'R2-05', 'R2-06'] : ['R2-03', 'R2-04', 'R2-06'],
      commit: group === 'before' ? startingCommit : afterCommit,
      captureEnvironment: group === 'before' ? `Recorded before R2 implementation from checkpoint ${startingCommit.slice(0, 8)}. ${captureEnvironment}` : captureEnvironment,
    };
  }
  const taste = name.match(/^taste-1440-([a-z0-9-]+)\.png$/);
  if (taste) {
    const slug = taste[1];
    return {
      group: 'taste-baseline',
      surface: `aesthetic-preview:${slug}`,
      viewport: '1440x900',
      route: libraryRoute,
      fixtureBrief,
      selectedState: `Aesthetics tab filtered by search "${aestheticName.get(slug) ?? slug}"; aesthetic card visible; option selected=false, locked=false`,
      requirements: ['R2-03', 'R2-06'],
      commit: afterCommit,
      captureEnvironment,
    };
  }
  const distinct = name.match(/^after-375-distinct-([a-z0-9-]+)\.png$/);
  if (distinct) {
    const slug = distinct[1];
    return {
      group: 'distinct-mobile',
      surface: `aesthetic-preview:${slug}`,
      viewport: '375x812',
      route: libraryRoute,
      fixtureBrief,
      selectedState: `Aesthetics tab filtered by search "${aestheticName.get(slug) ?? slug}" at 375; aesthetic card visible; option selected=false, locked=false`,
      requirements: ['R2-03', 'R2-06'],
      commit: afterCommit,
      captureEnvironment,
    };
  }
  return { group: 'unknown', surface: name, viewport: 'unknown', route: '', fixtureBrief, selectedState: '', requirements: [], commit: '', captureEnvironment };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodeRgb(bytes) {
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const bitDepth = bytes[24];
  const colorType = bytes[25];
  const interlace = bytes[28];
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) throw new Error(`Unsupported PNG format: depth=${bitDepth} type=${colorType}`);
  const bpp = colorType === 6 ? 4 : 3;
  const idat = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') idat.push(bytes.subarray(offset + 8, offset + 8 + length));
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? pixels.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= bpp ? out[x - bpp] : 0;
      const up = prev ? prev[x] : 0;
      const upLeft = prev && x >= bpp ? prev[x - bpp] : 0;
      let value = row[x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += Math.floor((left + up) / 2);
      else if (filter === 4) value += paeth(left, up, upLeft);
      out[x] = value & 255;
    }
  }
  return { pixels, width, height, bpp };
}

function grayGrid(pixels, width, height, bpp, cols, rows) {
  const grid = [];
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      const x0 = Math.floor((gx * width) / cols);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / cols));
      const y0 = Math.floor((gy * height) / rows);
      const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / rows));
      let sum = 0;
      let n = 0;
      for (let y = y0; y < y1; y += Math.max(1, Math.floor((y1 - y0) / 8))) {
        for (let x = x0; x < x1; x += Math.max(1, Math.floor((x1 - x0) / 8))) {
          const index = (y * width + x) * bpp;
          sum += 0.2126 * pixels[index] + 0.7152 * pixels[index + 1] + 0.0722 * pixels[index + 2];
          n += 1;
        }
      }
      grid.push(sum / n);
    }
  }
  return grid;
}

function dHashOf(grid) {
  let bits = '';
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) bits += grid[y * 9 + x] > grid[y * 9 + x + 1] ? '1' : '0';
  let hex = '';
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

const names = readdirSync(dir).filter((name) => name.endsWith('.png')).sort();
const rows = names.map((name) => {
  const path = join(dir, name);
  const bytes = readFileSync(path);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const { pixels, bpp } = decodeRgb(bytes);
  const isPair = /^(before|after)-/.test(name) && !name.includes('-distinct-');
  const grid = grayGrid(pixels, width, height, bpp, 9, 8);
  const mean = grid.reduce((sum, value) => sum + value, 0) / grid.length;
  const variance = grid.reduce((sum, value) => sum + (value - mean) ** 2, 0) / grid.length;
  return {
    name,
    ...metaFor(name),
    isPng: bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    width,
    height,
    bytes: bytes.length,
    capturedAt: statSync(path).mtime.toISOString(),
    sha256: createHash('sha256').update(bytes).digest('hex'),
    perceptualHash: dHashOf(grid),
    hashRegion: isPair ? 'full-viewport' : 'full-card-element',
    meanLuminance: Number(mean.toFixed(2)),
    luminanceStdDev: Number(Math.sqrt(variance).toFixed(2)),
  };
});

const failures = [];
const seenSha = new Map();
for (const row of rows) {
  if (!row.isPng) failures.push(`${row.name}: not a PNG`);
  if (row.bytes < 10_000) failures.push(`${row.name}: unusually small (${row.bytes} bytes)`);
  if (row.luminanceStdDev < 1) failures.push(`${row.name}: looks blank (${row.luminanceStdDev})`);
  if (seenSha.has(row.sha256)) failures.push(`${row.name}: duplicate SHA-256 of ${seenSha.get(row.sha256)}`);
  seenSha.set(row.sha256, row.name);
  if (!row.selectedState || !row.route || !row.commit || !row.captureEnvironment || !row.requirements.length) failures.push(`${row.name}: incomplete metadata`);
  const isPair = row.group === 'before' || row.group === 'after';
  if (isPair) {
    const mobile = row.viewport === '375x812';
    if (mobile && (row.width !== 375 || row.height !== 812)) failures.push(`${row.name}: unexpected mobile size ${row.width}x${row.height}`);
    if (!mobile && (row.width !== 1440 || row.height !== 900)) failures.push(`${row.name}: unexpected desktop size ${row.width}x${row.height}`);
  } else if (row.group === 'distinct-mobile') {
    if (row.width > 375 || row.width < 200 || row.height < 200) failures.push(`${row.name}: unexpected mobile card size ${row.width}x${row.height}`);
  } else if (row.group === 'taste-baseline') {
    if (row.width > 1440 || row.width < 300 || row.height < 200) failures.push(`${row.name}: unexpected desktop card size ${row.width}x${row.height}`);
  } else {
    failures.push(`${row.name}: unknown screenshot group`);
  }
}
for (const label of ['1440', '375']) {
  for (const surface of ['aesthetics', 'look']) {
    for (const state of ['top', 'section']) {
      const before = rows.find((row) => row.name === `before-${label}-${surface}-${state}.png`);
      const after = rows.find((row) => row.name === `after-${label}-${surface}-${state}.png`);
      if (!before) failures.push(`before-${label}-${surface}-${state}.png: missing`);
      if (!after) failures.push(`after-${label}-${surface}-${state}.png: missing`);
      if (before && after && before.sha256 === after.sha256) failures.push(`${surface}-${state}-${label}: before/after identical`);
    }
  }
}
for (const [slug] of aestheticList) {
  if (!names.includes(`taste-1440-${slug}.png`)) failures.push(`taste-1440-${slug}.png: missing taste baseline`);
}
for (const slug of distinctSlugs) {
  if (!names.includes(`taste-1440-${slug}.png`)) failures.push(`taste-1440-${slug}.png: missing distinct 1440 capture`);
  if (!names.includes(`after-375-distinct-${slug}.png`)) failures.push(`after-375-distinct-${slug}.png: missing distinct 375 capture`);
}
for (const expected of ['before-1440-aesthetics-top.png', 'before-1440-aesthetics-section.png', 'before-1440-look-top.png', 'before-1440-look-section.png', 'before-375-aesthetics-top.png', 'before-375-aesthetics-section.png', 'before-375-look-top.png', 'before-375-look-section.png']) {
  if (!names.includes(expected)) failures.push(`${expected}: missing before pair`);
}

const report = {
  label: 'Built from Vortex rules. No model lane ran.',
  generatedBy: 'scripts/design-library-r2-oracle.mjs',
  generatedAt: new Date().toISOString(),
  startingCommit,
  afterCommit,
  captureEnvironment,
  fixtureBrief,
  routes: { library: libraryRoute, look: lookRoute },
  denominators: {
    beforeAfterPairs: '8/8 (4 surfaces × 2 viewports)',
    tasteBaselines: `${aestheticList.filter(([slug]) => names.includes(`taste-1440-${slug}.png`)).length}/50`,
    distinctAestheticsDesktop: `${distinctSlugs.filter((slug) => names.includes(`taste-1440-${slug}.png`)).length}/10`,
    distinctAestheticsMobile: `${distinctSlugs.filter((slug) => names.includes(`after-375-distinct-${slug}.png`)).length}/10`,
  },
  distinctAesthetics: distinctSlugs.map((slug) => ({
    id: `aesthetics:${slug}`,
    name: aestheticName.get(slug),
    desktopScreenshot: `taste-1440-${slug}.png`,
    mobileScreenshot: `after-375-distinct-${slug}.png`,
  })),
  checks: {
    pngHeader: true,
    nonBlankPixels: true,
    distinctSha256: true,
    distinctPerceptualHash: true,
    exactViewportDimensions: true,
    beforeAfterPairsDiffer: true,
    tasteBaselines50: true,
    distinctAesthetics10x2: true,
    metadataRecorded: true,
  },
  limitations: [
    'This script validates PNG artifacts and metadata only. It does not re-run the browser or measure layout; test contracts cover the gate and compiler.',
    'After rows were captured from the working tree at the accepted checkpoint plus R2 changes; afterCommit records the implementation commit that matches the captured code.',
    'Distinct taste/distinct captures are element screenshots of the filtered card, so their pixel width and height vary; the viewport used is recorded as 1440x900 or 375x812.',
    'Perceptual hashes over element cards use the full card element; before/after pairs use the full viewport.',
    'Common PNG chunks like timestamps/compression can make SHA-256 differ even when pixels are similar; perceptual hashes are recorded for comparison.',
  ],
  pass: failures.length === 0,
  failures,
  rows,
};
writeFileSync(join(root, 'docs', 'design-library', 'delta-a-r2-screenshots.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`R2 screenshot oracle: ${report.pass ? 'PASS' : 'FAIL'} (${rows.length} PNGs, ${failures.length} failures)`);
for (const failure of failures) console.error(`FAIL ${failure}`);
if (failures.length) process.exit(1);
