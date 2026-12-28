// Shared Slice 1 DesignGraph state defaults for style pack builders.
import type { DesignGraph } from './types.ts';

export function designStateFor(input: {
  packId: string;
  aestheticId: string;
  paletteName: string;
  styled: boolean;
  fallbackLabel: string;
  hasSoundOption?: boolean;
}): Pick<DesignGraph, 'selected' | 'locked' | 'rejected' | 'banned' | 'provenance' | 'conflicts' | 'previewAsset'> {
  const source: DesignGraph['provenance'][number]['source'] = input.styled ? 'style-pack' : 'default';
  const selected = [
    `aesthetic:${input.aestheticId}`,
    `palette:${input.packId}`,
    `typography:${input.packId}`,
    `layout:${input.packId}`,
    `material:${input.packId}`,
    `motion:${input.packId}`,
    `effects:${input.packId}`,
    ...(input.hasSoundOption ? [`sound:${input.packId}`] : []),
  ];
  return {
    selected,
    locked: [],
    rejected: [],
    banned: [],
    provenance: selected.map((id) => ({
      id,
      label: id.split(':')[0],
      source,
      detail: input.fallbackLabel,
    })),
    conflicts: [],
    previewAsset: null,
  };
}
