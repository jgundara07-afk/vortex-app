// Slice 3 reference repository: rights ledger, 200 image-backed records, legacy audit, role composition.
// Built from Vortex rules. No model lane ran.
import { LIBRARY } from '../v2/library.ts';
import { TASTE_CARDS } from '../v2/designEngine.ts';
import type { DesignOption, OptionCompatibility, OptionPreview, OptionRights } from './schema.ts';
import { referenceRecordsFromReal } from './realReferenceAdapter.ts';
import { sha256Bytes } from './hashSha256.ts';

export type ReferenceRole =
  | 'base'
  | 'accent'
  | 'colour-only'
  | 'layout-only'
  | 'type-only'
  | 'material-only'
  | 'motion-only'
  | 'mood-only'
  | 'mechanics-flow-only'
  | 'reject'
  | 'avoid';

export type ReferenceDistribution = 'software' | 'games' | 'editorial-print' | 'other-non-software';
export type ReferenceRightsClass = 'user-supplied' | 'licensed' | 'public-domain' | 'generated-procedural' | 'commercial-screenshot' | 'unknown';

export interface ReferenceTraits {
  paletteAnchors: string[];
  typeFeel: string;
  layoutShape: string;
  material: string;
  componentShape: string;
  imageryStyle: string;
  effects: string;
  soundImplication: string;
  copyVoice: string;
}

export interface ReferenceRecord {
  id: string;
  name: string;
  category: 'references';
  distribution: ReferenceDistribution;
  medium: string;
  era: string;
  role: ReferenceRole;
  roles: ReferenceRole[];
  sourceName: string;
  sourceUrl: string;
  acquisitionDate: string;
  acquisitionMethod: string;
  rightsClass: ReferenceRightsClass;
  exportable: boolean;
  rightsStatus: DesignOption['rights']['status'];
  licence: string;
  allowedUse: string;
  attribution: string;
  expiryNote: string;
  imageHash: string;
  thumb: string;
  preview: string;
  previewOption: OptionPreview;
  previewStructure?: { archetype: string; elements: string[]; signature: string };
  previewWidth: number;
  previewHeight: number;
  traitToTake: string;
  doAdapt: string[];
  doNot: string[];
  tokens: string[];
  traits: ReferenceTraits;
  plainEffect: string;
  whenToUse: string;
  provenance: DesignOption['provenance'];
  rights: OptionRights;
  appliesTo: string[];
  compatibility: OptionCompatibility;
  conflicts: DesignOption['conflicts'];
  accessibility: string;
  performance: DesignOption['performance'];
  implementation: string;
  verification: string;
  distinctTrait: string;
  nearestNeighbor: DesignOption['nearestNeighbor'];
  states: DesignOption['states'];
  sourceKind?: DesignOption['sourceKind'];
}

export interface ReferenceSelection {
  id: string;
  role: ReferenceRole;
}

export interface ReferenceLedger {
  total: number;
  exportableTotal: number;
  inspirationOnlyTotal: number;
  byDistribution: Record<ReferenceDistribution, number>;
  byRightsClass: Record<string, number>;
  byRole: Record<string, number>;
  records: ReferenceRecord[];
}

export interface LegacyAuditEntry {
  id: string;
  source: 'library' | 'taste-card';
  name: string;
  pass: boolean;
  rightsPass: boolean;
  previewPass: boolean;
  traitPass: boolean;
  blockers: string[];
}

export interface LegacyAudit {
  attempted: number;
  passed: number;
  failed: number;
  entries: LegacyAuditEntry[];
}

export interface ReferenceComposition {
  selections: ReferenceSelection[];
  weights: Record<string, number>;
  base: ReferenceRecord | null;
  accent: ReferenceRecord | null;
  reject: string[];
  avoid: string[];
  fields: {
    colour: string[];
    type: string[];
    layout: string[];
    material: string[];
    motion: string[];
    mood: string[];
    mechanics: string[];
  };
  tokens: string[];
  presetIdentityRequired: false;
}

const ROLE_WEIGHT: Record<ReferenceRole, number> = {
  base: 1,
  accent: 0.35,
  'colour-only': 0.4,
  'layout-only': 0.3,
  'type-only': 0.3,
  'material-only': 0.2,
  'motion-only': 0.2,
  'mood-only': 0.25,
  'mechanics-flow-only': 0.2,
  reject: 0,
  avoid: 0,
};

/** Real references only (exportable + inspiration-only). Legacy procedural records are never returned or counted here. */
export function buildReferenceRecords(): ReferenceRecord[] {
  return referenceRecordsFromReal();
}

