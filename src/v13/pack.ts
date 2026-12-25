// V13 visual reference pack (section 17). Writes real PNG files next to the prompt:
// base.png, accent.png, font-specimen.png, palette.png, material.png, user-attach-N.png.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
import type { CompileResult } from './core.ts';

type RGB = [number, number, number];

function hexRgb(hex: string, fallback: RGB = [23, 17, 38]): RGB {
  const clean = (hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean.slice(0, 6))) return fallback;
  const n = parseInt(clean.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}

class Image {
  width: number;
  height: number;
  data: Uint8Array;
  constructor(width: number, height: number, ground: RGB) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 3);
    for (let i = 0; i < width * height; i += 1) {
      this.data[i * 3] = ground[0];
      this.data[i * 3 + 1] = ground[1];
      this.data[i * 3 + 2] = ground[2];
    }
  }
  set(x: number, y: number, color: RGB): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 3;
    this.data[i] = color[0];
    this.data[i + 1] = color[1];
    this.data[i + 2] = color[2];
  }
  alpha(x: number, y: number, color: RGB, a: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const cur = this.get(x, y);
    this.set(x, y, mix(cur, color, Math.max(0, Math.min(1, a))));
  }
  get(x: number, y: number): RGB {
    const i = (y * this.width + x) * 3;
    return [this.data[i], this.data[i + 1], this.data[i + 2]];
  }
  rect(x: number, y: number, w: number, h: number, color: RGB, radius = 0): void {
    for (let yy = Math.max(0, y); yy < Math.min(this.height, y + h); yy += 1) {
      for (let xx = Math.max(0, x); xx < Math.min(this.width, x + w); xx += 1) {
        if (radius > 0) {
          const dx = Math.min(xx - x, x + w - 1 - xx);
          const dy = Math.min(yy - y, y + h - 1 - yy);
          if (dx < radius && dy < radius) {
            const ox = radius - dx;
            const oy = radius - dy;
            if (ox * ox + oy * oy > radius * radius) continue;
          }
        }
        this.set(xx, yy, color);
      }
    }
  }
  circle(cx: number, cy: number, r: number, color: RGB, a = 1): void {
    const rr = Math.ceil(r);
    for (let y = -rr; y <= rr; y += 1) {
      for (let x = -rr; x <= rr; x += 1) {
        if (x * x + y * y <= r * r) {
          if (a >= 1) this.set(Math.round(cx + x), Math.round(cy + y), color);
          else this.alpha(Math.round(cx + x), Math.round(cy + y), color, a);
        }
      }
    }
  }
  glow(cx: number, cy: number, r: number, color: RGB, strength: number): void {
    const rr = Math.ceil(r);
    for (let y = -rr; y <= rr; y += 1) {
      for (let x = -rr; x <= rr; x += 1) {
        const d = Math.sqrt(x * x + y * y);
        if (d <= r) this.alpha(Math.round(cx + x), Math.round(cy + y), color, strength * (1 - d / r) * (1 - d / r));
      }
    }
  }
  toPng(): Buffer {
    const crcTable = (() => {
      const table: number[] = [];
      for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
      }
      return table;
    })();
    const crc = (buf: Uint8Array): number => {
      let c = 0xffffffff;
      for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    const be32 = (value: number): Buffer => {
      const buf = Buffer.alloc(4);
      buf[0] = (value >>> 24) & 255;
      buf[1] = (value >>> 16) & 255;
      buf[2] = (value >>> 8) & 255;
      buf[3] = value & 255;
      return buf;
    };
    const chunk = (type: string, data: Uint8Array): Buffer => {
      const len = be32(data.length);
      const typeBuf = Buffer.from(type);
      const crcBuf = be32(crc(Buffer.concat([typeBuf, data])));
      return Buffer.concat([len, typeBuf, data, crcBuf]);
    };
    const ihdr = Buffer.alloc(13);
    const wbuf = be32(this.width);
    const hbuf = be32(this.height);
    for (let i = 0; i < 4; i += 1) {
      ihdr[i] = wbuf[i];
      ihdr[4 + i] = hbuf[i];
    }
    ihdr[8] = 8;
    ihdr[9] = 2;
    const raw = Buffer.alloc((this.width * 3 + 1) * this.height);
    for (let y = 0; y < this.height; y += 1) {
      raw[y * (this.width * 3 + 1)] = 0;
      for (let x = 0; x < this.width * 3; x += 1) raw[y * (this.width * 3 + 1) + 1 + x] = this.data[y * this.width * 3 + x];
    }
    const idat = deflateSync(raw);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
  }
}

// 5x7 bitmap glyphs for local specimen labels. Only A-Z, 0-9, space and basic punctuation.
const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '10101', '11001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '#': ['01010', '11111', '01010', '01010', '11111', '01010', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '01100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
};

