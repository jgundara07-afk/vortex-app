// Legacy migration ledger for 71 library reference cards and 16 taste cards.
// A legacy card never counts as integrated until rights, preview, traits, dedupe and quality gate pass.
import { LIBRARY } from '../v2/library.ts';
import { TASTE_CARDS } from '../v2/designEngine.ts';
import { validateDesignOption, type DesignOption, type OptionRights } from './schema.ts';

export interface MigrationEntry {
  sourceId: string;
  category: 'references' | 'libraries';
  displayName: string;
  source: string;
  licence: string;
  dedupe: { key: string; status: 'unique' | 'duplicate'; duplicateOf: string | null };
  rights: OptionRights;
  preview: { kind: 'image' | 'none'; image: string; archetype: string };
  qualityGate: { pass: boolean; failures: string[] };
  migrationStatus: 'blocked' | 'ready';
  blockers: string[];
  integrated: false;
}

export interface MigrationGroup {
  total: number;
  unique: number;
  duplicates: number;
  integrated: number;
  readyToMigrate: number;
  blocked: number;
  entries: MigrationEntry[];
}

export interface MigrationPlan {
  generatedFrom: string[];
  references: MigrationGroup;
  libraries: MigrationGroup;
  summary: { total: number; unique: number; duplicates: number; integrated: number; readyToMigrate: number; blocked: number };
}

function normKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function baseCandidate(
  id: string,
  category: 'references' | 'libraries',
  name: string,
  plainEffect: string,
  tags: string[],
  image: string,
  why: string,
): DesignOption {
  const isReference = category === 'references';
  return {
    id,
    category,
    name,
    plainEffect,
    whenToUse: why,
    preview: isReference
      ? { kind: 'image', asset: image, archetype: '', alt: `${name} legacy library image` }
      : { kind: 'none', asset: '', archetype: '', alt: 'No preview on legacy taste card.' },
    provenance: 'migrated-legacy',
    rights: {
      status: isReference ? 'unknown' : 'unknown',
      licence: isReference ? 'Unknown; legacy card has no licence field' : 'Unknown; licence must be confirmed',
      allowedUse: 'Internal inspiration only until migration checks pass.',
      exportable: false,
    },
    tokens: tags.length > 0 ? tags : ['legacy-card: no measured tokens'],
    appliesTo: [tags[0] ?? 'legacy-unknown'],
    compatibility: {
      aesthetics: tags.slice(0, 3),
      eras: ['legacy-unclassified'],
      media: ['software'],
      density: ['unknown'],
      mood: [],
      productTypes: [tags[0] ?? 'unknown'],
      platform: ['web'],
      mode: ['unknown'],
      colorfulness: ['unknown'],
      geometry: ['unknown'],
      texture: ['unknown'],
      performanceCost: 'medium',
    },
    conflicts: { conflictsWith: [], bans: [], repair: 'Run trait and ban extraction before migration.' },
    accessibility: 'Not verified on the legacy card.',
    performance: { cost: 'medium', note: 'Legacy card asset weight is not quality-gated.', fallback: 'Use text traits only until the image is approved.' },
    implementation: 'Migration requires rights, preview, role controls, trait extraction and verification.',
    verification: 'Rights check, product-archetype preview check, contrast/accessibility check and distinct-trait check.',
    distinctTrait: why,
    nearestNeighbor: { id: 'unassigned', difference: 'Nearest neighbor is computed during migration.' },
    states: { selected: false, locked: false, rejected: false, banned: false },
  };
}

