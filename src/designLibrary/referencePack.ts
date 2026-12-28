// Slice 3 reference pack builder: manifest, REFERENCES.md, vision instruction and degraded label.
// Built from Vortex rules. No model lane ran.
import { sha256Bytes, sha256Text } from './hashSha256.ts';
import { buildReferenceRecords, type ReferenceRecord, type ReferenceRole, type ReferenceSelection } from './slice3References.ts';

export interface ReferencePackInput {
  title: string;
  selections: ReferenceSelection[];
  records?: ReferenceRecord[];
  visionAvailable?: boolean;
  palette?: { ground: string; surface: string; ink: string; soft: string; accent: string; line: string };
  typography?: { display: string; body: string; label: string };
  material?: string;
  userImages?: string[];
}

export interface ReferencePackFile {
  path: string;
  role: string;
  source: string;
  rights: string;
  sha256: string;
  bytes: number;
  exportable: boolean;
  sourcePath?: string;
  dataUrl?: string;
  text?: string;
}

export interface ReferencePack {
  files: ReferencePackFile[];
  requiredFiles: string[];
  visionInstruction: string;
  degradedLabel: string;
  referencesMd: string;
  referencesJson: string;
}

const REQUIRED_FILES = [
  '.vortex/references/base.png',
  '.vortex/references/accent.png',
  '.vortex/references/font-specimen.png',
  '.vortex/references/palette.png',
  '.vortex/references/material.png',
  '.vortex/REFERENCES.md',
  '.vortex/references.json',
];

const EXPORTABLE_CLASSES = new Set(['user-supplied', 'licensed', 'public-domain', 'generated-procedural']);

