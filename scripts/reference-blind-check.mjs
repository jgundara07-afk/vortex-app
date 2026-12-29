// Blind archetype check + contact sheet for Slice 3 reference previews.
// Titles/names are never used by the classifier: it compares pixel edge structure only.
// Run: node --experimental-strip-types scripts/reference-blind-check.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync, deflateSync } from 'node:zlib';
import { REFERENCE_RECORDS } from '../src/designLibrary/referenceData.generated.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'design-library', 'contact-sheets', 'lane-a');
mkdirSync(outDir, { recursive: true });

export function decodePng(buf) {
  let pos = 8; let width = 0; let height = 0; let colorType = 2; let bitDepth = 8; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos); const type = buf.toString('ascii', pos + 4, pos + 8); const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  if (bitDepth !== 8 || colorType !== 2) throw new Error(`unsupported PNG ${bitDepth}/${colorType}`);
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = 3; const stride = width * bpp; const out = Buffer.alloc(width * height * 3);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    if (filter === 1) for (let i = bpp; i < stride; i += 1) row[i] = (row[i] + row[i - bpp]) & 255;
    else if (filter === 2) for (let i = 0; i < stride; i += 1) row[i] = (row[i] + prev[i]) & 255;
    else if (filter === 3) for (let i = 0; i < stride; i += 1) row[i] = (row[i] + ((i >= bpp ? row[i - bpp] : 0) + prev[i]) / 2) & 255;
    else if (filter === 4) for (let i = 0; i < stride; i += 1) {
      const a = i >= bpp ? row[i - bpp] : 0; const b = prev[i]; const c = i >= bpp ? prev[i - bpp] : 0;
      const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
      row[i] = (row[i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
    row.copy(out, y * stride); prev = row;
  }
  return { width, height, pixels: out };
}

function crc32(buf) {
  let c; const table = crc32.table ?? (crc32.table = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  let crc = 0xffffffff; for (const byte of buf) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type, 'ascii'); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([len, name, data, crc]);
}
export function encodePng(width, height, pixels) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) { raw[y * (width * 3 + 1)] = 0; pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Pixel-only normalized edge-map descriptor: gradient energy scaled by local luminance z-score on a 32x24 grid. */
export function pixelDescriptor(png) {
  const { width, height, pixels } = decodePng(png);
  const cols = 32; const rows = 24; const raw = new Float64Array(cols * rows * 3);
  const lumAt = (x, y) => { const i = (Math.min(height - 1, y) * width + Math.min(width - 1, x)) * 3; return (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255; };
  for (let ry = 0; ry < rows; ry += 1) for (let rx = 0; rx < cols; rx += 1) {
    const x0 = Math.floor(rx * width / cols); const x1 = Math.floor((rx + 1) * width / cols);
    const y0 = Math.floor(ry * height / rows); const y1 = Math.floor((ry + 1) * height / rows);
    let lum = 0; let gx = 0; let gy = 0; let n = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      const l = lumAt(x, y); lum += l; gx += Math.abs(lumAt(x + 1, y) - l); gy += Math.abs(lumAt(x, y + 1) - l); n += 1;
    }
    const idx = (ry * cols + rx) * 3; raw[idx] = lum / n; raw[idx + 1] = gx / n; raw[idx + 2] = gy / n;
  }
  // Palette/system invariance: z-score each feature channel across tiles, then normalize gradient
  // energy by local luminance contrast so a dark or light palette cannot change the archetype shape.
  for (let ch = 0; ch < 3; ch += 1) {
    const vals = []; for (let i = ch; i < raw.length; i += 3) vals.push(raw[i]);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
    for (let i = ch; i < raw.length; i += 3) raw[i] = (raw[i] - mean) / sd;
  }
  const desc = new Float64Array(cols * rows * 2);
  for (let p = 0; p < cols * rows; p += 1) {
    const l = raw[p * 3]; const gx = raw[p * 3 + 1]; const gy = raw[p * 3 + 2];
    desc[p * 2] = gx / (Math.abs(l) + 0.5); desc[p * 2 + 1] = gy / (Math.abs(l) + 0.5);
  }
  return desc;
}

export function classifyBlind(records, options = {}) {
  const items = records.map((record) => ({ id: record.id, archetype: record.previewOption.archetype, desc: pixelDescriptor(readFileSync(join(root, 'public', record.preview))) }));
  const archetypes = [...new Set(items.map((item) => item.archetype))];
  const byArchetype = new Map(archetypes.map((a) => [a, items.filter((item) => item.archetype === a)]));
  const results = [];
  for (const item of items) {
    if (options.sampleIds && !options.sampleIds.includes(item.id)) continue;
    let best = { archetype: '', dist: Infinity };
    for (const a of archetypes) {
      const members = byArchetype.get(a).filter((m) => m.id !== item.id);
      if (!members.length) continue;
      // nearest member descriptor excluding self (leave-one-out), blurred with centroid distance
      let bestMember = Infinity;
      for (const m of members) {
        let sum = 0; for (let i = 0; i < item.desc.length; i += 1) { const d = item.desc[i] - m.desc[i]; sum += d * d; }
        if (sum < bestMember) bestMember = sum;
      }
      if (bestMember < best.dist) best = { archetype: a, dist: bestMember };
    }
    results.push({ id: item.id, truth: item.archetype, predicted: best.archetype, correct: best.archetype === item.archetype });
  }
  return results;
}

// Choose 20 previews across measured distribution 80/30/30/60: 8 software, 3 games, 3 editorial, 6 other.
const picked = [];
for (const [dist, n] of [['software', 8], ['games', 3], ['editorial-print', 3], ['other-non-software', 6]]) {
  const pool = REFERENCE_RECORDS.filter((record) => record.distribution === dist);
  const seen = new Set();
  for (const record of pool) {
    const key = record.previewOption.archetype;
    if (seen.has(key) || picked.length >= 200) continue;
    seen.add(key); picked.push(record);
    if (picked.filter((r) => r.distribution === dist).length >= n) break;
  }
}
const allResults = classifyBlind(REFERENCE_RECORDS);
const sampleResults = classifyBlind(REFERENCE_RECORDS, { sampleIds: picked.map((r) => r.id) });
const summary = {
  generatedAt: new Date().toISOString(),
  classifier: 'pixel-only edge-map nearest-neighbour leave-one-out; titles/names hidden',
  distribution: { software: 80, games: 30, 'editorial-print': 30, 'other-non-software': 60 },
  sampleSize: sampleResults.length,
  sampleCorrect: sampleResults.filter((r) => r.correct).length,
  allSize: allResults.length,
  allCorrect: allResults.filter((r) => r.correct).length,
  sample: sampleResults.map((r) => ({ id: r.id.replace(/^reference:/, ''), truth: r.truth, predicted: r.predicted, correct: r.correct })),
  failures: allResults.filter((r) => !r.correct).map((r) => ({ id: r.id, truth: r.truth, predicted: r.predicted })),
  perArchetype: Object.fromEntries([...new Set(allResults.map((r) => r.truth))].sort().map((archetype) => {
    const rows = allResults.filter((r) => r.truth === archetype);
    return [archetype, { total: rows.length, correct: rows.filter((r) => r.correct).length, failedIds: rows.filter((r) => !r.correct).map((r) => r.id) }];
  })),
};
writeFileSync(join(outDir, 'blind-check.json'), `${JSON.stringify(summary, null, 2)}\n`);
const archetypeRows = Object.entries(summary.perArchetype).map(([archetype, row]) => `| ${archetype} | ${row.correct}/${row.total} | ${row.failedIds.length === 0 ? 'none' : row.failedIds.join(', ')} |`).join('\n');
writeFileSync(join(outDir, 'blind-per-archetype.md'), `# All-200 pixel blind check by archetype\n\nPixel-only normalized edge-map classifier, titles hidden. Sample ${summary.sampleCorrect}/${summary.sampleSize}; all ${summary.allCorrect}/${summary.allSize}; failures ${summary.failures.length}.\n\n| Archetype | Correct / total | Failed ids |\n|---|---|---|\n${archetypeRows}\n`);
// Generated gate input: a reference preview that the blind pixel check cannot recognize is not quality-gated.
const failedIds = allResults.filter((r) => !r.correct).map((r) => r.id);
writeFileSync(join(root, 'src', 'designLibrary', 'referenceBlindResult.generated.ts'), `// Generated by scripts/reference-blind-check.mjs. Do not edit by hand.\n// Pixel-only blind check with titles hidden; failed records do not pass the preview visual gate.\nexport const REFERENCE_BLIND_CHECK = ${JSON.stringify({ sampleCorrect: summary.sampleCorrect, sampleSize: summary.sampleSize, allCorrect: summary.allCorrect, allSize: summary.allSize, failedIds }) } as const;\n`);

// Contact sheet: 20 previews, titles hidden, 1440x900 then 375x812.
function buildContactSheet(width, height, cols, rows, tileW, tileH, records) {
  // Dark neutral sheet so light cream previews keep a clear edge against the contact sheet.
  const surface = Buffer.alloc(width * height * 3, 28);
  const decoded = records.map((record) => decodePng(readFileSync(join(root, 'public', record.thumb))));
  const gap = Math.floor((width - cols * tileW) / (cols + 1));
  const vgap = Math.floor((height - rows * tileH) / (rows + 1));
  for (let idx = 0; idx < records.length && idx < cols * rows; idx += 1) {
    const img = decoded[idx]; const col = idx % cols; const row = Math.floor(idx / cols);
    const ox = gap + col * (tileW + gap); const oy = vgap + row * (tileH + vgap);
    for (let y = 0; y < tileH; y += 1) for (let x = 0; x < tileW; x += 1) {
      const sx = Math.min(img.width - 1, Math.floor(x * img.width / tileW)); const sy = Math.min(img.height - 1, Math.floor(y * img.height / tileH));
      const si = (sy * img.width + sx) * 3; const di = ((oy + y) * width + ox + x) * 3;
      surface[di] = img.pixels[si]; surface[di + 1] = img.pixels[si + 1]; surface[di + 2] = img.pixels[si + 2];
    }
  }
  return encodePng(width, height, surface);
}
const sheetDesktop = buildContactSheet(1440, 900, 5, 4, 252, 168, picked);
const sheetMobile = buildContactSheet(375, 812, 2, 10, 165, 66, picked);
writeFileSync(join(outDir, 'reference-contact-sheet-1440x900.png'), sheetDesktop);
writeFileSync(join(outDir, 'reference-contact-sheet-375x812.png'), sheetMobile);
summary.contactSheets = [
  { file: 'docs/design-library/contact-sheets/lane-a/reference-contact-sheet-1440x900.png', width: 1440, height: 900, previews: 20 },
  { file: 'docs/design-library/contact-sheets/lane-a/reference-contact-sheet-375x812.png', width: 375, height: 812, previews: 20 },
];
writeFileSync(join(outDir, 'blind-check.json'), `${JSON.stringify(summary, null, 2)}\n`);
console.log(`blind sample ${summary.sampleCorrect}/${summary.sampleSize}, all ${summary.allCorrect}/${summary.allSize}`);
if (summary.failures.length) console.log('failures:', summary.failures.map((f) => `${f.id}: ${f.truth} -> ${f.predicted}`).join('; '));
