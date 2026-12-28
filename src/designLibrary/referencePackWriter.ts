// Node writer for Slice 3 reference pack exports.
// Writes .vortex/references/*.png, .vortex/REFERENCES.md and .vortex/references.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { sha256Bytes } from './hashSha256.ts';
import { buildReferencePack, type ReferencePackInput } from './referencePack.ts';

export interface WrittenReferencePack {
  outDir: string;
  files: Array<{ path: string; bytes: number; sha256: string }>;
  manifestPath: string;
  referencesMdPath: string;
  degradedLabel: string;
}

export function writeReferencePack(outDir: string, input: ReferencePackInput, projectRoot: string): WrittenReferencePack {
  const pack = buildReferencePack(input);
  const written: WrittenReferencePack['files'] = [];
  for (const file of pack.files) {
    const target = join(outDir, file.path);
    mkdirSync(dirname(target), { recursive: true });
    let bytes: Uint8Array;
    if (file.text !== undefined) {
      bytes = new TextEncoder().encode(file.text);
    } else if (file.dataUrl) {
      const base64 = file.dataUrl.slice(file.dataUrl.indexOf(',') + 1);
      bytes = new Uint8Array(Buffer.from(base64, 'base64'));
    } else if (file.sourcePath) {
      const source = join(projectRoot, file.sourcePath);
      if (!existsSync(source)) throw new Error(`Missing reference image: ${file.sourcePath}`);
      bytes = new Uint8Array(readFileSync(source));
      const actual = sha256Bytes(bytes);
      if (file.sha256 !== actual) throw new Error(`Reference hash mismatch for ${file.path}: manifest ${file.sha256}, actual ${actual}`);
    } else {
      throw new Error(`Reference file ${file.path} has no bytes, dataUrl or sourcePath`);
    }
    const actual = sha256Bytes(bytes);
    if (file.text === undefined && file.sha256 !== actual) throw new Error(`Reference hash mismatch for ${file.path}`);
    writeFileSync(target, bytes);
    written.push({ path: file.path, bytes: bytes.length, sha256: actual });
  }
  const manifestTarget = join(outDir, '.vortex', 'references.json');
  const manifest = JSON.parse(readFileSync(manifestTarget, 'utf8')) as { files?: Array<{ path: string; bytes: number; sha256: string }> };
  if (manifest.files) {
    for (const item of manifest.files) {
      const row = written.find((entry) => entry.path === item.path);
      if (row) { item.bytes = row.bytes; item.sha256 = row.sha256; }
    }
    writeFileSync(manifestTarget, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  return {
    outDir,
    files: written,
    manifestPath: manifestTarget,
    referencesMdPath: join(outDir, '.vortex', 'REFERENCES.md'),
    degradedLabel: pack.degradedLabel,
  };
}