function base64Of(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function crc32(buffer: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcBuf = new Uint8Array(4 + type.length + data.length);
  crcBuf.set(out.subarray(4, 8 + data.length), 0);
  new DataView(crcBuf.buffer).setUint32(crcBuf.length - 4, crc32(crcBuf.subarray(0, crcBuf.length - 4)), false);
  out.set(crcBuf.subarray(crcBuf.length - 4), 8 + data.length);
  return out;
}

/** Minimal valid stored-deflate PNG for synthetic palette/type/material reference images. */
function encodeStoredPng(width: number, height: number, rgb: Uint8Array): Uint8Array {
  const raw = new Uint8Array((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    raw.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (width * 3 + 1) + 1);
  }
  const blocks: Uint8Array[] = [];
  const maxBlock = 65535;
  for (let offset = 0; offset < raw.length; offset += maxBlock) {
    const part = raw.subarray(offset, Math.min(raw.length, offset + maxBlock));
    const final = offset + maxBlock >= raw.length ? 1 : 0;
    const header = new Uint8Array(5);
    header[0] = final;
    header[1] = part.length & 255;
    header[2] = (part.length >> 8) & 255;
    header[3] = ~part.length & 255;
    header[4] = (~part.length >> 8) & 255;
    blocks.push(header, part);
  }
  const zlibData = new Uint8Array(2 + blocks.reduce((sum, part) => sum + part.length, 0) + 4);
  zlibData[0] = 0x78;
  zlibData[1] = 0x01;
  let cursor = 2;
  for (const block of blocks) { zlibData.set(block, cursor); cursor += block.length; }
  const adler = (data: Uint8Array) => {
    let a = 1; let b = 0;
    for (let i = 0; i < data.length; i += 1) { a = (a + data[i]) % 65521; b = (b + a) % 65521; }
    return ((b << 16) | a) >>> 0;
  };
  new DataView(zlibData.buffer).setUint32(cursor, adler(raw), false);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibData),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

function drawSynthetic(kind: 'font-specimen' | 'palette' | 'material', palette: { ground: string; surface: string; ink: string; soft: string; accent: string; line: string }): Uint8Array {
  const width = 360;
  const height = 220;
  const rgb = new Uint8Array(width * height * 3);
  const colors = [palette.ground, palette.surface, palette.ink, palette.soft, palette.accent, palette.line].map(hexToRgb);
  const fill = (x0: number, y0: number, w: number, h: number, color: [number, number, number]) => {
    for (let y = Math.max(0, y0); y < Math.min(height, y0 + h); y += 1) for (let x = Math.max(0, x0); x < Math.min(width, x0 + w); x += 1) {
      const i = (y * width + x) * 3;
      rgb[i] = color[0]; rgb[i + 1] = color[1]; rgb[i + 2] = color[2];
    }
  };
  fill(0, 0, width, height, colors[0]);
  if (kind === 'font-specimen') {
    fill(24, 28, 240, 26, colors[2]);
    fill(24, 66, 180, 12, colors[3]);
    fill(24, 92, 150, 6, colors[3]);
    fill(24, 106, 200, 6, colors[3]);
    fill(24, 120, 170, 6, colors[2]);
    fill(24, 150, 86, 28, colors[4]);
    fill(120, 158, 150, 8, colors[3]);
  } else if (kind === 'palette') {
    const keys = ['ground', 'surface', 'ink', 'soft', 'accent', 'line'] as const;
    keys.forEach((key, index) => fill(18 + index * 55, 26, 46, 66, colors[index]));
    fill(18, 112, 324, 3, colors[5]);
    fill(18, 130, 210, 18, colors[2]);
    fill(18, 160, 132, 36, colors[4]);
    fill(164, 160, 178, 36, colors[1]);
  } else {
    for (let y = 0; y < height; y += 4) fill(0, y, width, 1, colors[5]);
    for (let x = 0; x < width; x += 6) fill(x, 0, 1, height, y2(x) ? colors[3] : colors[1]);
    fill(28, 30, 220, 148, colors[1]);
    fill(28, 30, 6, 148, colors[4]);
    fill(52, 54, 120, 16, colors[2]);
    fill(52, 84, 170, 7, colors[3]);
  }
  return encodeStoredPng(width, height, rgb);
  function y2(x: number): boolean { return x % 18 === 0; }
}

function decodeDataUrl(dataUrl: string): Uint8Array | null {
  try {
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.length > 0 ? bytes : null;
  } catch {
    return null;
  }
}

function canExport(record: ReferenceRecord): boolean {
  return Boolean(record.exportable) && EXPORTABLE_CLASSES.has(record.rightsClass);
}

export function buildReferencePack(input: ReferencePackInput): ReferencePack {
  const records = input.records ?? buildReferenceRecords();
  const byId = new Map(records.map((record) => [record.id, record]));
  const palette = input.palette ?? { ground: '#F4EFE6', surface: '#FFFDF8', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' };
  const typography = input.typography ?? { display: 'Georgia', body: 'system-ui', label: 'IBM Plex Mono' };
  const material = input.material ?? 'Warm paper';
  const visionAvailable = input.visionAvailable !== false;
  const visionInstruction = 'Before coding, view every image in .vortex/references/ (base.png, accent.png when present, font-specimen.png, palette.png, material.png, and any user-attach-N.png). In the report, first state what you see in each image: focal point, type character, density, material, color, spacing. If you cannot view images, stop and report vision unavailable, and do not guess design from names.';
  const degradedLabel = visionAvailable
    ? 'Vision available: builder must view every reference image before coding.'
    : 'DEGRADED TOKEN-ONLY MODE: vision unavailable; read the trait tokens and source links in REFERENCES.md, do not guess from image names, and report vision unavailable before coding.';
  const selected = input.selections
    .map((selection) => ({ selection, record: byId.get(selection.id) }))
    .filter((item): item is { selection: ReferenceSelection; record: ReferenceRecord } => Boolean(item.record))
    .filter((item) => item.selection.role !== 'reject' && item.selection.role !== 'avoid');
  const appliedSelections = selected;
  const base = selected.find((item) => item.selection.role === 'base')?.record ?? appliedSelections[0]?.record ?? null;
  const accent = selected.find((item) => item.selection.role === 'accent')?.record ?? null;
  const files: ReferencePackFile[] = [];
  const imageEntry = (record: ReferenceRecord, role: ReferenceRole, path: string, fileRole: string): ReferencePackFile | null => {
    if (!canExport(record)) return null;
    const base = {
      path,
      role: fileRole,
      source: `${record.sourceName} (${record.sourceUrl})`,
      rights: `${record.rightsClass}; ${record.licence}`,
      exportable: true,
    };
    if (record.preview.startsWith('data:image/')) {
      const bytes = decodeDataUrl(record.preview);
      if (!bytes) return null;
      return { ...base, sha256: sha256Bytes(bytes), bytes: bytes.length, dataUrl: record.preview };
    }
    if (record.preview.startsWith('/references/')) {
      return { ...base, sha256: record.imageHash, bytes: 0, sourcePath: `public${record.preview}` };
    }
    return null;
  };
  if (base) {
    const entry = imageEntry(base, 'base', '.vortex/references/base.png', 'base reference screen');
    if (entry) files.push(entry);
  }
  if (accent) {
    const entry = imageEntry(accent, 'accent', '.vortex/references/accent.png', 'accent reference');
    if (entry) files.push(entry);
  }
  const synth = (kind: 'font-specimen' | 'palette' | 'material', path: string, fileRole: string, source: string, rights: string): ReferencePackFile => {
    const bytes = drawSynthetic(kind, palette);
    return {
      path,
      role: fileRole,
      source,
      rights,
      sha256: sha256Bytes(bytes),
      bytes: bytes.length,
      exportable: true,
      dataUrl: `data:image/png;base64,${base64Of(bytes)}`,
    };
  };
  files.push(synth('font-specimen', '.vortex/references/font-specimen.png', 'font specimen', `${typography.display} + ${typography.body} + ${typography.label}`, 'authored token specimen; export allowed'));
  files.push(synth('palette', '.vortex/references/palette.png', 'palette on a product surface', `${input.title} palette`, 'authored palette preview; export allowed'));
  files.push(synth('material', '.vortex/references/material.png', 'material and light reference', material, 'authored material preview; export allowed'));

  const userImages = (input.userImages ?? []).filter(Boolean);
  userImages.forEach((image, index) => {
    files.push({
      path: `.vortex/references/user-attach-${index + 1}.png`,
      role: 'user attached reference',
      source: 'User supplied',
      rights: 'user-supplied; user confirms export rights',
      sha256: sha256Text(image),
      bytes: image.length,
      exportable: true,
      dataUrl: image,
    });
  });

  const selectionLines = selected.map(({ selection, record }) => {
    const exported = files.some((file) => file.sourcePath === `public${record.preview}`);
    const exportNote = canExport(record)
      ? exported ? 'image copied to export pack' : 'image eligible, not selected as base/accent file'
      : 'INSPIRATION-ONLY: image file not copied; trait instructions and source link only';
    return `## ${record.name}\n- Role: ${selection.role}\n- Source: ${record.sourceName} (${record.sourceUrl})\n- Acquired: ${record.acquisitionDate} via ${record.acquisitionMethod}\n- Rights: ${record.rightsClass}; status ${record.rightsStatus}; exportable ${record.exportable ? 'yes' : 'no'}; licence: ${record.licence}\n- Allowed use: ${record.allowedUse}\n- Attribution: ${record.attribution}\n- Expiry / revocation: ${record.expiryNote}\n- Why selected: ${record.traitToTake}\n- Traits to adapt: ${record.traits.layoutShape}; ${record.traits.typeFeel}; ${record.traits.material}; ${record.traits.imageryStyle}; ${record.traits.effects}\n- Exact tokens: ${record.tokens.join('; ')}\n- Do: ${record.doAdapt.join('; ')}\n- Do not: ${record.doNot.join('; ')}\n- Export: ${exportNote}`;
  });
  if (base && !canExport(base)) {
    selectionLines.unshift(`## Inspiration-only base\n- ${base.name} (${base.id}) is inspiration-only (${base.rightsClass}); its image file is not copied into the export pack. Use the trait instructions and source link only.`);
  }
  const referencesMd = [
    `# References for ${input.title}`,
    '',
    'Built from Vortex rules. No model lane ran.',
    '',
    '## Vision instruction',
    visionInstruction,
    '',
    `## Mode`,
    degradedLabel,
    '',
    ...selectionLines,
    '',
    '## Extracted tokens',
    `Palette: ${Object.entries(palette).map(([key, value]) => `${key} ${value}`).join(', ')}. Type: ${typography.display} display, ${typography.body} body, ${typography.label} label. Material: ${material}.`,
    '',
    ...appliedSelections.map(({ record }) => `- ${record.name}: ${record.tokens.join('; ')}`),
    '',
    '## Never clone',
    'Never copy reference logos, brand names, wording or exact page identity. Adapt traits only.',
    '',
  ].join('\n');

  const manifestFiles = files
    .filter((file) => file.path.endsWith('.png'))
    .map((file) => ({ path: file.path, role: file.role, source: file.source, rights: file.rights, sha256: file.sha256, ...(file.bytes > 0 ? { bytes: file.bytes } : {}), exportable: file.exportable }));
  const referencesJson = `${JSON.stringify({
    title: input.title,
    version: 1,
    label: 'Built from Vortex rules. No model lane ran.',
    visionAvailable,
    degraded: degradedLabel,
    visionInstruction,
    palette,
    typography,
    material,
    selections: selected.map(({ selection, record }) => ({
      id: record.id,
      name: record.name,
      role: selection.role,
      sourceName: record.sourceName,
      sourceUrl: record.sourceUrl,
      acquisitionDate: record.acquisitionDate,
      rightsClass: record.rightsClass,
      rightsStatus: record.rightsStatus,
      exportable: record.exportable,
      licence: record.licence,
      allowedUse: record.allowedUse,
      attribution: record.attribution,
      expiryNote: record.expiryNote,
      traitToTake: record.traitToTake,
      tokens: record.tokens,
      doAdapt: record.doAdapt,
      doNot: record.doNot,
      imageHash: record.imageHash,
    })),
    files: manifestFiles,
  }, null, 2)}\n`;
  const mdFile: ReferencePackFile = {
    path: '.vortex/REFERENCES.md',
    role: 'reference instructions and vision rule',
    source: 'Vortex reference pack builder',
    rights: 'authored instructions; export allowed',
    sha256: sha256Text(referencesMd),
    bytes: referencesMd.length,
    exportable: true,
    text: referencesMd,
  };
  const jsonFile: ReferencePackFile = {
    path: '.vortex/references.json',
    role: 'structured reference manifest',
    source: 'Vortex reference pack builder',
    rights: 'authored manifest; export allowed',
    sha256: sha256Text(referencesJson),
    bytes: referencesJson.length,
    exportable: true,
    text: referencesJson,
  };
  files.push(mdFile, jsonFile);
  return {
    files,
    requiredFiles: REQUIRED_FILES,
    visionInstruction,
    degradedLabel,
    referencesMd,
    referencesJson,
  };
}