function drawText(img: Image, text: string, x: number, y: number, scale: number, color: RGB): void {
  let cursor = x;
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    glyph.forEach((row, gy) => {
      for (let gx = 0; gx < row.length; gx += 1) {
        if (row[gx] === '1') img.rect(cursor + gx * scale, y + gy * scale, scale, scale, color);
      }
    });
    cursor += 6 * scale;
  }
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function makeBaseFromImage(sourceJpg: string, outPng: string, fallback: () => Image): void {
  if (existsSync(sourceJpg)) {
    const res = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', sourceJpg, '-frames:v', '1', outPng], { encoding: 'utf8', timeout: 30000 });
    if (!res.error && res.status === 0 && existsSync(outPng)) {
      const head = readFileSync(outPng);
      if (head.length > 8 && head[0] === 137 && head[1] === 80) return;
    }
  }
  writeFileSync(outPng, fallback().toPng());
}

export interface PackInput {
  cwd: string;
  outDir: string;
  compiled: CompileResult;
  attaches?: string[];
}

export interface PackResult {
  files: string[];
  manifestUpdated: boolean;
}

/** Writes the full reference pack into <outDir>/references and updates references.json with user attachments. */
export function writeReferencePack(input: PackInput): PackResult {
  const { compiled, cwd } = input;
  const outAbs = resolve(cwd, input.outDir);
  const refDir = join(outAbs, 'references');
  mkdirSync(refDir, { recursive: true });
  const d = compiled.design;
  const ground = hexRgb(d.ground);
  const surface = hexRgb(d.surface);
  const raised = hexRgb(d.raised);
  const ink = hexRgb(d.ink);
  const soft = hexRgb(d.soft);
  const accent = hexRgb(d.accent);
  const bright = hexRgb(d.bright);
  const line = hexRgb(d.line);
  const files: string[] = [];

  // base.png: the chosen local screenshot converted to PNG, or a generated reference board in its tokens.
  const basePath = join(refDir, 'base.png');
  const cardFile = join(cwd, 'public', compiled.card.image.replace(/^\//, ''));
  makeBaseFromImage(cardFile, basePath, () => {
    const img = new Image(1200, 800, ground);
    img.rect(0, 0, 240, 800, surface);
    img.rect(240, 0, 960, 64, mix(ground, surface, 0.5));
    img.rect(240, 728, 960, 72, surface);
    for (let i = 0; i < 6; i += 1) img.rect(276 + i * 150, 120, 120, 120, raised, 12);
    for (let i = 0; i < 10; i += 1) img.rect(276, 280 + i * 40, 700 - (i % 3) * 60, 12, soft);
    img.rect(276, 640, 160, 44, accent, 8);
    img.rect(300, 752, 44, 44, accent, 22);
    drawText(img, compiled.card.name.toUpperCase(), 276, 80, 4, ink);
    drawText(img, 'BASE REFERENCE BOARD', 276, 668, 2, soft);
    img.rect(285, 755, 6, 6, ink);
    return img;
  });
  files.push(basePath);

  // accent.png: accent card screenshot when mixed, otherwise a palette accent stamp.
  const accentPath = join(refDir, 'accent.png');
  if (compiled.accentCard) {
    const accentFile = join(cwd, 'public', compiled.accentCard.image.replace(/^\//, ''));
    makeBaseFromImage(accentFile, accentPath, () => {
      const img = new Image(800, 400, surface);
      img.rect(0, 0, 800, 400, accent);
      drawText(img, 'ACCENT MIX', 80, 160, 6, ink);
      return img;
    });
  } else {
    const img = new Image(800, 400, ground);
    img.rect(0, 0, 800, 200, accent);
    img.rect(0, 200, 800, 200, surface);
    img.rect(40, 40, 720, 120, accent, 12);
    img.rect(40, 240, 200, 44, bright, 8);
    drawText(img, 'ACCENT', 60, 80, 4, ink);
    drawText(img, d.accent.toUpperCase(), 60, 290, 4, ink);
    img.rect(84, 76, 8, 8, ink);
    drawText(img, 'BRIGHT', 300, 256, 2, soft);
    writeFileSync(accentPath, img.toPng());
  }
  files.push(accentPath);

  // font-specimen.png: pairing name, sizes, weights and sample alphabet in local bitmap glyphs.
  {
    const img = new Image(1200, 700, ground);
    img.rect(0, 0, 1200, 12, accent);
    drawText(img, compiled.fontName.toUpperCase(), 60, 60, 4, ink);
    drawText(img, 'DISPLAY 700 / 32PX', 60, 200, 3, ink);
    drawText(img, 'TRACK TITLE 20PX', 60, 270, 2, ink);
    drawText(img, 'BODY 14PX / 400 / 1.5 LINE HEIGHT', 60, 330, 2, soft);
    img.rect(60, 400, 1080, 2, line);
    drawText(img, `MONO ${d.fontLabel.toUpperCase()} 12PX / 500 / 0.06EM`, 60, 430, 2, soft);
    drawText(img, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789', 60, 500, 2, ink);
    drawText(img, 'UPPERCASE LABEL BUDGET ONE PER SECTION', 60, 560, 2, soft);
    img.rect(60, 620, 120, 44, accent, 8);
    drawText(img, 'PRIMARY', 76, 634, 2, ink);
    files.push(join(refDir, 'font-specimen.png'));
    writeFileSync(join(refDir, 'font-specimen.png'), img.toPng());
  }

  // palette.png: the palette on a real UI mock surface with contrast and accent rule.
  {
    const img = new Image(1200, 760, ground);
    img.rect(0, 0, 220, 760, surface);
    img.rect(220, 0, 980, 56, mix(ground, surface, 0.6));
    img.rect(220, 704, 980, 56, surface);
    drawText(img, 'PALETTE ' + compiled.palette.name.toUpperCase(), 240, 76, 3, ink);
    img.rect(240, 140, 300, 170, surface, 12);
    img.rect(560, 140, 300, 170, raised, 12);
    img.rect(880, 140, 280, 170, accent, 12);
    drawText(img, 'SURFACE', 264, 160, 2, ink);
    drawText(img, 'RAISED', 584, 160, 2, ink);
    drawText(img, 'ACCENT', 904, 160, 2, ink);
    img.rect(240, 340, 920, 140, surface, 12);
    drawText(img, 'INK 12 TO 1 ON GROUND', 264, 372, 2, ink);
    drawText(img, 'SOFT TEXT 7 TO 1 ON GROUND', 264, 420, 2, soft);
    img.rect(240, 510, 180, 44, accent, 8);
    drawText(img, 'PRIMARY', 258, 524, 2, ink);
    img.rect(440, 510, 180, 44, bright, 8);
    drawText(img, 'ACTIVE', 458, 524, 2, ink);
    const swatches: Array<[string, RGB]> = [[d.ground, ground], [d.surface, surface], [d.raised, raised], [d.ink, ink], [d.soft, soft], [d.accent, accent], [d.bright, bright], [d.line, line]];
    swwatchesDraw(img, swatches);
    files.push(join(refDir, 'palette.png'));
    writeFileSync(join(refDir, 'palette.png'), img.toPng());
  }

  // material.png: material, light and depth reference.
  {
    const img = new Image(1200, 760, ground);
    const rand = rng(compiled.title.length * 7919 + 42);
    if (compiled.materialName === 'Tactile star depth') {
      img.glow(980, 120, 320, mix(accent, bright, 0.5), 0.12);
      img.glow(160, 640, 260, accent, 0.1);
      for (let i = 0; i < 160; i += 1) {
        const x = rand() * 1200;
        const y = rand() * 760;
        const r = 0.6 + rand() * 1.3;
        const a = 0.25 + rand() * 0.65;
        const col = rand() > 0.6 ? mix(ink, bright, 0.4) : mix(ink, soft, 0.4);
        if (r > 1.25) img.glow(Math.round(x), Math.round(y), 4, col, a * 0.5);
        img.circle(x, y, r, col, a);
      }
      img.rect(80, 80, 1040, 600, surface, 16);
      for (let i = 0; i < 5; i += 1) {
        img.rect(140 + i * 180, 200, 150, 150, mix(raised, accent, (i % 3) * 0.2), 12);
        img.rect(140 + i * 180, 370, 120, 8, soft);
      }
      img.rect(140, 420, 200, 44, accent, 8);
      drawText(img, 'TACTILE STAR DEPTH', 140, 120, 3, ink);
      drawText(img, 'SOLID PANELS OVER STARS. NO LINES OVER TEXT.', 140, 520, 2, soft);
    } else {
      img.rect(80, 80, 1040, 600, surface, 12);
      img.rect(140, 140, 920, 240, raised, 12);
      for (let i = 0; i < 6; i += 1) img.rect(150, 430 + i * 36, 880 - (i % 2) * 120, 3, line);
      drawText(img, compiled.materialName.toUpperCase(), 140, 110, 3, ink);
      drawText(img, 'SOLID PANELS. HAIRLINE LINES. 8PX SHADOW ON CARDS.', 140, 600, 2, soft);
    }
    files.push(join(refDir, 'material.png'));
    writeFileSync(join(refDir, 'material.png'), img.toPng());
  }

  // user attachments, numbered in order. Creates references.json when it is missing.
  const attachments = (input.attaches ?? []).filter(Boolean);
  const manifestPath = join(outAbs, 'references.json');
  const manifest: { title?: string; images?: Array<Record<string, string>>; userAttachments?: string[] } = {
    title: compiled.title,
    images: [
      { file: '.vortex/references/base.png', role: 'base reference screen', sourceName: compiled.card.name, sourceUrl: compiled.card.url, whyChosen: `Base reference for ${compiled.title}.` },
      { file: '.vortex/references/accent.png', role: 'accent stamp from the chosen palette', sourceName: compiled.palette.name, sourceUrl: '', whyChosen: `Accent ${d.accent} and bright ${d.bright} on the chosen ground.` },
      { file: '.vortex/references/font-specimen.png', role: 'font specimen', sourceName: compiled.fontName, sourceUrl: '', whyChosen: 'Chosen type pairing at the stated sizes and weights.' },
      { file: '.vortex/references/palette.png', role: 'palette on a real surface', sourceName: compiled.palette.name, sourceUrl: '', whyChosen: 'Ground, surface, raised, accent, bright and line on a real surface.' },
      { file: '.vortex/references/material.png', role: 'material and light reference', sourceName: compiled.materialName, sourceUrl: '', whyChosen: 'Material recipe for this build.' },
    ],
    userAttachments: [],
  };
  attachments.slice(0, 9).forEach((source, index) => {
    const abs = resolve(cwd, source);
    if (!existsSync(abs)) return;
    const ext = (abs.split('.').pop() ?? 'png').toLowerCase();
    const fromPng = join(refDir, `user-attach-${index + 1}.png`);
    if (ext === 'png') {
      copyFileSync(abs, fromPng);
      files.push(fromPng);
      manifest.images?.push({ file: `.vortex/references/user-attach-${index + 1}.png`, role: 'user attached screenshot or inspiration', sourceName: source, sourceUrl: '', whyChosen: 'Attached by the user in Vortex.' });
    } else if (['jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
      const res = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', abs, '-frames:v', '1', fromPng], { encoding: 'utf8', timeout: 30000 });
      if (!res.error && res.status === 0 && existsSync(fromPng)) {
        files.push(fromPng);
        manifest.images?.push({ file: `.vortex/references/user-attach-${index + 1}.png`, role: 'user attached screenshot or inspiration', sourceName: source, sourceUrl: '', whyChosen: 'Attached by the user in Vortex and converted to PNG.' });
      } else {
        const kept = join(refDir, `user-attach-${index + 1}.${ext}`);
        copyFileSync(abs, kept);
        files.push(kept);
        manifest.images?.push({ file: `.vortex/references/user-attach-${index + 1}.${ext}`, role: 'user attached file', sourceName: source, sourceUrl: '', whyChosen: 'Attached by the user in Vortex.' });
      }
    } else {
      const kept = join(refDir, `user-attach-${index + 1}.${ext}`);
      copyFileSync(abs, kept);
      files.push(kept);
      manifest.images?.push({ file: `.vortex/references/user-attach-${index + 1}.${ext}`, role: 'user attached text or brief', sourceName: source, sourceUrl: '', whyChosen: 'Attached by the user in Vortex.' });
    }
    manifest.userAttachments?.push(`user-attach-${index + 1}`);
  });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  files.push(manifestPath);
  if (attachments.length > 0) {
    const refMdPath = join(outAbs, 'REFERENCES.md');
    const existingMd = existsSync(refMdPath) ? readFileSync(refMdPath, 'utf8') : '';
    const lines = attachments
      .slice(0, 9)
      .map((source, index) => {
        const entry = manifest.images?.find((image) => image.file.includes(`user-attach-${index + 1}`));
        return entry ? `- \`${entry.file}\` (${entry.role}; source ${source})` : '';
      })
      .filter((line) => line && !existingMd.includes(line));
    if (lines.length > 0) {
      const baseMd = existingMd || `# References for ${compiled.title}\n`;
      writeFileSync(refMdPath, `${baseMd.endsWith('\n') ? baseMd : `${baseMd}\n`}\n## User attachments\n${lines.join('\n')}\n`, 'utf8');
      if (!files.includes(refMdPath)) files.push(refMdPath);
    }
  }
  return { files, manifestUpdated: true };
}

function swwatchesDraw(img: Image, swatches: Array<[string, RGB]>): void {
  swatches.forEach(([hex, color], index) => {
    const x = 240 + index * 112;
    img.rect(x, 600, 96, 72, color, 8);
    drawText(img, hex.toUpperCase(), x, 684, 2, index === 0 ? hexRgb('#A99BC7') : hexRgb('#F4F0FF'));
  });
}
