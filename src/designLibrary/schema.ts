// Unified design option schema and quality gate for the design-library delta.
// Slice 1 only defines and validates the schema. It does not claim a filled library.
import type { DesignGraph } from '../compiler/types.ts';

export const CATEGORY_IDS = [
  'aesthetics',
  'palettes',
  'references',
  'typography',
  'layouts',
  'components',
  'imagery',
  'materials',
  'motion',
  'effects',
  'sound',
  'copyVoices',
  'accessibility',
  'libraries',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const REQUIRED_OPTION_FIELD_GROUPS = [
  'id',
  'category',
  'name',
  'plainEffect',
  'whenToUse',
  'preview',
  'provenance',
  'rights',
  'tokens',
  'appliesTo',
  'compatibility',
  'conflicts',
  'accessibility',
  'performance',
  'implementation',
  'verification',
  'distinctTrait',
  'nearestNeighbor',
  'states',
] as const;

export type OptionProvenance =
  | 'authored'
  | 'migrated-legacy'
  | 'user-supplied'
  | 'open-collection'
  | 'licensed-asset'
  | 'generated-procedural'
  | 'fixture';

export type PreviewKind = 'image' | 'procedural' | 'none';
export type RightsStatus = 'clear' | 'unknown' | 'internal-only' | 'not-applicable';
export type PerformanceCost = 'low' | 'medium' | 'high';

export interface OptionPreview {
  kind: PreviewKind;
  /** Image path, renderer instruction, or empty when no preview exists yet. */
  asset: string;
  /** Named product archetype. Direction/category previews cannot be swatches only. */
  archetype: string;
  alt: string;
  /** Structural preview skeleton used by the reference visual gate. */
  structure?: { archetype: string; elements: string[]; signature: string };
}

export interface OptionRights {
  status: RightsStatus;
  licence: string;
  allowedUse: string;
  exportable: boolean;
}

export interface OptionCompatibility {
  aesthetics: string[];
  eras: string[];
  media: string[];
  density: string[];
  mood: string[];
  productTypes: string[];
  platform: string[];
  mode: string[];
  colorfulness: string[];
  geometry: string[];
  texture: string[];
  performanceCost: PerformanceCost;
}

export interface OptionConflicts {
  conflictsWith: string[];
  bans: string[];
  repair: string;
}

export interface OptionPerformance {
  cost: PerformanceCost;
  note: string;
  fallback: string;
}

export interface OptionStates {
  selected: boolean;
  locked: boolean;
  rejected: boolean;
  banned: boolean;
}

export interface OptionNearestNeighbor {
  id: string;
  difference: string;
}

export interface DesignOption {
  id: string;
  category: CategoryId;
  name: string;
  plainEffect: string;
  whenToUse: string;
  preview: OptionPreview;
  provenance: OptionProvenance;
  rights: OptionRights;
  /** Exact values: tokens, hex values, type roles, spacing, timing, parameters, copy rules. */
  tokens: string[];
  appliesTo: string[];
  compatibility: OptionCompatibility;
  conflicts: OptionConflicts;
  accessibility: string;
  performance: OptionPerformance;
  implementation: string;
  verification: string;
  distinctTrait: string;
  nearestNeighbor: OptionNearestNeighbor;
  states: OptionStates;
  /** Optional source classification used by the count manifest. */
  sourceKind?: 'style-pack' | 'text-fixture' | 'legacy-taste-card' | 'shared-rule' | 'authored-slice2' | 'authored-integration-card' | 'authored-palette' | 'authored-reference' | 'authored-slice6';
}

export interface OptionValidation {
  pass: boolean;
  failures: string[];
}

export interface CatalogValidation extends OptionValidation {
  qualityGateFailures: Array<{ id: string; failures: string[] }>;
  duplicateIds: string[];
  nearDuplicateFailures: string[];
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasList(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Validate one option against the delta section 4 quality gate. */
export function validateDesignOption(option: Partial<DesignOption> | null | undefined, expectedCategory?: CategoryId): OptionValidation {
  const failures: string[] = [];
  if (!isRecord(option)) return { pass: false, failures: ['missing option object'] };
  const value = option as Record<string, unknown>;
  if (!hasText(value.id)) failures.push('missing id');
  if (!hasText(value.category) || !(CATEGORY_IDS as readonly string[]).includes(value.category)) {
    failures.push('missing or invalid category');
  } else if (expectedCategory && value.category !== expectedCategory) {
    failures.push(`category mismatch: expected ${expectedCategory}`);
  }
  if (!hasText(value.name)) failures.push('missing name');
  if (!hasText(value.plainEffect)) failures.push('missing plain-English effect');
  if (!hasText(value.whenToUse)) failures.push('missing when to use');

  const preview = value.preview;
  if (!isRecord(preview)) {
    failures.push('missing preview');
  } else {
    if (!['image', 'procedural', 'none'].includes(String(preview.kind))) failures.push('preview has invalid kind');
    if (preview.kind === 'none' || !hasText(preview.asset)) failures.push('preview needs an asset or renderer output');
    if (!hasText(preview.archetype)) failures.push('preview needs a named product archetype');
    if (!hasText(preview.alt)) failures.push('preview needs alt text');
  }

  if (!hasText(value.provenance)) failures.push('missing provenance');

  const rights = value.rights;
  if (!isRecord(rights)) {
    failures.push('missing rights');
  } else {
    if (!['clear', 'unknown', 'internal-only', 'not-applicable'].includes(String(rights.status))) failures.push('rights has invalid status');
    if (!hasText(rights.licence)) failures.push('rights needs a licence or rights basis');
    if (!hasText(rights.allowedUse)) failures.push('rights needs allowed use');
    if (rights.status === 'unknown' && rights.exportable === true) failures.push('rights: unknown rights cannot be exportable');
    if (typeof rights.exportable !== 'boolean') failures.push('rights needs export behavior');
  }

  if (!hasList(value.tokens) || !value.tokens.every(hasText)) failures.push('tokens: needs at least one exact value');

  if (!hasList(value.appliesTo) || !value.appliesTo.every(hasText)) failures.push('missing applies-to screens or components');

  const compatibility = value.compatibility;
  if (!isRecord(compatibility)) {
    failures.push('missing compatibility');
  } else {
    const requiredLists = ['aesthetics', 'media', 'mood', 'productTypes', 'platform', 'mode', 'performanceCost'];
    for (const key of requiredLists) {
      if (key === 'performanceCost') {
        if (!['low', 'medium', 'high'].includes(String(compatibility[key]))) failures.push('compatibility needs performance cost');
      } else if (!hasList(compatibility[key])) {
        failures.push(`compatibility needs ${key}`);
      }
    }
  }

  const conflicts = value.conflicts;
  if (!isRecord(conflicts)) {
    failures.push('missing conflicts');
  } else {
    if (!Array.isArray(conflicts.conflictsWith)) failures.push('conflicts needs conflictsWith list');
    if (!Array.isArray(conflicts.bans)) failures.push('conflicts needs bans list');
    if (!hasText(conflicts.repair)) failures.push('conflicts needs a repair instruction');
  }

  if (!hasText(value.accessibility)) failures.push('missing accessibility note');
  const performance = value.performance;
  if (!isRecord(performance)) {
    failures.push('missing performance cost');
  } else {
    if (!['low', 'medium', 'high'].includes(String(performance.cost))) failures.push('performance needs cost');
    if (!hasText(performance.note)) failures.push('performance needs a note');
    if (!hasText(performance.fallback)) failures.push('performance needs a fallback');
  }
  if (!hasText(value.implementation)) failures.push('missing implementation instruction');
  if (!hasText(value.verification)) failures.push('missing verification check');
  if (!hasText(value.distinctTrait)) failures.push('missing distinct trait');
  const nearest = value.nearestNeighbor;
  if (!isRecord(nearest) || !hasText(nearest.id) || !hasText(nearest.difference)) failures.push('missing nearest-neighbor difference');
  const states = value.states;
  if (!isRecord(states) || !['selected', 'locked', 'rejected', 'banned'].every((key) => typeof states[key] === 'boolean')) {
    failures.push('missing option state support');
  }

  return { pass: failures.length === 0, failures };
}

function normalTrait(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Validate a whole option list: quality gate, duplicate ids, and near-duplicate distinct traits. */
export function validateOptionCatalog(options: DesignOption[]): CatalogValidation {
  const failures: string[] = [];
  const qualityGateFailures: Array<{ id: string; failures: string[] }> = [];
  const duplicateIds: string[] = [];
  const nearDuplicateFailures: string[] = [];
  const seenIds = new Map<string, number>();
  for (const option of options) {
    const id = hasText(option?.id) ? option.id : '(missing id)';
    const seen = seenIds.get(id) ?? 0;
    seenIds.set(id, seen + 1);
    if (seen > 0) duplicateIds.push(id);
    const validation = validateDesignOption(option, option?.category);
    if (!validation.pass) qualityGateFailures.push({ id, failures: validation.failures });
  }
  for (const id of [...new Set(duplicateIds)]) failures.push(`duplicate id: ${id}`);

  const traitGroups = new Map<string, DesignOption[]>();
  const previewGroups = new Map<string, DesignOption[]>();
  const nameGroups = new Map<string, DesignOption[]>();
  const effectGroups = new Map<string, DesignOption[]>();
  for (const option of options) {
    if (!option || !hasText(option.id)) continue;
    const trait = `${option.category}|${normalTrait(option.distinctTrait ?? '')}`;
    const preview = option.preview && hasText(option.preview.asset) ? `${option.category}|${option.preview.asset}` : '';
    const name = `${option.category}|${normalTrait(option.name ?? '')}`;
    const effectText = (option.plainEffect ?? '').includes(': ') ? (option.plainEffect ?? '').split(': ').slice(1).join(': ') : (option.plainEffect ?? '');
    const effect = normalTrait(effectText);
    traitGroups.set(trait, [...(traitGroups.get(trait) ?? []), option]);
    if (preview) previewGroups.set(preview, [...(previewGroups.get(preview) ?? []), option]);
    nameGroups.set(name, [...(nameGroups.get(name) ?? []), option]);
    if (effect && (option.category === 'components' || option.category === 'imagery')) effectGroups.set(`${option.category}|${effect}`, [...(effectGroups.get(`${option.category}|${effect}`) ?? []), option]);
  }
  const nearPairs = new Set<string>();
  const markNear = (group: DesignOption[]) => {
    if (group.length < 2) return;
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const a = group[i];
        const b = group[j];
        if (a.id === b.id) continue;
        const pair = [a.id, b.id].sort().join(' ~ ');
        if (nearPairs.has(pair)) continue;
        nearPairs.add(pair);
        nearDuplicateFailures.push(`near duplicate or missing distinct trait: ${a.id} and ${b.id}`);
      }
    }
  };
  for (const group of traitGroups.values()) if (group[0] && normalTrait(group[0].distinctTrait ?? '').length > 0) markNear(group);
  for (const group of previewGroups.values()) markNear(group);
  for (const group of nameGroups.values()) if (group[0] && normalTrait(group[0].name ?? '').length > 0) markNear(group);
  for (const group of effectGroups.values()) markNear(group);
  failures.push(...nearDuplicateFailures);
  return { pass: failures.length === 0, failures, qualityGateFailures, duplicateIds: [...new Set(duplicateIds)], nearDuplicateFailures };
}

/** Slice 1 DesignGraph state-field contract. */
export function validateDesignGraphState(design: Partial<DesignGraph> | null | undefined): string[] {
  const failures: string[] = [];
  if (!isRecord(design)) return ['missing DesignGraph'];
  const value = design as Record<string, unknown>;
  if (!hasList(value.selected)) failures.push('DesignGraph missing selected');
  for (const key of ['locked', 'rejected', 'banned'] as const) {
    if (!Array.isArray(value[key])) failures.push(`DesignGraph missing ${key}`);
  }
  if (!hasList(value.provenance)) {
    failures.push('DesignGraph missing provenance');
  } else if (!(value.provenance as unknown[]).every((entry) => isRecord(entry) && hasText(entry.id) && hasText(entry.source) && hasText(entry.label))) {
    failures.push('DesignGraph provenance entries need id, source and label');
  }
  if (!Array.isArray(value.conflicts)) failures.push('DesignGraph missing conflicts');
  if (!('previewAsset' in value)) failures.push('DesignGraph missing previewAsset');
  return failures;
}
