// Maps real reference records (public-domain exportable art, inspiration-only legacy screenshots)
// into the ReferenceRecord shape used by the reference engine, compiler and reference pack.
import type { ReferenceRecord, ReferenceRole } from './slice3References.ts';
import { realReferences, type RealReferenceRecord } from './referenceTiers.ts';

const REAL_ROLES: ReferenceRole[] = ['base', 'accent', 'colour-only', 'layout-only', 'type-only', 'material-only', 'mood-only', 'reject', 'avoid'];

function distributionOf(record: RealReferenceRecord): ReferenceRecord['distribution'] {
  if (record.category === 'software') return 'software';
  if (record.category === 'games') return 'games';
  if (record.category === 'editorial-print') return 'editorial-print';
  return 'other-non-software';
}

export function toReferenceRecord(real: RealReferenceRecord): ReferenceRecord {
  const anchors = [real.palette.ground, real.palette.ink, real.palette.soft, real.palette.accent, real.palette.line];
  const exportable = real.tier === 'exportable' && real.exportable;
  const rightsStatus: ReferenceRecord['rightsStatus'] = exportable ? 'clear' : 'internal-only';
  const roles = REAL_ROLES.filter((role) => exportable || role !== 'material-only');
  const tokens = [
    `ground: ${real.palette.ground}`,
    `ink: ${real.palette.ink}`,
    `soft: ${real.palette.soft}`,
    `accent: ${real.palette.accent}`,
    `line: ${real.palette.line}`,
    `medium: ${real.medium}`,
    `era: ${real.era}`,
    `tier: ${real.tier === 'inspiration-only' ? 'inspiration only' : real.tier}`,
    `licence: ${real.licence}`,
  ];
  return {
    id: real.id,
    name: real.name,
    category: 'references',
    distribution: distributionOf(real),
    medium: real.medium,
    era: real.era,
    role: 'base',
    roles,
    sourceName: real.sourceName,
    sourceUrl: real.sourceUrl,
    acquisitionDate: real.acquisitionDate,
    acquisitionMethod: real.acquisitionMethod,
    rightsClass: real.rightsClass as ReferenceRecord['rightsClass'],
    exportable,
    rightsStatus,
    licence: real.licence,
    allowedUse: exportable ? 'Internal use and reference-pack export; adapt traits, never copy identity' : 'Internal inspiration only; trait notes and source link only, never export the image',
    attribution: real.attribution,
    expiryNote: exportable ? 'No expiry; CC0 public-domain dedication. Re-verify at source if re-published.' : 'No expiry; page content can change. Trait notes recorded on ' + real.acquisitionDate + '.',
    imageHash: real.imageHash,
    thumb: real.thumb,
    preview: real.image,
    previewOption: { kind: 'image', asset: real.image, archetype: real.category, alt: real.name },
    previewWidth: real.width,
    previewHeight: real.height,
    traitToTake: real.traitToTake,
    doAdapt: real.doAdapt,
    doNot: real.doNot,
    tokens,
    traits: {
      paletteAnchors: anchors,
      typeFeel: real.traits.typeFeel,
      layoutShape: real.traits.layoutShape,
      material: real.traits.material,
      componentShape: real.traits.componentShape,
      imageryStyle: real.traits.imageryStyle,
      effects: real.traits.effects,
      soundImplication: real.traits.soundImplication,
      copyVoice: real.traits.copyVoice,
    },
    plainEffect: real.traitToTake,
    whenToUse: exportable ? 'Use when its medium and traits fit the project; image may be exported with its licence record.' : 'Use for trait picking only; the image file is never exported.',
    provenance: 'authored',
    rights: { status: rightsStatus, licence: real.licence, allowedUse: exportable ? 'Internal use and reference export' : 'Internal inspiration only', exportable },
    appliesTo: ['references', real.category],
    compatibility: {
      aesthetics: [],
      eras: [real.era],
      media: [real.medium],
      density: ['balanced'],
      mood: [],
      productTypes: [real.category],
      platform: ['web'],
      mode: ['reference'],
      colorfulness: ['measured from image'],
      geometry: ['measured from image'],
      texture: [real.traits.imageryStyle],
      performanceCost: 'low',
    },
    conflicts: { conflictsWith: [], bans: [], repair: 'Use only the listed traits; never copy identity.' },
    accessibility: 'Check contrast of extracted palette roles before using them as UI colours.',
    performance: { cost: 'low', note: `Real image ${real.width}x${real.height}px; thumb ${real.thumb}.`, fallback: 'Use trait notes only.' },
    implementation: `Reference lesson: ${real.traitToTake}`,
    verification: 'Rights, source and licence are recorded on the record; image standard checked by the generator.',
    distinctTrait: `${real.name}: ${real.traitToTake}`,
    nearestNeighbor: { id: 'unassigned', difference: 'Real reference; neighbor difference recorded in the tier ledger.' },
    states: { selected: false, locked: false, rejected: false, banned: false },
    sourceKind: 'authored-reference',
  };
}

export function referenceRecordsFromReal(): ReferenceRecord[] {
  return realReferences().map(toReferenceRecord);
}
