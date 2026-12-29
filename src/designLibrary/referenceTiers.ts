// Real reference tiers: exportable, inspiration-only, user. Separate denominators, never merged.
// Procedural previews are never references and are never counted here.
import { REAL_REFERENCES, TEXTURE_ASSETS } from './referenceReal.generated.ts';

export type ReferenceTier = 'exportable' | 'inspiration-only' | 'user';

export interface RealReferenceRecord {
  id: string;
  tier: ReferenceTier;
  name: string;
  category: string;
  medium: string;
  era: string;
  sourceName: string;
  sourceUrl: string;
  licence: string;
  rightsClass: string;
  attribution: string;
  acquisitionDate: string;
  acquisitionMethod: string;
  exportable: boolean;
  image: string;
  thumb: string;
  width: number;
  height: number;
  imageHash: string;
  thumbHash: string;
  palette: { ground: string; ink: string; soft: string; accent: string; line: string };
  paletteExtractedFrom: string;
  traitToTake: string;
  doAdapt: string[];
  doNot: string[];
  traits: {
    typeFeel: string;
    layoutShape: string;
    material: string;
    componentShape: string;
    imageryStyle: string;
    effects: string;
    soundImplication: string;
    copyVoice: string;
  };
}

export interface TextureAsset {
  id: string;
  slug: string;
  name: string;
  file: string;
  url: string;
  width: number;
  height: number;
  tileable: boolean;
  tier: ReferenceTier;
  licence: string;
  sourceName: string;
  sourceUrl: string;
  rightsClass: string;
  usage: string;
  appliedTo: string;
  imageHash: string;
  bytes: number;
}

export const MIN_FULL_WIDTH = 1200;
export const MIN_THUMB_WIDTH = 480;

/** Every real reference record in the library, including legacy shots below the width standard. */
export function allRealReferences(): RealReferenceRecord[] {
  return REAL_REFERENCES.filter(
    (record) =>
      Boolean(record.image) &&
      record.thumb.length > 0 &&
      Boolean(record.sourceUrl) &&
      Boolean(record.licence) &&
      Boolean(record.traitToTake),
  );
}

/** Real references that meet the image standard: full view >=1200px wide, thumb >=480px, with source, licence and traits. */
export function realReferences(): RealReferenceRecord[] {
  return allRealReferences().filter((record) => record.width >= MIN_FULL_WIDTH && record.height >= MIN_THUMB_WIDTH);
}

/** Real references that are real and connected but narrow portrait phone screenshots below the 1200px standard. */
export function belowStandardReferences(): RealReferenceRecord[] {
  return allRealReferences().filter((record) => record.width < MIN_FULL_WIDTH);
}

export function textures(): TextureAsset[] {
  return TEXTURE_ASSETS;
}

export interface ReferenceTierCounts {
  exportable: number;
  inspirationOnly: number;
  inspirationOnlyBelowStandard: number;
  user: number;
  total: number;
  proceduralNotCounted: number;
  textures: number;
}

/** Honest denominators by tier. Tiers are never merged into one reference count. */
export function referenceTierCounts(userRecords = 0): ReferenceTierCounts {
  const records = realReferences();
  const exportable = records.filter((record) => record.tier === 'exportable' && record.exportable).length;
  const inspirationOnly = records.filter((record) => record.tier === 'inspiration-only' && !record.exportable).length;
  return {
    exportable,
    inspirationOnly,
    inspirationOnlyBelowStandard: belowStandardReferences().length,
    user: userRecords,
    total: exportable + inspirationOnly + userRecords,
    proceduralNotCounted: 0,
    textures: TEXTURE_ASSETS.length,
  };
}

export function referencesForTier(tier: ReferenceTier): RealReferenceRecord[] {
  return realReferences().filter((record) => record.tier === tier);
}

/** Exportable records only. Inspiration-only records export trait notes, never image files. */
export function exportableReferences(): RealReferenceRecord[] {
  return realReferences().filter((record) => record.tier === 'exportable' && record.exportable);
}

export function inspirationTraitNotes(): Array<Pick<RealReferenceRecord, 'id' | 'name' | 'sourceName' | 'sourceUrl' | 'traitToTake' | 'doAdapt' | 'doNot' | 'palette'>> {
  return allRealReferences().filter((record) => record.tier === 'inspiration-only').map((record) => ({
    id: record.id,
    name: record.name,
    sourceName: record.sourceName,
    sourceUrl: record.sourceUrl,
    traitToTake: record.traitToTake,
    doAdapt: record.doAdapt,
    doNot: record.doNot,
    palette: record.palette,
  }));
}

/** Raw procedure records exist in the legacy generated data but are never displayed or counted as references. */
export function proceduralExcludedCount(proceduralRecords: Array<{ acquisitionMethod?: string }>): number {
  return proceduralRecords.filter((record) => record.acquisitionMethod === 'generated-procedural').length;
}
