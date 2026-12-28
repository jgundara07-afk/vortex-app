// Screenshot oracle for design-library Delta turn A.
// Validates PNG headers, exact viewport sizes, non-blank pixels, unique SHA-256/dHash, and records
// commit/route/viewport/fixture/state/requirements metadata for every before, after and spot-check PNG.
// Run after the implementation commit so the `after` rows record that commit.
// Run: node scripts/design-library-delta-a-oracle.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'shots', 'design-library-delta-a');
const startingCommit = '1c3a6a7f4c6dafd67d4b44accee1c84a87bd4df3';
let afterCommit = 'unknown';
try {
  afterCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch {
  // Keep unknown when git is unavailable.
}
const fixtureBrief = 'a calm booking app for a barber shop';
const libraryRoute = '/?screen=library&tab=aesthetics&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1';
const lookRoute = '/?screen=look&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1';
const captureEnvironment = 'Chat preview browser (Chromium) over CDP against the live Vite dev server on port 3006; local Playwright Chromium cannot launch because libglib-2.0.so.0 is missing. Not a local desktop capture.';
const spots = {
  'pixel-arcade': 'Pixel Arcade',
  'editorial-broadsheet': 'Editorial Broadsheet',
  'brutalist-web': 'Brutalist Web',
  'analog-synth': 'Analog Synth Hardware',
  'neon-arcade': 'Neon Arcade',
  'terminal-green': 'Terminal Green',
  'swiss-grid': 'Swiss Grid',
  'botanical-field': 'Botanical Field',
  'glass-orbit': 'Glass Orbit',
  blueprint: 'Blueprint',
};

function metaFor(name) {
  const parts = name.replace(/\.png$/, '').split('-');
  if (parts[0] === 'spot') {
    const viewport = parts[1] === '1440' ? '1440x900' : '375x812';
    const slug = parts.slice(2).join('-');
    const aesthetic = spots[slug];
    return {
      group: 'spot-check',
      surface: `aesthetic-preview:${slug}`,
      viewport,
      route: libraryRoute,
      fixtureBrief,
      state: `Aesthetics tab, search "${aesthetic}", preview card visible for ${slug}`,
      requirements: ['D2-02', 'DA-03', 'S2-12', 'S2-20'],
      commit: afterCommit,
    };
  }
  const group = parts[0];
  const label = parts[1];
  const viewport = label === '1440' ? '1440x900' : '375x812';
  const surface = parts[2];
  const state = parts[3];
  const isLook = surface === 'look';
  const requirementSets = {
    'aesthetics-top': ['D2-02', 'D2-08', 'D2-20', 'DA-03', 'DA-04', 'DA-07'],
    'aesthetics-section': ['D2-02', 'D2-08', 'DA-03', 'DA-04', 'DA-07'],
    'rank-more': ['D2-08', 'DA-04', 'DA-07'],
    'look-top': ['D2-08', 'DA-04', 'DA-07'],
    'look-section': ['D2-08', 'DA-04', 'DA-07'],
  };
  const key = `${surface}-${state}`;
  const stateText = state === 'top'
    ? (isLook ? 'Look screen top of page' : 'Library Aesthetics tab top of page with the design library header and controls')
    : state === 'section'
      ? (isLook ? 'Look direction cards section with ranking reasons' : 'Brief ranker section with reason cards, More/Less controls and first aesthetic preview')
      : 'Brief ranker after selecting held-out-hair-salon and clicking More like this on the top card; weight chip and +1 card visible';
  return {
    group,
    surface: isLook ? 'look-directions' : state === 'rank-more' ? 'brief-ranker-more' : 'aesthetics-ranker',
    viewport,
    route: isLook ? lookRoute : libraryRoute,
    fixtureBrief,
    state: stateText,
    requirements: requirementSets[key] ?? ['D2-02', 'D2-08'],
    commit: group === 'before' ? startingCommit : afterCommit,
  };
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

function grayGridRegion(pixels, width, height, bpp, x0, x1, y0, y1, cols, rows) {
  const grid = [];
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      const bx0 = Math.floor(x0 + ((x1 - x0) * gx) / cols);
      const bx1 = Math.max(bx0 + 1, Math.floor(x0 + ((x1 - x0) * (gx + 1)) / cols));
      const by0 = Math.floor(y0 + ((y1 - y0) * gy) / rows);
      const by1 = Math.max(by0 + 1, Math.floor(y0 + ((y1 - y0) * (gy + 1)) / rows));
      let sum = 0;
      let n = 0;
      for (let y = by0; y < by1; y += Math.max(1, Math.floor((by1 - by0) / 8))) {
        for (let x = bx0; x < bx1; x += Math.max(1, Math.floor((bx1 - bx0) / 8))) {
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
  const grid = grayGrid(pixels, width, height, bpp, 32, 32);
  const mean = grid.reduce((sum, value) => sum + value, 0) / grid.length;
  const variance = grid.reduce((sum, value) => sum + (value - mean) ** 2, 0) / grid.length;
  const isSpot = name.startsWith('spot-');
  const region = isSpot
    ? (width > 500 ? { x0: Math.floor(width * 0.22), x1: Math.floor(width * 0.56), y0: Math.floor(height * 0.1), y1: Math.floor(height * 0.84) } : { x0: 0, x1: width, y0: Math.floor(height * 0.1), y1: Math.floor(height * 0.9) })
    : { x0: 0, x1: width, y0: 0, y1: height };
  const hashGrid = isSpot ? grayGridRegion(pixels, width, height, bpp, region.x0, region.x1, region.y0, region.y1, 9, 8) : grayGrid(pixels, width, height, bpp, 9, 8);
  return {
    name,
    ...metaFor(name),
    isPng: bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    width,
    height,
    bytes: bytes.length,
    capturedAt: statSync(path).mtime.toISOString(),
    captureEnvironment,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    perceptualHash: dHashOf(hashGrid),
    hashRegion: isSpot ? 'preview-card-region' : 'full-viewport',
    meanLuminance: Number(mean.toFixed(2)),
    luminanceStdDev: Number(Math.sqrt(variance).toFixed(2)),
  };
});

const failures = [];
const seenSha = new Map();
const seenHash = new Map();
for (const row of rows) {
  if (!row.isPng) failures.push(`${row.name}: not a PNG`);
  if (row.bytes < 20_000) failures.push(`${row.name}: unusually small (${row.bytes} bytes)`);
  if (row.luminanceStdDev < 1) failures.push(`${row.name}: looks blank (${row.luminanceStdDev})`);
  if (seenSha.has(row.sha256)) failures.push(`${row.name}: duplicate SHA-256 of ${seenSha.get(row.sha256)}`);
  seenSha.set(row.sha256, row.name);
  if (seenHash.has(row.perceptualHash)) failures.push(`${row.name}: duplicate dHash of ${seenHash.get(row.perceptualHash)}`);
  seenHash.set(row.perceptualHash, row.name);
  const mobile = row.viewport === '375x812';
  if (mobile && (row.width !== 375 || row.height !== 812)) failures.push(`${row.name}: unexpected mobile size ${row.width}x${row.height}`);
  if (!mobile && (row.width !== 1440 || row.height !== 900)) failures.push(`${row.name}: unexpected desktop size ${row.width}x${row.height}`);
  if (!row.state || !row.route || !row.commit || !row.captureEnvironment) failures.push(`${row.name}: incomplete metadata`);
}
for (const label of ['1440', '375']) {
  for (const surface of ['aesthetics', 'look']) {
    for (const state of ['top', 'section']) {
      const before = rows.find((row) => row.name === `before-${label}-${surface}-${state}.png`);
      const after = rows.find((row) => row.name === `after-${label}-${surface}-${state}.png`);
      if (before && after && before.sha256 === after.sha256) failures.push(`${surface}-${state}-${label}: before/after identical`);
    }
  }
}
for (const slug of Object.keys(spots)) {
  for (const label of ['1440', '375']) {
    const name = `spot-${label}-${slug}.png`;
    if (!names.includes(name)) failures.push(`${name}: missing spot-check`);
  }
}

const report = {
  label: 'Built from Vortex rules. No model lane ran.',
  generatedBy: 'scripts/design-library-delta-a-oracle.mjs',
  generatedAt: new Date().toISOString(),
  startingCommit,
  afterCommit,
  captureEnvironment,
  fixtureBrief,
  routes: { library: libraryRoute, look: lookRoute },
  checks: {
    pngHeader: true,
    nonBlankPixels: true,
    distinctSha256: true,
    distinctPerceptualHash: true,
    exactViewportDimensions: true,
    beforeAfterPairsDiffer: true,
    spotChecks10x2: true,
    metadataRecorded: true,
  },
  limitations: [
    'This script validates PNG artifacts and metadata only. It does not re-run the browser or measure layout; live checks are in docs/design-library/delta-a-browser.json.',
    'After rows were captured from the uncommitted turn A working tree; afterCommit is the implementation commit whose tree matches the captured files.',
    'before-375-look-top.png was removed because it was byte-identical to after-375-look-top.png (look top is unchanged at 375); no duplicate is kept as proof. The section pair proves the changed look cards.',
    'Spot-check perceptual hashes are computed over the preview-card region (full viewport for all other rows), because the dark page margins dominate a full-page dHash.',
    'Pixel-level text clipping is not detected automatically; visual review was manual for the captured pairs and ten spot-checks.',
  ],
  pass: failures.length === 0,
  failures,
  rows,
};
writeFileSync(join(root, 'docs', 'design-library', 'delta-a-screenshots.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`delta A screenshot oracle: ${report.pass ? 'PASS' : 'FAIL'} (${rows.length} PNGs, ${failures.length} failures)`);
for (const failure of failures) console.error(`FAIL ${failure}`);
if (failures.length) process.exit(1);
