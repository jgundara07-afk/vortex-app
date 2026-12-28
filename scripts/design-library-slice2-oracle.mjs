// Screenshot oracle for design-library Slice 2.
// Checks PNG header, exact viewport dimensions, non-blank pixels, unique SHA-256 and dHash,
// and records surface/route/fixture/requirement metadata for every screenshot.
// It validates PNG artifacts only. Browser interaction and overflow checks are in
// docs/design-library/USER-SIMULATION-SLICE2.md and docs/design-library/slice2-simulation.json.
// Run: node scripts/design-library-slice2-oracle.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'shots', 'design-library-slice2');
const fixtureBrief = 'a calm booking app for a barber shop';
const baseRoute = '/?screen=library&tab=aesthetics&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1';
const meta = (surface, viewport, actions, requirements, route) => ({ surface, viewport, actions, requirements, route });
const metadata = {
  'after-1440-aesthetics.png': meta('aesthetic-browser', '1440x900', 'Open library on the Aesthetics tab with 9 visible cards', ['S2-01', 'S2-18', 'S2-19', 'S2-20'], '/?screen=library&tab=aesthetics&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-aesthetics.png': meta('aesthetic-browser', '375x812', 'Scroll to the Aesthetics section; first two cards visible', ['S2-01', 'S2-18', 'S2-19', 'S2-20'], '/?screen=library&tab=aesthetics&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-typography.png': meta('typography-specimens', '1440x900', 'Open library on the Typography tab with display/body/label specimens', ['S2-02', 'S2-15', 'S2-20'], '/?screen=library&tab=typography&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-typography.png': meta('typography-specimens', '375x812', 'Scroll to the Typography section; specimens visible', ['S2-02', 'S2-15', 'S2-20'], '/?screen=library&tab=typography&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-layouts.png': meta('layout-patterns', '1440x900', 'Open library on the Layouts tab', ['S2-03', 'S2-20'], '/?screen=library&tab=layouts&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-layouts.png': meta('layout-patterns', '375x812', 'Scroll to the Layouts section; preview cards visible', ['S2-03', 'S2-20'], '/?screen=library&tab=layouts&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-picker.png': meta('material-effects-picker', '1440x900', 'Open library mixed material/effects picker', ['S2-04', 'S2-06', 'S2-20'], '/?screen=library&tab=picker&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-picker.png': meta('material-effects-picker', '375x812', 'Scroll to the Materials section in the mixed picker', ['S2-04', 'S2-06', 'S2-20'], '/?screen=library&tab=picker&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-motion.png': meta('motion-preview', '1440x900', 'Open Motion tab with stage playing Slide Up and reduced-motion control visible', ['S2-05', 'S2-16', 'S2-20'], '/?screen=library&tab=motion&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-motion.png': meta('motion-preview', '375x812', 'Scroll to the motion stage; play/pause and reduced controls visible', ['S2-05', 'S2-16', 'S2-20'], '/?screen=library&tab=motion&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-axes.png': meta('sound-copy-accessibility-axes', '1440x900', 'Open mixed axes picker with Sound, Copy voices and Accessibility sections', ['S2-07', 'S2-08', 'S2-09', 'S2-20'], '/?screen=library&tab=axes&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-axes.png': meta('sound-copy-accessibility-axes', '375x812', 'Scroll to the Sound section in the mixed axes picker', ['S2-07', 'S2-08', 'S2-09', 'S2-20'], '/?screen=library&tab=axes&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-1440-look-entry.png': meta('look-entry', '1440x900', 'Open the Look screen with the Open design library button', ['S2-20'], '/?screen=look&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
  'after-375-look-entry.png': meta('look-entry', '375x812', 'Scroll to the Look direction cards with the Open design library button', ['S2-20'], '/?screen=look&idea=a%20calm%20booking%20app%20for%20a%20barber%20shop&demo=1'),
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
    throw new Error(`Unsupported PNG format: depth=${bitDepth} type=${colorType} interlace=${interlace}`);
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

function dHashOf(grid) {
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
  const dHash = dHashOf(grayGrid(pixels, width, height, bpp, 9, 8));
  const sample = grayGrid(pixels, width, height, bpp, 32, 32);
  const mean = sample.reduce((sum, value) => sum + value, 0) / sample.length;
  const variance = sample.reduce((sum, value) => sum + (value - mean) ** 2, 0) / sample.length;
  return {
    name,
    ...metadata[name],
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
const seenSha = new Map();
const seenHash = new Map();
for (const row of rows) {
  if (!row.isPng) failures.push(`${row.name}: not a PNG`);
  if (row.bytes < 20_000) failures.push(`${row.name}: unusually small (${row.bytes} bytes)`);
  if (row.luminanceStdDev < 1) failures.push(`${row.name}: looks blank (luminance std dev ${row.luminanceStdDev})`);
  if (seenSha.has(row.sha256)) failures.push(`${row.name}: duplicate SHA-256 of ${seenSha.get(row.sha256)}`);
  seenSha.set(row.sha256, row.name);
  if (seenHash.has(row.perceptualHash)) failures.push(`${row.name}: duplicate dHash of ${seenHash.get(row.perceptualHash)}`);
  seenHash.set(row.perceptualHash, row.name);
  const mobile = row.name.includes('-375-');
  if (mobile && (row.width !== 375 || row.height !== 812)) failures.push(`${row.name}: unexpected mobile size ${row.width}x${row.height}`);
  if (!mobile && (row.width !== 1440 || row.height !== 900)) failures.push(`${row.name}: unexpected desktop size ${row.width}x${row.height}`);
}

let baseCommit = 'unknown';
try {
  baseCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
} catch {
  // Keep unknown when git is unavailable.
}

const report = {
  label: 'Built from Vortex rules. No model lane ran.',
  generatedBy: 'scripts/design-library-slice2-oracle.mjs',
  generatedAt: new Date().toISOString(),
  baseCommit,
  captureSurface: 'live Vite dev server through the preview browser, CDP screenshots at emulated 1440x900 and 375x812; working tree after Slice 2 changes',
  fixtureBrief,
  route: baseRoute,
  checks: {
    pngHeader: true,
    nonBlankPixels: true,
    distinctSha256: true,
    distinctPerceptualHash: true,
    exactViewportDimensions: true,
    metadataRecorded: true,
  },
  relatedEvidence: {
    userSimulation: 'docs/design-library/USER-SIMULATION-SLICE2.md',
    simulationJson: 'docs/design-library/slice2-simulation.json',
    tests: 'tests/design-library-slice2.test.ts and tests/design-library-slice2.property.test.ts',
  },
  limitations: [
    'This script validates PNG artifacts only: dimensions, non-blank luminance variance, SHA-256, dHash and metadata. It does not re-run the browser or measure horizontal overflow.',
    'Browser controls, overflow and state checks are recorded in USER-SIMULATION-SLICE2.md and slice2-simulation.json from preview-browser runs; graph-match checks are in the test suite.',
    'Pixel-level text clipping is not detected automatically; visual review was manual.',
    'No before screenshots exist for Slice 2 because the library screen did not exist at the base commit; the look-entry before state is in the code diff.',
  ],
  pass: failures.length === 0,
  failures,
  rows,
};
writeFileSync(join(root, 'docs', 'design-library', 'screenshot-oracle-slice2.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`slice 2 screenshot oracle: ${report.pass ? 'PASS' : 'FAIL'} (${rows.length} PNGs, ${failures.length} failures)`);
for (const row of rows) console.log(`${row.name} ${row.width}x${row.height} ${row.bytes}B sha:${row.sha256.slice(0, 12)} dHash:${row.perceptualHash} lum:${row.meanLuminance}/${row.luminanceStdDev}`);
if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
