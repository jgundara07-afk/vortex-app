// Exact pilot category registry from design-library delta section 2.
import type { CategoryId } from './schema.ts';

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  /** Exact minimum for pilot completion. Do not change without recording the reason. */
  pilot: number;
  /** Where current bundled records are read from for the count manifest. */
  currentSource: string;
}

export const CATEGORY_REGISTRY: CategoryDefinition[] = [
  { id: 'aesthetics', label: 'Aesthetics', pilot: 50, currentSource: '13 shipped style packs in src/compiler/packs/style' },
  { id: 'palettes', label: 'Palette presets', pilot: 100, currentSource: '13 palette token sets in shipped style packs; custom controls are separate' },
  { id: 'references', label: 'Image-backed references', pilot: 200, currentSource: '36 text fixtures in style packs; 71 legacy library images are disconnected' },
  { id: 'typography', label: 'Typography pairings', pilot: 40, currentSource: '13 typography role sets in shipped style packs' },
  { id: 'layouts', label: 'Layout patterns', pilot: 30, currentSource: '13 layout stances in shipped style packs' },
  { id: 'components', label: 'Component recipes', pilot: 60, currentSource: 'none bundled' },
  { id: 'imagery', label: 'Imagery and icon styles', pilot: 30, currentSource: 'none bundled' },
  { id: 'materials', label: 'Materials and textures', pilot: 40, currentSource: '13 material sets in shipped style packs' },
  { id: 'motion', label: 'Motion presets', pilot: 35, currentSource: '13 motion sets in shipped style packs' },
  { id: 'effects', label: 'Effects and rendering', pilot: 30, currentSource: '13 effect sets in shipped style packs' },
  { id: 'sound', label: 'Sound packs', pilot: 15, currentSource: '6 shipped style packs with non-default sound rules' },
  { id: 'copyVoices', label: 'Copy voices', pilot: 12, currentSource: 'none bundled' },
  { id: 'accessibility', label: 'Accessibility and performance settings', pilot: 12, currentSource: '1 shared default accessibility rule set' },
  { id: 'libraries', label: 'Libraries, repos, and taste cards', pilot: 25, currentSource: '16 legacy taste cards, disconnected; 71 legacy reference cards tracked separately' },
];

export const PILOT_TOTAL = 679;

export function registryPilotTotal(): number {
  return CATEGORY_REGISTRY.reduce((sum, category) => sum + category.pilot, 0);
}
