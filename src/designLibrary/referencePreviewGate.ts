// Reference preview quality gate: structural/perceptual requirements, not byte differences.
// A shared cream template with a moved barcode fails because it lacks the archetype skeleton.
import { requiredReferenceElements } from './referenceArchetypeRequirements.ts';
import { REFERENCE_BLIND_CHECK } from './referenceBlindResult.generated.ts';

export interface ReferencePreviewStructure {
  archetype: string;
  elements: string[];
  signature: string;
}

export interface ReferencePreviewGateInput {
  id: string;
  preview?: { kind?: string; asset?: string; archetype?: string; structure?: ReferencePreviewStructure } | string;
  previewOption?: { kind?: string; asset?: string; archetype?: string; structure?: ReferencePreviewStructure };
  previewStructure?: ReferencePreviewStructure;
}

export interface ReferencePreviewGateFailure {
  id: string;
  reason: string;
}

/** Old cream-template fixture: same abstract blocks for every archetype. Used by fail-first tests. */
export const OLD_CREAM_TEMPLATE_PREVIEW: ReferencePreviewStructure = {
  archetype: 'music-library-player',
  elements: ['cream-frame', 'title-bar', 'sidebar-block'],
  signature: 'cream-template',
};

export function structureOf(record: ReferencePreviewGateInput): ReferencePreviewStructure | undefined {
  return record.previewStructure ?? record.previewOption?.structure ?? (typeof record.preview === 'object' ? record.preview?.structure : undefined);
}

export function referencePreviewGateFailures(records: ReferencePreviewGateInput[]): ReferencePreviewGateFailure[] {
  const failures: ReferencePreviewGateFailure[] = [];
  const signatureCounts = new Map<string, number>();
  for (const record of records) {
    const structure = structureOf(record);
    if (structure?.signature) signatureCounts.set(structure.signature, (signatureCounts.get(structure.signature) ?? 0) + 1);
  }
  for (const record of records) {
    const preview = record.previewOption ?? (typeof record.preview === 'object' ? record.preview : undefined);
    const structure = structureOf(record);
    if (!preview || preview.kind !== 'image' || !preview.asset || !/^\/references\/[a-z0-9-]+\.png$/.test(preview.asset)) {
      failures.push({ id: record.id, reason: 'missing image preview asset' });
      continue;
    }
    if (!structure) {
      failures.push({ id: record.id, reason: 'missing structural preview metadata (old cream template fails)' });
      continue;
    }
    const required = requiredReferenceElements(structure.archetype);
    if (!required.length) {
      failures.push({ id: record.id, reason: `unknown preview archetype ${structure.archetype}` });
      continue;
    }
    if (preview.archetype !== structure.archetype) {
      failures.push({ id: record.id, reason: `preview archetype ${preview.archetype ?? 'missing'} does not match structure ${structure.archetype}` });
      continue;
    }
    const missing = required.filter((element) => !structure.elements.includes(element));
    if (missing.length) {
      failures.push({ id: record.id, reason: `${structure.archetype} preview misses structural elements: ${missing.join(', ')}` });
      continue;
    }
    if (!structure.signature || structure.signature === 'cream-template' || (signatureCounts.get(structure.signature) ?? 0) > 1) {
      failures.push({ id: record.id, reason: 'duplicate or template structural signature' });
      continue;
    }
    if ((REFERENCE_BLIND_CHECK.failedIds as readonly string[]).includes(record.id)) {
      failures.push({ id: record.id, reason: 'blind archetype check failed for this preview (pixel-only, titles hidden)' });
    }
  }
  return failures;
}

export function referenceQualityGatedCount(records: ReferencePreviewGateInput[]): number {
  const failed = new Set(referencePreviewGateFailures(records).map((item) => item.id));
  return records.filter((record) => !failed.has(record.id)).length;
}

/** Slice 6 categories stay 0 until their own visual/dedupe gate is explicitly proven on the record. */
export function slice6GatedCount(records: Array<{ qualityGate?: { pass?: boolean; dedupePass?: boolean; previewPass?: boolean }; preview?: { asset?: string; kind?: string }; distinctTrait?: string; verification?: string; tokens?: unknown[]; nearestNeighbor?: { difference?: string } }>): number {
  // Gate is passed only when the record itself carries a preview asset, distinct trait,
  // verification line, tokens and a nearest-neighbour difference; catalog validation
  // (including the planted-duplicate dedupe gate) runs before this count in the manifest.
  return records.filter((record) => {
    if (record.qualityGate?.pass === true && record.qualityGate?.dedupePass === true && record.qualityGate?.previewPass === true) return true;
    if (record.qualityGate && (record.qualityGate.pass === false || record.qualityGate.dedupePass === false || record.qualityGate.previewPass === false)) return false;
    if (record.qualityGate && (record.qualityGate.pass === true || record.qualityGate.dedupePass === true || record.qualityGate.previewPass === true)) return false;
    return Boolean(record.preview?.asset) && Boolean(record.distinctTrait?.trim()) && Boolean(record.verification?.trim()) && Array.isArray(record.tokens) && record.tokens.length > 0 && Boolean(record.nearestNeighbor?.difference?.trim());
  }).length;
}