/** Convert image-backed reference records into DesignOption records for the count manifest and quality gate. */
export function buildReferenceOptions(): DesignOption[] {
  return buildReferenceRecords().map((record) => ({
    id: record.id,
    category: 'references',
    name: record.name,
    plainEffect: record.plainEffect,
    whenToUse: record.whenToUse,
    preview: record.previewOption,
    provenance: record.provenance,
    rights: record.rights,
    tokens: record.tokens,
    appliesTo: record.appliesTo,
    compatibility: record.compatibility,
    conflicts: record.conflicts,
    accessibility: record.accessibility,
    performance: record.performance,
    implementation: record.implementation,
    verification: record.verification,
    distinctTrait: record.distinctTrait,
    nearestNeighbor: record.nearestNeighbor,
    states: record.states,
  }));
}

export function referenceRightsLedger(): ReferenceLedger {
  const records = buildReferenceRecords();
  const byDistribution: Record<ReferenceDistribution, number> = {
    software: 0,
    games: 0,
    'editorial-print': 0,
    'other-non-software': 0,
  };
  const byRightsClass: Record<string, number> = {};
  const byRole: Record<string, number> = {};
  for (const record of records) {
    byDistribution[record.distribution] += 1;
    byRightsClass[record.rightsClass] = (byRightsClass[record.rightsClass] ?? 0) + 1;
    byRole[record.role] = (byRole[record.role] ?? 0) + 1;
  }
  const exportableTotal = records.filter((record) => record.exportable).length;
  return {
    total: records.length,
    exportableTotal,
    inspirationOnlyTotal: records.length - exportableTotal,
    byDistribution,
    byRightsClass,
    byRole,
    records,
  };
}

/**
 * Legacy 87 = 71 harvested library reference cards + 16 legacy taste cards.
 * They enter the ledger only when rights, product-archetype preview and trait checks all pass.
 */
export function auditLegacyReferences(): LegacyAudit {
  const entries: LegacyAuditEntry[] = [];
  for (const card of LIBRARY) {
    const tagList = Array.isArray(card.tags) ? card.tags : String(card.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean);
    const rightsPass = false;
    const previewPass = false;
    const traitPass = tagList.length >= 2 && Boolean(card.layout) && Boolean(card.components);
    const blockers: string[] = [];
    if (!rightsPass) blockers.push('Rights unknown: legacy harvested image has no documented licence or export permission');
    if (!previewPass) blockers.push('Preview is not on a named product archetype');
    if (!traitPass) blockers.push('Trait extraction is incomplete (needs palette, type, layout, material and do/do-not)');
    entries.push({
      id: `legacy-reference:${card.id}`,
      source: 'library',
      name: card.name,
      pass: rightsPass && previewPass && traitPass,
      rightsPass,
      previewPass,
      traitPass,
      blockers,
    });
  }
  for (const card of TASTE_CARDS) {
    const rightsUnknown = /as declared|community card/i.test(card.licence) || /community card/i.test(card.source);
    const rightsPass = !rightsUnknown;
    const previewPass = false;
    const traitPass = Boolean(card.does) && Boolean(card.useWhen);
    const blockers: string[] = [];
    if (!rightsPass) blockers.push('Rights unresolved: legacy taste card licence is not confirmed');
    if (!previewPass) blockers.push('No reference image preview exists on this legacy taste card');
    if (!traitPass) blockers.push('Trait extraction is incomplete');
    entries.push({
      id: `legacy-taste:${card.id}`,
      source: 'taste-card',
      name: card.name,
      pass: rightsPass && previewPass && traitPass,
      rightsPass,
      previewPass,
      traitPass,
      blockers,
    });
  }
  const passed = entries.filter((entry) => entry.pass).length;
  return { attempted: entries.length, passed, failed: entries.length - passed, entries };
}

