// Style pack registry. Thirteen shipped packs: pixel-16bit plus twelve deep packs from specs
// (including avalanche-ink, the three-colour Avalanche pack), with the labelled default-clean fallback when no explicit look matches.
import type { CompilePicks, DesignGraph } from '../../types.ts';
import { buildPixel16Bit, PACK_ID as PIXEL_PACK_ID } from './pixel16bit.ts';
import { buildDefaultStyle, PACK_ID as DEFAULT_PACK_ID } from './defaultStyle.ts';
import { STYLE_SPECS, buildSpecStyle, type StyleSpec } from './specs.ts';
import { chooseStylePack } from './select.ts';

export { buildPixel16Bit, pixelContrastPairs, contrastPrecise, ratioText, PACK_ID as PIXEL_PACK_ID, PACK_VERSION as PIXEL_PACK_VERSION } from './pixel16bit.ts';
export { buildDefaultStyle, PACK_ID as DEFAULT_STYLE_PACK_ID, PACK_VERSION as DEFAULT_STYLE_PACK_VERSION } from './defaultStyle.ts';
export { STYLE_SPECS, buildSpecStyle, chooseStylePack, type StyleSpec };

/** The thirteen shipped style packs: pixel-16bit plus the twelve deep specs. */
export const SHIPPED_STYLE_PACK_IDS: string[] = [PIXEL_PACK_ID, ...STYLE_SPECS.map((s) => s.id)];

export function styleSpecById(id: string): StyleSpec | undefined {
  return STYLE_SPECS.find((s) => s.id === id);
}

/** Build the DesignGraph for a style pack id. Unknown or default-clean follows the picks. */
export function buildStylePack(id: string, picks: CompilePicks = {}, cardOverride?: string): DesignGraph {
  if (id === PIXEL_PACK_ID) return buildPixel16Bit();
  const spec = styleSpecById(id);
  if (spec) return buildSpecStyle(spec);
  void DEFAULT_PACK_ID;
  return buildDefaultStyle(picks, cardOverride);
}
