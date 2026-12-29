// R3 browser-evidence oracle: samples rendered pixels from direction preview screenshots.
// Scope: text boxes listed in contrast-samples.json. For each box, take the dominant exact
// pixel color as background and the farthest pixel color as foreground, then require the
// WCAG contrast ratio >= 4.5. This is a sampled-pixel check, not a full WCAG audit.
// Run: node scripts/design-library-r3-pixel-contrast-oracle.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const samplesPath = join(root, 'docs/design-library/screenshots/swarm-r3/contrast/contrast-samples.json');
const outPath = join(root, 'docs/design-library/r3-pixel-contrast-oracle.json');

function paeth(a, b, c) {
  const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

export function decodePng(bytes) {
  const sig = '89504e470d0a1a0a';
  if (bytes.subarray(0, 8).toString('hex') !== sig) throw new Error('not a PNG');
  let pos = 8; let width = 0; let height = 0; let bitDepth = 0; let colorType = 0; let interlace = 0;
  const idat = [];
  while (pos < bytes.length) {
    const len = bytes.readUInt32BE(pos); const type = bytes.toString('ascii', pos + 4, pos + 8);
    const data = bytes.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || ![2, 6].includes(colorType)) {
    throw new Error(`unsupported PNG format bitDepth=${bitDepth} colorType=${colorType} interlace=${interlace}`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride));
    for (let i = 0; i < stride; i++) {
      const left = i >= bpp ? row[i - bpp] : 0;
      const up = prev[i];
      const upLeft = i >= bpp ? prev[i - bpp] : 0;
      if (filter === 1) row[i] = (row[i] + left) & 255;
      else if (filter === 2) row[i] = (row[i] + up) & 255;
      else if (filter === 3) row[i] = (row[i] + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) row[i] = (row[i] + paeth(left, up, upLeft)) & 255;
      else if (filter !== 0) throw new Error(`bad PNG filter ${filter}`);
    }
    for (let x = 0; x < width; x++) {
      const src = x * bpp; const dst = (y * width + x) * 4;
      pixels[dst] = row[src]; pixels[dst + 1] = row[src + 1]; pixels[dst + 2] = row[src + 2];
      pixels[dst + 3] = bpp === 4 ? row[src + 3] : 255;
    }
    prev = row;
  }
  return { width, height, bpp, pixels };
}

function channel(v) { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
function luminance(r, g, b) { return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b); }
export function contrastRatio(a, b) {
  const la = luminance(a[0], a[1], a[2]); const lb = luminance(b[0], b[1], b[2]);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function analyzeBox(png, box) {
  const x0 = Math.max(0, Math.floor(box.x)); const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(png.width, Math.ceil(box.x + box.w)); const y1 = Math.min(png.height, Math.ceil(box.y + box.h));
  const counts = new Map();
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * png.width + x) * 4; const key = `${png.pixels[i]},${png.pixels[i + 1]},${png.pixels[i + 2]}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  if (!counts.size) return { pass: false, ratio: 1, foreground: null, background: null, pixels: 0, reason: 'empty box' };
  const background = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
  let best = { ratio: 1, foreground: background, countHigh: 0 }; let total = 0;
  for (const [key, count] of counts) {
    const rgb = key.split(',').map(Number); const ratio = contrastRatio(rgb, background); total += count;
    if (ratio >= 4.5) best.countHigh += count;
    if (ratio > best.ratio) best = { ...best, ratio, foreground: rgb };
  }
  return { pass: best.ratio >= 4.5 && best.countHigh >= 3, ratio: Number(best.ratio.toFixed(2)), foreground: best.foreground, background, pixels: total, highContrastPixels: best.countHigh };
}

function syntheticPng(foreground, background) {
  const w = 40, h = 20, pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const isText = y >= 6 && y < 14 && x >= 4 && x < 36;
    const c = isText ? foreground : background; pixels[i] = c[0]; pixels[i + 1] = c[1]; pixels[i + 2] = c[2]; pixels[i + 3] = 255;
  }
  return { width: w, height: h, bpp: 4, pixels };
}

const samples = JSON.parse(readFileSync(samplesPath, 'utf8'));
const pngCache = new Map();
const results = []; let failures = 0;
for (const sample of samples.samples) {
  const file = join(root, sample.file);
  if (!existsSync(file)) { results.push({ viewport: sample.viewport, tier: sample.tier, file: sample.file, pass: false, reason: 'missing screenshot' }); failures++; continue; }
  if (!pngCache.has(file)) pngCache.set(file, decodePng(readFileSync(file)));
  const png = pngCache.get(file);
  for (const text of sample.texts) {
    const r = analyzeBox(png, text);
    const rec = { viewport: sample.viewport, tier: sample.tier, file: sample.file, text: text.txt, box: text, ...r };
    results.push(rec); if (!r.pass) failures++;
  }
}
const lowPng = syntheticPng([119, 119, 119], [136, 136, 136]);
const lowBox = { x: 0, y: 0, w: 40, h: 20 };
const lowResult = analyzeBox(lowPng, lowBox);
const highPng = syntheticPng([255, 255, 255], [0, 0, 0]);
const highResult = analyzeBox(highPng, lowBox);
const syntheticCaught = lowResult.pass === false && highResult.pass === true;
const tiers = ['Safe', 'Bold', 'Wild'];
const tierSummary = tiers.map((tier) => {
  const rows = results.filter((r) => r.tier === tier);
  return { tier, samples: rows.length, minRatio: rows.length ? Math.min(...rows.map((r) => r.ratio)) : 0, pass: rows.length > 0 && rows.every((r) => r.pass) };
});
const output = {
  generatedAt: new Date().toISOString(),
  scope: 'Sampled rendered pixels in direction preview text boxes only; dominant exact pixel color is background, farthest pixel color is foreground; threshold 4.5:1. Not a full WCAG audit and not a live-browser e2e pass.',
  source: samples.source,
  pageErrors: samples.pageErrors,
  screenshots: samples.samples.length,
  textBoxes: results.length,
  failedTextBoxes: failures,
  tiers: tierSummary,
  syntheticLowContrastRejected: syntheticCaught,
  syntheticProbe: { lowRatio: Number(lowResult.ratio.toFixed(2)), lowPass: lowResult.pass, highRatio: Number(highResult.ratio.toFixed(2)), highPass: highResult.pass },
  pass: failures === 0 && syntheticCaught && tierSummary.every((t) => t.pass),
  results
};
writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');
console.log(`R3 PIXEL CONTRAST ${output.pass ? 'PASS' : 'FAIL'} — screenshots ${samples.samples.length}, text boxes ${results.length}, failures ${failures}, min ratios ${tierSummary.map((t) => `${t.tier}:${t.minRatio}`).join(' ')}; synthetic low contrast rejected ${syntheticCaught}`);
if (!output.pass) {
  for (const r of results.filter((x) => !x.pass).slice(0, 12)) console.log('FAIL', r.viewport, r.tier, JSON.stringify(r.text), r.ratio, r.reason || '');
  process.exit(1);
}