/** Map selected references and roles into section 16 composition fields. No preset identity is required. */
export function composeReferenceRoles(selections: ReferenceSelection[], records: ReferenceRecord[] = buildReferenceRecords()): ReferenceComposition {
  const byId = new Map(records.map((record) => [record.id, record]));
  const weights: Record<string, number> = {};
  const reject: string[] = [];
  const avoid: string[] = [];
  const fields: ReferenceComposition['fields'] = { colour: [], type: [], layout: [], material: [], motion: [], mood: [], mechanics: [] };
  const tokens: string[] = [];
  const nearBlack = (hex: string) => { const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return false; const v = parseInt(m[1], 16); return Math.max((v >> 16) & 255, (v >> 8) & 255, v & 255) < 0x20; };
  const tokenNearBlack = (token: string) => { const m = /#([0-9a-f]{6})/i.exec(token); return Boolean(m && nearBlack(`#${m[1]}`)); };
  let base: ReferenceRecord | null = null;
  let accent: ReferenceRecord | null = null;
  const cleanSelections: ReferenceSelection[] = [];
  for (const selection of selections) {
    const record = byId.get(selection.id);
    if (!record) continue;
    cleanSelections.push(selection);
    const weight = ROLE_WEIGHT[selection.role] ?? 0;
    weights[record.id] = (weights[record.id] ?? 0) + weight;
    if (selection.role === 'reject') {
      reject.push(record.id);
      continue;
    }
    if (selection.role === 'avoid') {
      avoid.push(record.id);
      continue;
    }
    if (selection.role === 'base' && !base) base = record;
    if (selection.role === 'accent' && !accent) accent = record;
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'colour-only') {
      const anchors = record.traits.paletteAnchors.filter((hex) => !nearBlack(hex));
      fields.colour.push(`${record.name}: palette anchors ${anchors.length ? anchors.join(' / ') : 'none kept (near-black skipped)'}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'type-only') {
      fields.type.push(`${record.name}: ${record.traits.typeFeel}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'layout-only') {
      fields.layout.push(`${record.name}: ${record.traits.layoutShape}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'material-only') {
      fields.material.push(`${record.name}: ${record.traits.material}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'motion-only') {
      fields.motion.push(`${record.name}: ${record.traits.effects}; ${record.traits.soundImplication}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'mood-only') {
      fields.mood.push(`${record.name}: ${record.compatibility.mood.join(', ')}`);
    }
    if (selection.role === 'base' || selection.role === 'accent' || selection.role === 'mechanics-flow-only') {
      fields.mechanics.push(`${record.name}: ${record.traits.componentShape} — ${record.traits.layoutShape}`);
    }
    tokens.push(...record.tokens.filter((token) => !tokenNearBlack(token)));
  }
  // Collapse selected roles into one line per record per field.
  for (const key of Object.keys(fields) as Array<keyof ReferenceComposition['fields']>) {
    fields[key] = [...new Set(fields[key])];
  }
  return {
    selections: cleanSelections,
    weights,
    base,
    accent,
    reject: [...new Set(reject)],
    avoid: [...new Set(avoid)],
    fields,
    tokens: [...new Set(tokens)],
    presetIdentityRequired: false,
  };
}

function decodeBase64DataUrl(value: string): Uint8Array | null {
  try {
    const binary = atob(value.slice(value.indexOf(',') + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.length > 0 ? bytes : null;
  } catch {
    return null;
  }
}

function hash64(text: string): string {
  return sha256Bytes(new TextEncoder().encode(text));
}

let userReferenceCounter = 0;

/** Local-only user reference handling. No network request is attempted. */
export function handleUserReference(input: { mode: 'upload' | 'link' | 'paste-image' | 'named' | 'described'; value: string; fileName?: string }): { ok: boolean; label: string; record: ReferenceRecord | null; error?: string } {
  const value = (input.value ?? '').trim();
  const now = '2026-12-28';
  // Deterministic per input and call order so rerunning the oracle does not dirty tracked evidence.
  const makeId = (prefix: string) => `user-reference:${prefix}:${hash64(`${input.mode}:${value}:${input.fileName ?? ''}:${prefix}`).slice(0, 7)}:${(userReferenceCounter += 1)}`;
  const makeRecord = (prefix: string, name: string, rightsClass: ReferenceRightsClass, exportable: boolean, preview: string, traitToTake: string, rightsStatus: ReferenceRecord['rightsStatus'], label: string): ReferenceRecord => {
    const id = makeId(prefix);
    return {
      id,
      name,
      category: 'references',
      distribution: 'other-non-software',
      medium: 'user reference',
      era: 'user supplied',
      role: 'base',
      roles: ['base', 'accent', 'layout-only', 'type-only', 'colour-only'],
      sourceName: input.fileName ? `User file: ${input.fileName}` : `User ${input.mode}`,
      sourceUrl: '',
      acquisitionDate: now,
      acquisitionMethod: input.mode,
      rightsClass,
      exportable,
      rightsStatus,
      licence: exportable ? 'User supplied; user confirms right to use and export' : 'Unknown; internal inspiration only',
      allowedUse: exportable ? 'Internal use and reference-pack export, subject to user rights confirmation' : 'Internal inspiration only; never export the image',
      attribution: input.fileName ? `User supplied (${input.fileName})` : 'User supplied in Vortex',
      expiryNote: 'No expiry recorded; user may remove the local reference',
      imageHash: hash64(preview || `${id}:${traitToTake}`),
      thumb: preview,
      preview,
      previewOption: { kind: preview ? 'image' : 'none', asset: preview, archetype: 'user-reference', alt: `User reference: ${name}` },
      previewWidth: 0,
      previewHeight: 0,
      traitToTake,
      doAdapt: ['Adapt the described traits', 'Keep the user content and own identity'],
      doNot: ['Do not copy third-party brand identity or assets', 'Do not export if rights are unknown'],
      tokens: ['source: user supplied', 'purpose: reference lesson'],
      traits: {
        paletteAnchors: [],
        typeFeel: 'not measured',
        layoutShape: 'not measured',
        material: 'not measured',
        componentShape: 'not measured',
        imageryStyle: preview ? 'user supplied image' : 'none',
        effects: 'none measured',
        soundImplication: 'none',
        copyVoice: 'plain',
      },
      plainEffect: `${label}.`,
      whenToUse: 'Use as a local reference lesson; confirm rights before export.',
      provenance: 'user-supplied',
      rights: { status: rightsStatus, licence: exportable ? 'User supplied; user confirms rights' : 'Unknown', allowedUse: exportable ? 'Internal use and reference export' : 'Internal inspiration only', exportable },
      appliesTo: ['user-reference'],
      compatibility: { aesthetics: [], eras: ['user'], media: ['reference'], density: ['unknown'], mood: ['user'], productTypes: ['user-reference'], platform: ['web'], mode: ['unknown'], colorfulness: ['unknown'], geometry: ['unknown'], texture: ['unknown'], performanceCost: 'low' },
      conflicts: { conflictsWith: [], bans: [], repair: 'Confirm rights and traits before using this reference.' },
      accessibility: 'Verify contrast and focus before using this reference.',
      performance: { cost: 'low', note: 'Local user reference; file size not measured.', fallback: 'Use trait notes only.' },
      implementation: `Use this reference lesson only: ${traitToTake}`,
      verification: 'Confirm rights label and traits before including it in a build.',
      distinctTrait: `${name}: ${traitToTake}`,
      nearestNeighbor: { id: 'unassigned', difference: 'User reference has no nearest neighbor yet.' },
      states: { selected: false, locked: false, rejected: false, banned: false },
    };
  };
  if (input.mode === 'upload' || input.mode === 'paste-image') {
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value)) {
      return { ok: false, label: 'Could not decode image data; upload a PNG, JPEG or WebP or describe the reference.', record: null, error: 'decode-failed' };
    }
    const bytes = decodeBase64DataUrl(value);
    if (!bytes) {
      return { ok: false, label: 'Could not decode image data; the data URL has no image bytes.', record: null, error: 'decode-failed' };
    }
    const name = input.fileName?.trim() || 'Uploaded reference';
    const record = makeRecord('upload', name, 'user-supplied', true, value, `Use the uploaded image "${name}" as a visual reference; confirm it is yours or licensed, then adapt its focal hierarchy, colour balance and density without copying identity.`, 'clear', 'User image data URL accepted locally');
    record.imageHash = sha256Bytes(bytes);
    record.medium = `user image (${bytes.length} bytes decoded)`;
    return { ok: true, label: 'User image data URL accepted locally and its bytes hashed. Rights: user-supplied; export allowed only if you confirm rights. Image format magic bytes are not verified.', record };
  }
  if (input.mode === 'link') {
    return { ok: false, label: 'Link not fetched locally; no scrape was attempted. Paste an image or describe the reference instead.', record: null, error: 'link-not-fetched' };
  }
  if (input.mode === 'named') {
    if (!value) return { ok: false, label: 'Write a reference name first.', record: null, error: 'empty' };
    const record = makeRecord('named', value, 'unknown', false, '', `Named reference "${value}" kept as an editable assumption; traits are unknown until you describe them or upload an image.`, 'unknown', 'Named reference kept as text-only assumption');
    return { ok: true, label: 'Named reference kept as text-only assumption; traits unknown and image export blocked until rights and preview are supplied.', record };
  }
  if (input.mode === 'described') {
    if (!value) return { ok: false, label: 'Describe the reference first.', record: null, error: 'empty' };
    const record = makeRecord('described', value.slice(0, 60), 'user-supplied', false, '', `Described reference: ${value}. Take the described mood, density and palette cues; no image was fetched or created.`, 'clear', 'Described reference stored as token-only trait notes');
    return { ok: true, label: 'Described reference stored as trait notes only; no image exists, so it is never exportable and never counted as an image reference.', record };
  }
  return { ok: false, label: 'Unsupported reference mode.', record: null, error: 'unsupported' };
}
