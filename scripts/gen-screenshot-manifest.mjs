#!/usr/bin/env node
// Screenshot manifest generator. Scans a screenshot directory and emits route, viewport, fixture,
// selected state, commit, timestamp, file hash, perceptual dHash, requirement ids and before/after pairing.
// Usage: node scripts/gen-screenshot-manifest.mjs [--dir docs/design-library/screenshots/swarm-r4] [--oracle docs/design-library/swarm-r4-screenshots-oracle.json] [--out path] [--commit hash]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { ROOT, parseArgs, readJson, sha256 } from './cache-lib.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dirRel = String(flags.dir || 'docs/design-library/screenshots/swarm-r4');
const dirAbs = join(ROOT, dirRel);
if (!existsSync(dirAbs)) {
  console.error(`Screenshot directory missing: ${dirRel}`);
  process.exit(1);
}
const oracle = flags.oracle ? readJson(join(ROOT, String(flags.oracle)), null) : null;
const byFile = new Map((oracle?.screenshots || []).map((shot) => [shot.file, shot]));
let commit = String(flags.commit || '');
if (!commit) {
  try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { commit = 'unknown'; }
}
const SCREEN_ROUTES = {
  a01: '/?screen=home&demo=1&idea=a%20private%20galaxy%20music%20library',
  a03: '/?screen=question&demo=1&idea=a%20private%20galaxy%20music%20library',
  a04: '/?screen=readback&demo=1&idea=a%20private%20galaxy%20music%20library',
  a05: '/?screen=clarity&demo=1&idea=a%20private%20galaxy%20music%20library',
  a06: '/?screen=plan&demo=1&idea=a%20private%20galaxy%20music%20library',
  a11: '/?screen=iteration&demo=1&idea=a%20private%20galaxy%20music%20library',
};

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
function decodeRgb(bytes) {
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  const bitDepth = bytes[24], colorType = bytes[25], interlace = bytes[28];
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
      const x0 = Math.floor((gx * width) / cols), x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / cols));
      const y0 = Math.floor((gy * height) / rows), y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / rows));
      let sum = 0, n = 0;
      for (let y = y0; y < y1; y += Math.max(1, Math.floor((y1 - y0) / 8))) {
        for (let x = x0; x < x1; x += Math.max(1, Math.floor((x1 - x0) / 8))) {
          const i = (y * width + x) * bpp;
          sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
          n += 1;
        }
      }
      grid.push(sum / Math.max(1, n));
    }
  }
  return grid;
}
function dHash(grid) {
  let bits = '';
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) bits += grid[y * 9 + x] > grid[y * 9 + x + 1] ? '1' : '0';
  let hex = '';
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}
function walk(dir) {
  return readdirSync(dir).sort().flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.png') ? [p] : [];
  });
}

const entries = [];
for (const abs of walk(dirAbs)) {
  const rel = relative(ROOT, abs).split('\\').join('/');
  const base = abs.split('/').pop().replace(/\.png$/, '');
  const vpMatch = base.match(/(\d+)x(\d+)$/);
  const viewport = vpMatch ? `${vpMatch[1]}x${vpMatch[2]}` : 'unknown';
  const bytes = readFileSync(abs);
  const pngOk = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const width = pngOk ? bytes.readUInt32BE(16) : 0;
  const height = pngOk ? bytes.readUInt32BE(20) : 0;
  const oracleRow = byFile.get(rel);
  const prefix = base.split('-')[0];
  let reqs = [];
  if (oracleRow?.requirements) reqs = String(oracleRow.requirements).split(/[^A-Z0-9-]+/).filter((x) => /^(V14|R2|S2|D2|P1)/.test(x));
  const route = oracleRow?.route || SCREEN_ROUTES[prefix] || `${dirRel}/${base.split('-').slice(0, 2).join('/')}`;
  const fixtureId = oracleRow?.fixtureId || (prefix.startsWith('a') ? 'galaxy-music-library' : 'manifest-scan');
  const state = oracleRow?.state || base.replace(/-\d+x\d+$/, '');
  const pair = base.includes('before')
    ? { role: 'before', pairId: base.replace(/-before/, ''), pairedWith: base.replace(/-before/, '-after') }
    : base.includes('after')
      ? { role: 'after', pairId: base.replace(/-after/, ''), pairedWith: base.replace(/-after/, '-before') }
      : null;
  let perceptualHash = null;
  if (pngOk) {
    try {
      const { pixels, width: w, height: h, bpp } = decodeRgb(bytes);
      perceptualHash = dHash(grayGrid(pixels, w, h, bpp, 9, 8));
    } catch { perceptualHash = null; }
  }
  entries.push({
    file: rel,
    route,
    viewport,
    width,
    height,
    fixtureId,
    state,
    commit: oracleRow?.commit || commit,
    timestamp: oracleRow?.timestamp || oracle?.generatedAt || null,
    sha256: sha256(bytes),
    perceptualHash,
    requirementIds: reqs,
    beforeAfter: pair,
  });
}
const manifest = {
  generatedAt: new Date().toISOString(),
  sourceDirectory: dirRel,
  sourceOracle: flags.oracle ? String(flags.oracle) : null,
  count: entries.length,
  entries,
};
const text = `${JSON.stringify(manifest, null, 2)}\n`;
if (flags.out) { writeFileSync(String(flags.out), text); console.log(`wrote ${flags.out} (${entries.length} screenshots)`); }
else process.stdout.write(text);
