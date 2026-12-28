// Screenshot oracle for design-library Slice 1.
// Checks PNG header dimensions, file size, SHA-256 and perceptual dHash, readback growth,
// and records route/fixture/requirement metadata for every screenshot.
// Run: node scripts/design-library-slice1-oracle.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'shots', 'design-library-slice1');
const route = '/?screen=question&idea=a%20private%20galaxy%20music%20library&demo=1';
const fixtureBrief = 'a private galaxy music library';
const metadata = {
  'after-1440-name.png': { surface: 'name-question', viewport: '1440x900', actions: 'Next through Q3..Q8 to Q9 (name second-to-last)', requirements: ['S1-05', 'S1-06', 'S1-07'] },
  'after-375-name.png': { surface: 'name-question', viewport: '375x812', actions: 'Next through Q3..Q8 to Q9 (name second-to-last)', requirements: ['S1-05', 'S1-06', 'S1-07'] },
  'after-1440-specifics.png': { surface: 'specifics-dump', viewport: '1440x900', actions: 'Skip empty name, type a dump with a ban conflict', requirements: ['S1-06', 'S1-09', 'S1-10', 'S1-11'] },
  'after-375-specifics.png': { surface: 'specifics-dump', viewport: '375x812', actions: 'Skip empty name, type a dump with a ban conflict', requirements: ['S1-06', 'S1-09', 'S1-10', 'S1-11'] },
  'after-1440-readback-working-title.png': { surface: 'readback-working-title', viewport: '1440x900', actions: 'See readback after skipped name', requirements: ['S1-07', 'S1-10', 'S1-11', 'S1-12'] },
  'after-375-readback-working-title.png': { surface: 'readback-working-title', viewport: '375x812', actions: 'See readback after skipped name', requirements: ['S1-07', 'S1-10', 'S1-11', 'S1-12'] },
  'after-1440-readback-named.png': { surface: 'readback-named', viewport: '1440x900', actions: 'Type Vaultwave in readback name field', requirements: ['S1-07', 'S1-12'] },
  'after-375-readback-named.png': { surface: 'readback-named', viewport: '375x812', actions: 'Type Vaultwave in readback name field', requirements: ['S1-07', 'S1-12'] },
  'before-1440-readback.png': { surface: 'readback-before', viewport: '1440x900', actions: 'Pre-change baseline readback', requirements: ['S1-12'] },
  'before-375-readback.png': { surface: 'readback-before', viewport: '375x812', actions: 'Pre-change baseline readback', requirements: ['S1-12'] },
};
const expected = Object.keys(metadata);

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
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format for oracle decode: depth=${bitDepth} type=${colorType} interlace=${interlace}`);
  }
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

function perceptualHash(grid) {
  // 9x8 average-luminance grid -> 64-bit difference hash.
  let bits = '';
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) bits += grid[y * 9 + x] > grid[y * 9 + x + 1] ? '1' : '0';
  }
  let hex = '';
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

function pngInfo(name) {
  const bytes = readFileSync(join(dir, name));
  const signature = bytes.subarray(0, 8).toString('hex');
  const isPng = signature === '89504e470d0a1a0a';
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const { pixels, bpp } = decodeRgb(bytes);
  const small = grayGrid(pixels, width, height, bpp, 9, 8);
  const dHash = perceptualHash(small);
  const sample = grayGrid(pixels, width, height, bpp, 32, 32);
  const mean = sample.reduce((sum, value) => sum + value, 0) / sample.length;
  const variance = sample.reduce((sum, value) => sum + (value - mean) ** 2, 0) / sample.length;
  return {
    name,
    ...metadata[name],
    route,
    fixtureBrief,
    isPng,
    width,
    height,
    bytes: bytes.length,
    sha256,
    perceptualHash: dHash,
    meanLuminance: Number(mean.toFixed(2)),
    luminanceStdDev: Number(Math.sqrt(variance).toFixed(2)),
  };
}

const rows = expected.map(pngInfo);
const failures = [];
const seen = new Map();
for (const row of rows) {
  if (!row.isPng) failures.push(`${row.name}: not a PNG`);
  if (row.bytes < 20_000) failures.push(`${row.name}: unusually small (${row.bytes} bytes)`);
  if (row.luminanceStdDev < 1) failures.push(`${row.name}: looks blank (luminance std dev ${row.luminanceStdDev})`);
  if (seen.has(row.sha256)) failures.push(`${row.name}: duplicate of ${seen.get(row.sha256)}`);
  seen.set(row.sha256, row.name);
  const before = row.name.startsWith('before-');
  const mobile = row.name.includes('-375-');
  if (!before) {
    if (mobile && ![360, 375].includes(row.width)) failures.push(`${row.name}: unexpected mobile width ${row.width}`);
    if (!mobile && ![1425, 1440].includes(row.width)) failures.push(`${row.name}: unexpected desktop width ${row.width}`);
    if (row.height < 700) failures.push(`${row.name}: height ${row.height} suggests clipping`);
  }
}
const byName = Object.fromEntries(rows.map((row) => [row.name, row]));
for (const suffix of ['1440', '375']) {
  const before = byName[`before-${suffix}-readback.png`];
  const after = byName[`after-${suffix}-readback-working-title.png`];
  if (before.width !== after.width) failures.push(`${suffix}: before/after width differs`);
  if (before.height >= after.height) failures.push(`${suffix}: readback did not grow for the closing block`);
  if (before.sha256 === after.sha256) failures.push(`${suffix}: readback image unchanged`);
}

let baseCommit = 'unknown';
try {
  baseCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch {
  // Keep unknown when git is unavailable.
}

const report = {
  label: 'Built from Vortex rules. No model lane ran.',
  generatedBy: 'scripts/design-library-slice1-oracle.mjs',
  generatedAt: new Date().toISOString(),
  baseCommit,
  captureSurface: 'live Vite dev server, Playwright, Chromium; working tree after Slice 1 changes',
  fixtureBrief,
  route,
  checks: {
    pngHeader: true,
    nonBlankPixels: true,
    distinctSha256: true,
    perceptualHashRecorded: true,
    metadataRecorded: true,
    viewportWidths: true,
    readbackGrowth: true,
  },
  relatedEvidence: {
    userSimulation: 'docs/design-library/USER-SIMULATION.md',
    graphMatchTests: 'tests/design-library-slice1.test.ts and tests/design-library-slice1.property.test.ts',
  },
  limitations: [
    'This script validates PNG artifacts only: dimensions, non-blank luminance variance, SHA-256, dHash, metadata and readback growth. It does not re-run the browser or measure horizontal overflow.',
    'Browser controls, overflow and state checks are recorded in USER-SIMULATION.md from Playwright runs; graph-match checks are in the test suite.',
    'Pixel-level text clipping is not detected automatically; visual review was manual.',
    'Route state is reached by navigating from the question screen with Playwright; state is reset on reload.',
  ],
  pass: failures.length === 0,
  failures,
  rows,
};
writeFileSync(join(root, 'docs', 'design-library', 'screenshot-oracle.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`screenshot oracle: ${report.pass ? 'PASS' : 'FAIL'} (${rows.length} PNGs, ${failures.length} failures)`);
for (const row of rows) console.log(`${row.name} ${row.width}x${row.height} ${row.bytes}B sha:${row.sha256.slice(0, 12)} dHash:${row.perceptualHash} lum:${row.meanLuminance}/${row.luminanceStdDev}`);
if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