function makeEntry(
  candidate: DesignOption,
  source: string,
  licence: string,
  dedupeKey: string,
  duplicateOf: string | null,
  preview: MigrationEntry['preview'],
): MigrationEntry {
  const validation = validateDesignOption(candidate, candidate.category);
  const blockers: string[] = [];
  if (duplicateOf) blockers.push(`Duplicate of ${duplicateOf}`);
  if (candidate.rights.status === 'unknown') blockers.push('Rights unknown');
  if (!candidate.preview.archetype) blockers.push('Preview is not on a product archetype');
  if (!validation.pass) blockers.push(...validation.failures.map((failure) => `Quality gate: ${failure}`));
  const migrationStatus = blockers.length === 0 && validation.pass && !duplicateOf ? 'ready' : 'blocked';
  return {
    sourceId: candidate.id,
    category: candidate.category as 'references' | 'libraries',
    displayName: candidate.name,
    source,
    licence,
    dedupe: { key: dedupeKey, status: duplicateOf ? 'duplicate' : 'unique', duplicateOf },
    rights: candidate.rights,
    preview,
    qualityGate: { pass: validation.pass, failures: validation.failures },
    migrationStatus,
    blockers: [...new Set(blockers)],
    integrated: false,
  };
}

export function buildMigrationPlan(): MigrationPlan {
  const seenRefKeys = new Map<string, string>();
  const seenNames = new Map<string, string>();
  const references: MigrationEntry[] = [];
  for (const card of LIBRARY) {
    const candidate = baseCandidate(
      `legacy-reference:${card.id}`,
      'references',
      card.name,
      card.why,
      card.tags,
      card.image,
      `Legacy ${card.category} reference card: ${card.layout}. ${card.components}.`,
    );
    const keys = [`url:${normKey(card.url)}`, `name:${normKey(card.name)}`];
    const duplicateOf = keys.map((key) => seenRefKeys.get(key)).find(Boolean) ?? seenNames.get(`name:${normKey(card.name)}`) ?? null;
    keys.forEach((key) => seenRefKeys.set(key, seenRefKeys.get(key) ?? card.id));
    seenNames.set(`name:${normKey(card.name)}`, seenNames.get(`name:${normKey(card.name)}`) ?? card.id);
    references.push(makeEntry(candidate, card.url, 'Unknown; legacy card has no licence field', keys[0], duplicateOf ?? null, { kind: 'image', image: card.image, archetype: '' }));
  }

  const libraries: MigrationEntry[] = [];
  for (const card of TASTE_CARDS) {
    const licenceUnknown = /as declared|community card/i.test(card.licence) || /community card/i.test(card.source);
    const candidate = baseCandidate(
      `legacy-library:${card.id}`,
      'libraries',
      card.name,
      `${card.does} ${card.cost}`,
      ['library-card', card.core ? 'core' : 'optional', card.source],
      '',
      card.useWhen,
    );
    candidate.rights = {
      status: licenceUnknown ? 'unknown' : 'clear',
      licence: card.licence,
      allowedUse: licenceUnknown ? 'Internal inspiration only until the author confirms rights.' : 'Declared by the card licence field.',
      exportable: !licenceUnknown,
    };
    const key = `name:${normKey(card.name)}`;
    const duplicateOf = seenNames.get(key) ?? null;
    seenNames.set(key, seenNames.get(key) ?? card.id);
    libraries.push(makeEntry(candidate, card.source, card.licence, key, duplicateOf, { kind: 'none', image: '', archetype: '' }));
  }

  const group = (entries: MigrationEntry[]): MigrationGroup => ({
    total: entries.length,
    unique: entries.filter((entry) => entry.dedupe.status === 'unique').length,
    duplicates: entries.filter((entry) => entry.dedupe.status === 'duplicate').length,
    integrated: entries.filter((entry) => entry.integrated).length,
    readyToMigrate: entries.filter((entry) => entry.migrationStatus === 'ready').length,
    blocked: entries.filter((entry) => entry.migrationStatus === 'blocked').length,
    entries,
  });
  const refs = group(references);
  const libs = group(libraries);
  return {
    generatedFrom: ['src/v2/library.generated.ts', 'src/v2/designEngine.ts'],
    references: refs,
    libraries: libs,
    summary: {
      total: refs.total + libs.total,
      unique: refs.unique + libs.unique,
      duplicates: refs.duplicates + libs.duplicates,
      integrated: refs.integrated + libs.integrated,
      readyToMigrate: refs.readyToMigrate + libs.readyToMigrate,
      blocked: refs.blocked + libs.blocked,
    },
  };
}
