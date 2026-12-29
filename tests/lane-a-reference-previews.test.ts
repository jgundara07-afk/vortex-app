// Lane A contracts (live-verdict redesign): real reference images, honest tiers, real textures, no procedural count.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCountManifest } from '../src/compiler/index.ts';
import { buildReferenceRecords, composeReferenceRoles } from '../src/designLibrary/slice3References.ts';
import { referencePreviewGateFailures, OLD_CREAM_TEMPLATE_PREVIEW } from '../src/designLibrary/referencePreviewGate.ts';
import {
  allRealReferences,
  belowStandardReferences,
  exportableReferences,
  inspirationTraitNotes,
  realReferences,
  referenceTierCounts,
  referencesForTier,
  textures,
  MIN_FULL_WIDTH,
  MIN_THUMB_WIDTH,
} from '../src/designLibrary/referenceTiers.ts';
import { buildReferencePack } from '../src/designLibrary/referencePack.ts';

const root = join(import.meta.dirname, '..');
const publicFile = (url: string) => join(root, 'public', url.replace(/^\//, ''));

function readJpegSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error(`No JPEG size in ${file}`);
}

describe('Lane A: real references and honest rights tiers', () => {
  it('keeps exportable, inspiration-only and user tiers as separate denominators', () => {
    const counts = referenceTierCounts();
    const all = allRealReferences();
    expect(counts.exportable).toBe(12);
    expect(counts.inspirationOnly).toBe(64);
    expect(counts.inspirationOnlyBelowStandard).toBe(7);
    expect(counts.user).toBe(0);
    expect(all.filter((r) => r.tier === 'exportable')).toHaveLength(12);
    expect(all.filter((r) => r.tier === 'inspiration-only')).toHaveLength(71);
    expect(counts.total).toBe(counts.exportable + counts.inspirationOnly + counts.user);
    expect(referenceTierCounts(2).user).toBe(2);
    expect(referenceTierCounts(2).total).toBe(counts.total + 2);
  });

  it('every counted real reference has a real JPEG file, source URL, licence, palette and traits, and meets the size standard', () => {
    const records = realReferences();
    expect(records).toHaveLength(76);
    const hashes = new Set<string>();
    for (const record of records) {
      expect(record.image, record.id).toMatch(/^\/(references-real|library)\/[a-z0-9-]+\.jpg$/);
      expect(record.image, `${record.id} is never procedural`).not.toMatch(/^\/references\//);
      const full = publicFile(record.image);
      const thumb = publicFile(record.thumb);
      expect(existsSync(full), `${record.id} full file`).toBe(true);
      expect(existsSync(thumb), `${record.id} thumb file`).toBe(true);
      const fullSize = readJpegSize(full);
      const thumbSize = readJpegSize(thumb);
      expect(fullSize.width, `${record.id} full width`).toBeGreaterThanOrEqual(MIN_FULL_WIDTH);
      expect(thumbSize.width, `${record.id} thumb width`).toBeGreaterThanOrEqual(MIN_THUMB_WIDTH);
      expect(fullSize.width, `${record.id} recorded width`).toBe(record.width);
      expect(statSync(full).size, `${record.id} not an empty placeholder`).toBeGreaterThan(10_000);
      expect(record.sourceUrl, `${record.id} source`).toMatch(/^https:\/\//);
      expect(record.licence.length, `${record.id} licence`).toBeGreaterThan(8);
      expect(record.traitToTake.length, `${record.id} trait note`).toBeGreaterThan(20);
      expect(record.doAdapt.length).toBeGreaterThan(0);
      expect(record.doNot.length).toBeGreaterThan(0);
      for (const hex of Object.values(record.palette)) expect(hex, `${record.id} palette`).toMatch(/^#[0-9A-F]{6}$/);
      expect(hashes.has(record.imageHash), `${record.id} duplicate image`).toBe(false);
      hashes.add(record.imageHash);
      expect(record.tier === 'exportable').toBe(record.exportable);
    }
    for (const record of belowStandardReferences()) {
      expect(record.tier).toBe('inspiration-only');
      expect(record.exportable).toBe(false);
      expect(record.width).toBeLessThan(MIN_FULL_WIDTH);
    }
  });

  it('exportable set is public-domain open access; legacy screenshots are inspiration-only and never exportable', () => {
    const exportable = exportableReferences();
    expect(exportable).toHaveLength(12);
    for (const record of exportable) {
      expect(record.licence).toContain('CC0');
      expect(record.rightsClass).toBe('public-domain');
      expect(record.sourceName).toContain('Metropolitan Museum of Art');
    }
    for (const record of referencesForTier('inspiration-only')) {
      expect(record.exportable).toBe(false);
      expect(record.rightsClass).toBe('commercial-screenshot');
      expect(record.image).toMatch(/^\/library\//);
    }
    expect(inspirationTraitNotes()).toHaveLength(71);
    expect(inspirationTraitNotes().every((note) => note.traitToTake.length > 10 && !('image' in note))).toBe(true);
  });

  it('reference pack copies only exportable image files; inspiration-only picks travel as trait notes', () => {
    const exportable = exportableReferences()[0];
    const inspiration = referencesForTier('inspiration-only')[0];
    const records = buildReferenceRecords();
    expect(records).toHaveLength(76);
    const pack = buildReferencePack({
      title: 'Real reference pack',
      selections: [
        { id: exportable.id, role: 'base' },
        { id: inspiration.id, role: 'accent' },
      ],
      records,
    });
    const fileEntries = pack.files.filter((file) => file.sourcePath || file.dataUrl);
    expect(fileEntries.some((file) => file.sourcePath?.includes(exportable.image.slice(1)))).toBe(true);
    expect(fileEntries.some((file) => file.sourcePath?.startsWith('public/library/'))).toBe(false);
    expect(pack.referencesMd).toContain('INSPIRATION-ONLY');
    expect(pack.referencesMd).toContain(exportable.sourceUrl);
    expect(pack.referencesMd).toContain(inspiration.sourceUrl);
  });

  it('composition uses real records and excludes rejected reference traits', () => {
    const records = buildReferenceRecords();
    const base = records.find((record) => record.id.startsWith('real:met:'))!;
    const accent = records.find((record) => record.id !== base.id && record.exportable)!;
    const reject = records.find((record) => ![base.id, accent.id].includes(record.id) && !record.exportable)!;
    const result = composeReferenceRoles([
      { id: base.id, role: 'base' },
      { id: accent.id, role: 'accent' },
      { id: reject.id, role: 'reject' },
    ], records);
    expect(result.base?.id).toBe(base.id);
    expect(result.accent?.id).toBe(accent.id);
    expect(result.reject).toContain(reject.id);
    expect(result.fields.colour.join(' ')).not.toContain(reject.name);
  });

  it('old cream-template previews still fail the legacy preview gate', () => {
    const oldTemplate = [{ id: 'old-cream', previewOption: { kind: 'image', asset: '/references/x.png', archetype: 'music-library-player' } }] as unknown as Parameters<typeof referencePreviewGateFailures>[0][];
    expect(referencePreviewGateFailures(oldTemplate).some((item) => /missing structural preview metadata/.test(item.reason))).toBe(true);
    expect(OLD_CREAM_TEMPLATE_PREVIEW.signature).toBe('cream-template');
  });

  it('textures are real tileable PNG assets with a licence, usage rule and hash', () => {
    const list = textures();
    const slugs = ['paper-grain', 'brushed-metal', 'pixel-tiles', 'halftone', 'scanlines', 'fabric', 'stone'];
    expect(list).toHaveLength(8);
    for (const slug of slugs) expect(list.some((t) => t.slug === slug), slug).toBe(true);
    const hashes = new Set<string>();
    for (const texture of list) {
      const file = publicFile(texture.url);
      expect(existsSync(file), texture.slug).toBe(true);
      const buf = readFileSync(file);
      expect(buf.subarray(0, 8).toString('hex'), `${texture.slug} PNG`).toBe('89504e470d0a1a0a');
      expect(buf.readUInt32BE(16), `${texture.slug} width`).toBe(512);
      expect(buf.readUInt32BE(20), `${texture.slug} height`).toBe(512);
      expect(texture.tileable).toBe(true);
      expect(texture.licence).toContain('CC0');
      expect(texture.usage.length).toBeGreaterThan(10);
      expect(hashes.has(texture.imageHash)).toBe(false);
      hashes.add(texture.imageHash);
    }
  });

  it('manifest counts real references only and reports procedural images separately as excluded', () => {
    const manifest = buildCountManifest();
    const refs = manifest.categories.find((category) => category.id === 'references')!;
    expect(refs.pilot).toBe(200);
    expect(refs.qualityGated).toBe(76);
    expect(refs.currentBreakdown.imageBacked).toBe(76);
    expect(refs.currentBreakdown.exportable).toBe(12);
    expect(refs.currentBreakdown.inspirationOnly).toBe(64);
    expect(refs.currentBreakdown.inspirationOnlyBelowStandard).toBe(7);
    expect(refs.currentBreakdown.proceduralNotCounted).toBe(200);
    expect(refs.currentBreakdown.exportable + refs.currentBreakdown.inspirationOnly).toBe(76);
    expect(manifest.summary.qualityGatedTotal).toBe(555);
    const completion = buildCountManifest({ completionMode: true });
    expect(completion.completionMode.pass).toBe(false);
    expect(completion.completionMode.failures.some((failure) => /references/.test(failure))).toBe(true);
    const onDisk = JSON.parse(readFileSync(join(root, 'docs', 'design-library', 'count-manifest.json'), 'utf8'));
    expect(onDisk.categories.find((category: { id: string }) => category.id === 'references').qualityGated).toBe(76);
  });

  it('beginner reference panel source uses real tiers and never advertises procedural references', () => {
    const panel = readFileSync(join(root, 'src', 'v2', 'ReferenceRepositoryPanel.tsx'), 'utf8');
    expect(panel).toContain('allRealReferences');
    expect(panel).toContain('data-testid="reference-card"');
    expect(panel).toContain('data-testid="reference-lightbox"');
    expect(panel).toContain('loading="lazy"');
    expect(panel).not.toMatch(/200 image-backed|\/200|procedural reference/i);
    const data = readFileSync(join(root, 'src', 'designLibrary', 'referenceReal.generated.ts'), 'utf8');
    expect(data).not.toContain('generated-procedural');
    expect(data).not.toContain('/references/');
  });
});
