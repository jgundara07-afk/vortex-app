// Data-generated count manifest for the design library. Current counts are truth, not completion.
import { CATEGORY_REGISTRY, PILOT_TOTAL } from './registry.ts';
import { buildAllCurrentOptions } from './current.ts';
import { buildMigrationPlan } from './migration.ts';
import { validateOptionCatalog, type CategoryId } from './schema.ts';
import { referenceRightsLedger } from './slice3References.ts';
import { REFERENCE_RECORDS } from './referenceData.generated.ts';
import { proceduralExcludedCount, belowStandardReferences } from './referenceTiers.ts';
import { slice6GatedCount } from './referencePreviewGate.ts';

export interface CategoryManifest {
  id: CategoryId;
  label: string;
  pilot: number;
  current: number;
  qualityGated: number;
  integrated: number;
  shortfall: number;
  qualityGateShortfall: number;
  meetsPilot: boolean;
  completionModePass: boolean;
  currentBreakdown: {
    [key: string]: number | undefined;
    textFixtures?: number;
    imageBacked: number;
    exportable: number;
    inspirationOnly: number;
    legacyDisconnected: number;
    integrated: number;
    proceduralNotCounted?: number;
    inspirationOnlyBelowStandard?: number;
  };
}

export interface CountManifest {
  label: string;
  generatedFrom: string[];
  mode: 'snapshot' | 'completion';
  summary: {
    pilotTotal: number;
    currentTotal: number;
    qualityGatedTotal: number;
    integratedTotal: number;
    completionModePass: boolean;
  };
  categories: CategoryManifest[];
  duplicateIds: string[];
  nearDuplicateFailures: string[];
  completionMode: { enabled: boolean; pass: boolean; failures: string[] };
}

export function completionFailures(manifest: CountManifest): string[] {
  const failures: string[] = [];
  if (manifest.summary.pilotTotal !== PILOT_TOTAL) {
    failures.push(`pilot denominator changed: expected ${PILOT_TOTAL}, got ${manifest.summary.pilotTotal}`);
  }
  for (const expected of CATEGORY_REGISTRY) {
    const category = manifest.categories.find((item) => item.id === expected.id);
    if (!category) {
      failures.push(`${expected.id}: missing category`);
      continue;
    }
    if (category.pilot !== expected.pilot) {
      failures.push(`${expected.id}: pilot denominator changed: expected ${expected.pilot}, got ${category.pilot}`);
    }
    if (category.current < expected.pilot) {
      failures.push(`${expected.id}: ${category.current} current of ${expected.pilot} pilot`);
    }
    if (category.qualityGated < expected.pilot) {
      failures.push(`${expected.id}: ${category.qualityGated} quality-gated of ${expected.pilot} pilot`);
    }
  }
  for (const id of manifest.duplicateIds) failures.push(`duplicate id: ${id}`);
  for (const failure of manifest.nearDuplicateFailures) failures.push(failure);
  return failures;
}

export function buildCountManifest(options: { completionMode?: boolean } = {}): CountManifest {
  const currentOptions = buildAllCurrentOptions();
  const catalog = validateOptionCatalog(currentOptions);
  const migration = buildMigrationPlan();
  const referenceLedger = referenceRightsLedger();
  const mode: CountManifest['mode'] = options.completionMode ? 'completion' : 'snapshot';

  const categories: CategoryManifest[] = CATEGORY_REGISTRY.map((definition) => {
    const records = currentOptions.filter((option) => option.category === definition.id);
    const catalogGated = records.filter((record) => !catalog.qualityGateFailures.some((item) => item.id === record.id));
    const qualityGated = definition.id === 'references'
      ? referenceLedger.total
      : definition.id === 'components' || definition.id === 'imagery'
        ? slice6GatedCount(catalogGated as unknown as Array<{ qualityGate?: { pass?: boolean; dedupePass?: boolean; previewPass?: boolean } }>)
        : catalogGated.length;
    const legacyDisconnected = definition.id === 'references' ? migration.references.total : definition.id === 'libraries' ? migration.libraries.total : 0;
    const integrated = records.filter((record) => record.sourceKind !== 'legacy-taste-card' && record.sourceKind !== 'text-fixture' && !catalog.qualityGateFailures.some((item) => item.id === record.id)).length;
    const textFixtures = definition.id === 'references' ? records.filter((record) => record.sourceKind === 'text-fixture').length : 0;
    return {
      id: definition.id,
      label: definition.label,
      pilot: definition.pilot,
      current: records.length,
      qualityGated,
      integrated,
      shortfall: Math.max(0, definition.pilot - records.length),
      qualityGateShortfall: Math.max(0, definition.pilot - qualityGated),
      meetsPilot: records.length >= definition.pilot,
      completionModePass: qualityGated >= definition.pilot,
      currentBreakdown: {
        textFixtures,
        imageBacked: definition.id === 'references' ? referenceLedger.total : 0,
        exportable: definition.id === 'references' ? referenceLedger.exportableTotal : 0,
        inspirationOnly: definition.id === 'references' ? referenceLedger.inspirationOnlyTotal : 0,
        inspirationOnlyBelowStandard: definition.id === 'references' ? belowStandardReferences().length : 0,
        legacyDisconnected,
        integrated,
        proceduralNotCounted: definition.id === 'references' ? proceduralExcludedCount(REFERENCE_RECORDS) : 0,
      },
    };
  });

  const summary = {
    pilotTotal: categories.reduce((sum, category) => sum + category.pilot, 0),
    currentTotal: categories.reduce((sum, category) => sum + category.current, 0),
    qualityGatedTotal: categories.reduce((sum, category) => sum + category.qualityGated, 0),
    integratedTotal: categories.reduce((sum, category) => sum + category.integrated, 0),
    completionModePass: false,
  };
  const base: CountManifest = {
    label: 'Built from Vortex rules. No model lane ran.',
    generatedFrom: [
      'src/designLibrary/registry.ts',
      'src/designLibrary/current.ts',
      'src/designLibrary/slice2.ts',
      'src/designLibrary/slice2Data.ts',
      'src/compiler/packs/style/*',
      'src/v2/library.generated.ts',
      'src/v2/designEngine.ts',
    ],
    mode,
    summary,
    categories,
    duplicateIds: catalog.duplicateIds,
    nearDuplicateFailures: catalog.nearDuplicateFailures,
    completionMode: { enabled: Boolean(options.completionMode), pass: false, failures: [] },
  };
  const failures = completionFailures(base);
  const pass = failures.length === 0;
  base.summary.completionModePass = pass;
  base.completionMode = {
    enabled: Boolean(options.completionMode),
    pass,
    failures: options.completionMode && failures.length ? [...failures, `pilot denominator is ${PILOT_TOTAL}; completion requires ${PILOT_TOTAL} quality-gated options`] : failures,
  };
  return base;
}
