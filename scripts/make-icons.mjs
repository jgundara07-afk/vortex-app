// Generates the Vortex app icon set (PNG + Windows ICO) with no image libraries.
// Usage: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'src-tauri/icons';
const GROUND = [11, 11, 16];
const INK = [242, 240, 234];
const PURPLE = [168, 85, 247];

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** One sample of the swirl mark: five outlined petals around a purple centre. */
function sample(x, y) {
  const radius = Math.hypot(x, y);
  if (radius < 0.13) return PURPLE;
  if (radius < 0.052) return GROUND;
  let best = 99;
  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5;
    const rx = x * Math.cos(angle) - y * Math.sin(angle);
    const ry = x * Math.sin(angle) + y * Math.cos(angle);
    const dx = rx / 0.16;
    const dy = (ry - 0.4) / 0.33;
    const metric = Math.sqrt(dx * dx + dy * dy);
    best = Math.min(best, Math.abs(metric - 0.8));
  }
  return best < 0.085 ? INK : GROUND;
}

function render(size) {
  const buffer = Buffer.alloc(size * size * 4);
  const samples = 3;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const x = ((px + (sx + 0.5) / samples) / size) * 2 - 1;
          const y = ((py + (sy + 0.5) / samples) / size) * 2 - 1;
          // Rounded square mask.
          const corner = 0.16;
          const ax = Math.max(Math.abs(x) - (1 - corner), 0);
          const ay = Math.max(Math.abs(y) - (1 - corner), 0);
          const color = Math.hypot(ax, ay) > corner ? GROUND : sample(x, y);
          r += color[0];
          g += color[1];
          b += color[2];
        }
      }
      const n = samples * samples;
      const offset = (py * size + px) * 4;
      buffer[offset] = Math.round(r / n);
      buffer[offset + 1] = Math.round(g / n);
      buffer[offset + 2] = Math.round(b / n);
      buffer[offset + 3] = 255;
    }
  }
  return buffer;
}

function icoFromPng(pngBuffer, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuffer.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, pngBuffer]);
}

mkdirSync(OUT, { recursive: true });
const sizes = [
  ['32x32.png', 32],
  ['128x128.png', 128],
  ['128x128@2x.png', 256],
  ['icon.png', 256],
];
let icon256 = null;
for (const [name, size] of sizes) {
  const data = png(size, size, render(size));
  writeFileSync(join(OUT, name), data);
  if (size === 256) icon256 = data;
}
writeFileSync(join(OUT, 'icon.ico'), icoFromPng(icon256, 256));
console.log(`Wrote ${sizes.length + 1} icon files to ${OUT}/`);
