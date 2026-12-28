// Pro axes for shipped style packs only (Gate 2, delta 15.1 / 15.11). Exposes only the axes
// a pack actually implements and hides the rest. No fake axes: each axis value comes from
// the pack's real DesignGraph field; axes with no pack data are listed as hidden.
import type { DesignGraph } from './types.ts';

export interface ProAxis {
  id: string;
  label: string;
  value: string[];
  implemented: true;
}

export interface ProAxesView {
  packId: string;
  axes: ProAxis[];
  hidden: string[];
}

const CANDIDATE_AXES: Array<{ id: string; label: string; read: (d: DesignGraph) => string[] }> = [
  { id: 'tokens', label: 'Palette and tokens', read: (d) => d.tokens.map((t) => `${t.name}: ${t.hex}`) },
  { id: 'typography', label: 'Type roles', read: (d) => d.typography.map((t) => `${t.role}: ${t.font} (${t.licence})`) },
  { id: 'layout', label: 'Layout and composition', read: (d) => d.layout },
  { id: 'material', label: 'Material and texture', read: (d) => [...d.rendering, ...d.material] },
  { id: 'motion', label: 'Motion', read: (d) => d.motion },
  { id: 'effects', label: 'Effects', read: (d) => d.effects },
  { id: 'sound', label: 'Sound', read: (d) => d.sound },
  { id: 'bans', label: 'Bans', read: (d) => d.bans },
  { id: 'colour-limit', label: 'UI colour limit', read: (d) => (d.maxUiColors ? [`Maximum ${d.maxUiColors} UI colours: ${d.tokens.map((t) => t.hex).join(', ')}`] : []) },
  { id: 'pixel-assets', label: 'Pixel tile and sprite pipeline', read: (d) => (d.packId === 'pixel-16bit' ? d.assetPipeline : []) },
  { id: 'references', label: 'Reference records', read: (d) => d.references.map((r) => `${r.name}: ${r.assumption ?? ''}`) },
];

/** Axes explicitly not implemented by any shipped pack in this pilot; always hidden, never faked. */
const HIDDEN_AXES: Array<{ id: string; label: string; read: (d: DesignGraph) => string[] }> = [
  { id: 'components', label: 'Component recipes', read: () => [] },
  { id: 'imagery', label: 'Photography and imagery treatment', read: () => [] },
  { id: 'data-display', label: 'Charts and data display', read: () => [] },
  { id: 'navigation', label: 'Navigation patterns', read: () => [] },
  { id: 'forms', label: 'Form and input states', read: () => [] },
  { id: 'illustration', label: 'Generated illustration set', read: () => [] },
];

export function proAxesFor(design: DesignGraph): ProAxesView {
  const axes: ProAxis[] = [];
  const hidden: string[] = [];
  for (const axis of CANDIDATE_AXES) {
    let values: string[] = [];
    try {
      values = axis.read(design).filter((v) => Boolean(v && v.trim()));
    } catch {
      values = [];
    }
    if (values.length > 0) axes.push({ id: axis.id, label: axis.label, value: values, implemented: true });
    else hidden.push(axis.label);
  }
  for (const axis of HIDDEN_AXES) hidden.push(axis.label);
  return { packId: design.packId, axes, hidden };
}
