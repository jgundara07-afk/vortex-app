// Lane A contracts: archetype-specific reference previews, structural gate and honest quality-gated count.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCountManifest } from '../src/compiler/index.ts';
import { buildReferenceRecords } from '../src/designLibrary/slice3References.ts';
import {
  OLD_CREAM_TEMPLATE_PREVIEW,
  referencePreviewGateFailures,
  referenceQualityGatedCount,
  slice6GatedCount,
} from '../src/designLibrary/referencePreviewGate.ts';
import { REFERENCE_ARCHETYPE_REQUIREMENTS } from '../src/designLibrary/referenceArchetypeRequirements.ts';

const root = join(import.meta.dirname, '..');
const sheetDir = join(root, 'docs', 'design-library', 'contact-sheets', 'lane-a');

describe('Lane A: reference preview structural gate and honest count', () => {
  it('199/200 image-backed references pass the visual gate; 1 blind-check failure is excluded honestly', () => {
    const records = buildReferenceRecords();
    expect(records).toHaveLength(200);
    const gateFailures = referencePreviewGateFailures(records);
    expect(gateFailures).toHaveLength(1);
    expect(gateFailures[0].reason).toContain('blind archetype check failed');
    expect(referenceQualityGatedCount(records)).toBe(199);
    const passingIdx = records.findIndex((r) => !gateFailures.some((f) => f.id === r.id));
    const oneStructuralFailure = records.map((r, i) => i === passingIdx ? { ...r, previewStructure: undefined, previewOption: { ...r.previewOption, structure: undefined } } : r);
    expect(referenceQualityGatedCount(oneStructuralFailure as typeof records)).toBe(198);
    const archetypes = new Set(records.map((record) => record.previewOption.archetype));
    expect(archetypes.size).toBeGreaterThanOrEqual(20);
    for (const record of records) {
      const structure = record.previewStructure!;
      expect(structure, record.id).toBeDefined();
      expect(structure.elements, record.id).toEqual(expect.arrayContaining(REFERENCE_ARCHETYPE_REQUIREMENTS[structure.archetype]));
      expect(record.previewOption.structure?.signature).toBe(structure.signature);
    }
    // Distinct structural signatures: no two records share the old cream template signature.
    expect(new Set(records.map((record) => record.previewStructure!.signature)).size).toBe(200);
  });

  it('fails the old cream-template fixture and a planted duplicate signature', () => {
    const oldTemplate = [{ id: 'old-cream', previewOption: { kind: 'image', asset: '/references/software-music-player-paper-calm.png', archetype: 'music-library-player' } }] as unknown as Parameters<typeof referencePreviewGateFailures>[0][];
    const failures = referencePreviewGateFailures(oldTemplate);
    expect(failures.some((item) => /missing structural preview metadata/.test(item.reason))).toBe(true);
    expect(referenceQualityGatedCount(oldTemplate)).toBe(0);

    const legacyShape = [{ id: 'cream-1', preview: { kind: 'image', asset: '/references/a.png', archetype: 'music-library-player', structure: OLD_CREAM_TEMPLATE_PREVIEW } }] as unknown as Parameters<typeof referencePreviewGateFailures>[0][];
    const legacyFailures = referencePreviewGateFailures(legacyShape);
    expect(legacyFailures.length).toBeGreaterThan(0);
    expect(legacyFailures[0].reason).toMatch(/misses structural elements|missing structural/);

    const records = buildReferenceRecords();
    const duplicated = records.map((record, idx) => idx === 1
      ? { ...record, previewStructure: { ...record.previewStructure!, signature: records[0].previewStructure!.signature } }
      : record);
    const dupFailures = referencePreviewGateFailures(duplicated);
    expect(dupFailures.some((item) => /duplicate or template structural signature/.test(item.reason))).toBe(true);
  });

  it('manifest reports exact gated counts: references 199/200, components 60/60, imagery 30/30, total 678/679', () => {
    const manifest = buildCountManifest();
    const byId = Object.fromEntries(manifest.categories.map((category) => [category.id, category]));
    expect(byId.references.qualityGated).toBe(199);
    expect(byId.components.qualityGated).toBe(60);
    expect(byId.imagery.qualityGated).toBe(30);
    expect(byId.palettes.qualityGated).toBe(100);
    expect(manifest.summary.qualityGatedTotal).toBe(678);
    expect(manifest.summary.pilotTotal).toBe(679);
    expect(manifest.summary.currentTotal).toBe(728);
    // Separate reference denominators remain separate.
    expect(byId.references.currentBreakdown.imageBacked).toBe(200);
    expect(byId.references.currentBreakdown.exportable).toBe(200);
    expect(byId.references.currentBreakdown.inspirationOnly).toBe(0);
    expect(slice6GatedCount([{ qualityGate: { pass: true, dedupePass: true, previewPass: true } }])).toBe(1);
    expect(slice6GatedCount([{ qualityGate: { pass: true } }])).toBe(0);
    const completion = buildCountManifest({ completionMode: true });
    expect(completion.completionMode.pass).toBe(false);
    expect(completion.completionMode.failures).toEqual(['references: 199 quality-gated of 200 pilot', 'pilot denominator is 679; completion requires 679 quality-gated options']);
    // Count shown in the UI comes from the manifest, never a hard-coded total.
    const panel = readFileSync(join(root, 'src', 'v2', 'DesignLibraryPanel.tsx'), 'utf8');
    expect(panel).toContain('libraryManifest.summary.qualityGatedTotal');
    const check = JSON.parse(readFileSync(join(sheetDir, 'blind-check.json'), 'utf8'));
    expect(check.allCorrect).toBe(byId.references.qualityGated);
    expect(check.failures).toHaveLength(1);
    expect(check.failures[0].id).toContain('social-feed-brutal-raw');
  });

  it('blind archetype check on 20 previews across 80/30/30/60 passes 20/20 with titles hidden', () => {
    const artifact = join(sheetDir, 'blind-check.json');
    expect(existsSync(artifact)).toBe(true);
    const check = JSON.parse(readFileSync(artifact, 'utf8'));
    expect(check.classifier).toContain('pixel-only');
    expect(check.sampleSize).toBe(20);
    expect(check.sampleCorrect).toBe(20);
    expect(check.distribution).toEqual({ software: 80, games: 30, 'editorial-print': 30, 'other-non-software': 60 });
    expect(check.sample.every((item: { correct: boolean; truth: string; predicted: string }) => item.correct && item.truth === item.predicted)).toBe(true);
    expect(check.allSize).toBe(200);
    expect(check.allCorrect).toBe(199);
    expect(check.perArchetype['social-feed'].failedIds).toContain('reference:software-social-feed-brutal-raw');
  });

  it('contact sheets exist at 1440x900 and 375x812 with 20 previews and titles hidden', () => {
    const files: Array<[string, number, number]> = [
      ['reference-contact-sheet-1440x900.png', 1440, 900],
      ['reference-contact-sheet-375x812.png', 375, 812],
    ];
    const hashes = new Set<string>();
    for (const [name, width, height] of files) {
      const file = join(sheetDir, name);
      expect(existsSync(file), name).toBe(true);
      const buf = readFileSync(file);
      expect(buf.readUInt32BE(16), name).toBe(width);
      expect(buf.readUInt32BE(20), name).toBe(height);
      hashes.add(buf.toString('base64'));
    }
    expect(hashes.size).toBe(2);
    const check = JSON.parse(readFileSync(join(sheetDir, 'blind-check.json'), 'utf8'));
    expect(check.contactSheets).toHaveLength(2);
    expect(check.contactSheets.every((sheet: { previews: number }) => sheet.previews === 20)).toBe(true);
  });
});
