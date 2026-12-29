// Shared palette shape that the library colour selector, palette studio and compiler patch pass around.
import type { PaletteColors, PaletteRole } from '../designLibrary/slice4Palettes.ts';

export interface AppliedPalette {
  presetId?: string;
  colors: PaletteColors;
  label: string;
  mode: string;
  harmony?: string;
  limited?: boolean;
  lockedRoles: PaletteRole[];
}
