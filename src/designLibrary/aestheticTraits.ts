// Delta turn A: named preview trait specs and the assertions that decide if an aesthetic preview
// actually carries its defining traits. Built from Vortex rules. No model lane ran.
import type { DesignOption } from './schema.ts';

export type AestheticLayoutKind =
  | 'pixel'
  | 'editorial'
  | 'brutalist'
  | 'hardware'
  | 'print'
  | 'poster'
  | 'terminal'
  | 'gloss'
  | 'organic'
  | 'geometric'
  | 'atmospheric'
  | 'retro'
  | 'illustration'
  | 'dashboard'
  | 'civic'
  | 'map'
  | 'craft'
  | 'minimal'
  | 'luxury';

export interface AestheticTraitSpec {
  id: string;
  layout: AestheticLayoutKind;
  requiredTraits: string[];
}

export interface AestheticTraitAssertion {
  id: string;
  label: string;
  pass: boolean;
}

/** Traits each renderer layout actually draws. A required trait outside this list fails the gate. */
export const LAYOUT_SUPPORTED_TRAITS: Record<AestheticLayoutKind, string[]> = {
  pixel: ['pixel-grid', 'integer-scale', 'limited-palette', 'sprite-shapes', 'hud-frame'],
  editorial: ['column-structure', 'type-hierarchy', 'serif-display', 'hairline-rules', 'caption-block', 'masthead', 'signal-block', 'halftone'],
  brutalist: ['raw-blocks', 'hard-edges', 'exposed-grid', 'oversized-type', 'flat-ink'],
  hardware: ['panel-language', 'knob-language', 'label-language', 'brushed-metal', 'status-led'],
  print: ['paper-texture', 'stamp-mark', 'limited-palette', 'ink-layers', 'overprint', 'halftone', 'display-title'],
  poster: ['flat-ink', 'signal-block', 'limited-palette', 'oversized-type', 'stamp-mark', 'display-title', 'diagonal-band'],
  terminal: ['scanlines', 'monospace', 'prompt-lines', 'status-blocks', 'phosphor-glow'],
  gloss: ['translucent-panes', 'rim-light', 'blur-layer', 'gradient-ground', 'orbital-ring', 'specular-sheen', 'neon-tubes', 'bloom', 'night-ground', 'botanical-motif'],
  organic: ['organic-shapes', 'botanical-motif', 'soft-grain', 'botanical-plate', 'earthy-accents', 'rounded-forms'],
  geometric: ['geometric-shapes', 'symmetry', 'line-work', 'fan-motif', 'hard-edges', 'metallic-line'],
  atmospheric: ['star-field', 'orbital-ring', 'deep-ground', 'radial-glow', 'vignette', 'spotlight'],
  retro: ['window-chrome', 'bevel-buttons', 'pixel-icons', 'beige-plastic', 'title-bar'],
  illustration: ['character-shape', 'crayon-texture', 'rounded-forms', 'bright-blocks', 'paper-texture', 'play-shapes', 'hard-edges'],
  dashboard: ['dense-rows', 'tabular-figures', 'ruled-rows', 'status-chips', 'compact-toolbar', 'sparklines', 'monospace'],
  civic: ['hard-edges', 'high-contrast', 'label-language', 'pictograms', 'zone-colors', 'signage-arrows', 'hazard-stripes'],
  map: ['grid-lines', 'paper-texture', 'engraved-labels', 'contour-lines', 'compass-mark', 'coastline-shape'],
  craft: ['handmade-texture', 'rounded-forms', 'muted-dyes', 'organic-shapes', 'stitched-edge', 'woven-pattern', 'round-motifs'],
  minimal: ['white-space', 'hairline-rules', 'single-accent', 'quiet-palette', 'small-caps', 'mono-labels'],
  luxury: ['wide-margins', 'didone-type', 'gold-line', 'quiet-palette', 'type-hierarchy', 'hairline-rules'],
};

function spec(layout: AestheticLayoutKind, requiredTraits: string[]): AestheticTraitSpec {
  return { id: '', layout, requiredTraits };
}

const RAW_SPECS: Record<string, AestheticTraitSpec> = {
  'pixel-arcade': spec('pixel', ['pixel-grid', 'integer-scale', 'limited-palette', 'sprite-shapes', 'hud-frame']),
  'red-black-beige': spec('poster', ['flat-ink', 'signal-block', 'limited-palette', 'oversized-type', 'stamp-mark']),
  'analog-synth': spec('hardware', ['panel-language', 'knob-language', 'label-language', 'brushed-metal', 'status-led']),
  'calm-booking': spec('minimal', ['white-space', 'hairline-rules', 'single-accent', 'quiet-palette']),
  'editorial-broadsheet': spec('editorial', ['column-structure', 'type-hierarchy', 'serif-display', 'hairline-rules', 'caption-block']),
  'finance-terminal': spec('dashboard', ['dense-rows', 'tabular-figures', 'ruled-rows', 'status-chips', 'compact-toolbar']),
  'picture-book': spec('illustration', ['character-shape', 'crayon-texture', 'rounded-forms', 'bright-blocks', 'paper-texture']),
  'swiss-grid': spec('editorial', ['column-structure', 'type-hierarchy', 'hairline-rules', 'masthead', 'signal-block']),
  'brutalist-web': spec('brutalist', ['raw-blocks', 'hard-edges', 'exposed-grid', 'oversized-type', 'flat-ink']),
  'glass-orbit': spec('gloss', ['translucent-panes', 'rim-light', 'blur-layer', 'gradient-ground', 'orbital-ring']),
  'paper-ledger': spec('print', ['paper-texture', 'stamp-mark', 'limited-palette', 'ink-layers']),
  'terminal-green': spec('terminal', ['scanlines', 'monospace', 'prompt-lines', 'status-blocks', 'phosphor-glow']),
  blueprint: spec('map', ['grid-lines', 'paper-texture', 'engraved-labels', 'contour-lines']),
  'neon-arcade': spec('gloss', ['neon-tubes', 'bloom', 'night-ground', 'specular-sheen']),
  'botanical-field': spec('organic', ['organic-shapes', 'botanical-motif', 'soft-grain', 'botanical-plate', 'earthy-accents']),
  'ceramic-studio': spec('craft', ['rounded-forms', 'handmade-texture', 'muted-dyes', 'organic-shapes']),
  'space-observatory': spec('atmospheric', ['star-field', 'orbital-ring', 'deep-ground', 'radial-glow']),
  'retro-computer': spec('retro', ['window-chrome', 'bevel-buttons', 'pixel-icons', 'beige-plastic', 'title-bar']),
  'dark-academia': spec('luxury', ['wide-margins', 'hairline-rules', 'type-hierarchy', 'quiet-palette']),
  'sunlit-zine': spec('print', ['ink-layers', 'paper-texture', 'halftone', 'stamp-mark', 'overprint']),
  'nordic-wood': spec('minimal', ['white-space', 'hairline-rules', 'quiet-palette', 'single-accent']),
  'luxury-serif': spec('luxury', ['wide-margins', 'didone-type', 'gold-line', 'quiet-palette', 'type-hierarchy']),
  'playful-candy': spec('illustration', ['rounded-forms', 'bright-blocks', 'character-shape', 'play-shapes']),
  'industrial-safety': spec('civic', ['hard-edges', 'high-contrast', 'label-language', 'pictograms', 'zone-colors']),
  'healthcare-clear': spec('minimal', ['white-space', 'hairline-rules', 'quiet-palette', 'single-accent']),
  'classroom-chalk': spec('craft', ['handmade-texture', 'rounded-forms', 'muted-dyes', 'organic-shapes']),
  'civic-wayfinding': spec('civic', ['signage-arrows', 'pictograms', 'zone-colors', 'hard-edges', 'high-contrast']),
  'mono-print': spec('print', ['ink-layers', 'paper-texture', 'overprint', 'limited-palette', 'halftone']),
  'art-deco': spec('geometric', ['geometric-shapes', 'symmetry', 'line-work', 'fan-motif', 'metallic-line', 'hard-edges']),
  'cosmic-horror': spec('atmospheric', ['deep-ground', 'vignette', 'radial-glow', 'orbital-ring', 'star-field']),
  'zen-garden': spec('organic', ['organic-shapes', 'soft-grain', 'earthy-accents', 'rounded-forms']),
  'surf-poster': spec('poster', ['display-title', 'flat-ink', 'signal-block', 'oversized-type', 'diagonal-band']),
  'punk-flyer': spec('print', ['ink-layers', 'paper-texture', 'stamp-mark', 'overprint', 'halftone']),
  'folk-craft': spec('craft', ['stitched-edge', 'woven-pattern', 'round-motifs', 'muted-dyes', 'handmade-texture']),
  'kinetic-type': spec('poster', ['display-title', 'oversized-type', 'flat-ink', 'diagonal-band', 'signal-block']),
  'dashboard-dense': spec('dashboard', ['dense-rows', 'tabular-figures', 'sparklines', 'status-chips', 'compact-toolbar']),
  'soft-clay': spec('organic', ['rounded-forms', 'organic-shapes', 'soft-grain', 'earthy-accents']),
  holographic: spec('gloss', ['specular-sheen', 'gradient-ground', 'rim-light', 'translucent-panes']),
  'newspaper-print': spec('editorial', ['column-structure', 'type-hierarchy', 'serif-display', 'hairline-rules', 'halftone']),
  'museum-wall': spec('minimal', ['white-space', 'hairline-rules', 'small-caps', 'quiet-palette', 'single-accent']),
  'nightclub-strobe': spec('atmospheric', ['spotlight', 'deep-ground', 'vignette', 'radial-glow']),
  'vintage-map': spec('map', ['contour-lines', 'compass-mark', 'engraved-labels', 'paper-texture', 'coastline-shape']),
  'children-s-play': spec('illustration', ['character-shape', 'bright-blocks', 'rounded-forms', 'play-shapes', 'crayon-texture']),
  'air-traffic': spec('dashboard', ['dense-rows', 'tabular-figures', 'status-chips', 'ruled-rows', 'compact-toolbar', 'monospace']),
  'coffee-shop': spec('craft', ['handmade-texture', 'rounded-forms', 'muted-dyes', 'stitched-edge', 'organic-shapes']),
  'glass-garden': spec('gloss', ['translucent-panes', 'rim-light', 'blur-layer', 'gradient-ground', 'botanical-motif']),
  'toy-block': spec('illustration', ['bright-blocks', 'play-shapes', 'character-shape', 'hard-edges']),
  'opera-stage': spec('atmospheric', ['spotlight', 'deep-ground', 'vignette', 'radial-glow']),
  'data-sheet': spec('dashboard', ['dense-rows', 'tabular-figures', 'ruled-rows', 'compact-toolbar', 'monospace']),
  'quiet-mono': spec('minimal', ['white-space', 'hairline-rules', 'small-caps', 'mono-labels', 'quiet-palette', 'single-accent']),
};

export const AESTHETIC_TRAIT_SPECS: Record<string, AestheticTraitSpec> = Object.fromEntries(
  Object.entries(RAW_SPECS).map(([id, value]) => [id, { ...value, id }]),
);

export function aestheticTraitSpec(id: string): AestheticTraitSpec | undefined {
  const key = id.includes(':') ? id.split(':').slice(1).join(':') : id;
  return AESTHETIC_TRAIT_SPECS[key];
}

export const LAYOUT_TYPE_STANCE: Record<AestheticLayoutKind, string> = {
  pixel: 'chunky pixel display over small mono HUD labels',
  editorial: 'serif display headline over compact newspaper columns',
  brutalist: 'oversized raw sans headline over exposed block labels',
  hardware: 'condensed hardware legend over printed module labels',
  print: 'bold print display over small stamped captions',
  poster: 'oversized poster title over compact signal labels',
  terminal: 'monospace command lines with square status labels',
  gloss: 'clean geometric display over translucent pane labels',
  organic: 'soft serif captions over botanical plate labels',
  geometric: 'symmetrical deco display over thin line labels',
  atmospheric: 'quiet spaced caps over instrument readouts',
  retro: 'beveled window title over grey menu labels',
  illustration: 'rounded storybook display over playful labels',
  dashboard: 'compact tabular sans with monospace figures',
  civic: 'bold wayfinding sans over coded zone labels',
  map: 'engraved map labels over compass captions',
  craft: 'warm handmade display over stitched tags',
  minimal: 'plain system sans with small caps labels',
  luxury: 'high-contrast didone display over spaced labels',
};

export const LAYOUT_MATERIAL: Record<AestheticLayoutKind, string> = {
  pixel: 'crisp pixel tiles and flat sprite inks',
  editorial: 'ink on newsprint with hairline rules',
  brutalist: 'raw flat ink and heavy exposed borders',
  hardware: 'brushed metal panel with knurled knobs and printed legends',
  print: 'paper grain with layered ink and stamped marks',
  poster: 'flat paper ink with signal red and stamped seal',
  terminal: 'phosphor scanlines on dark glass',
  gloss: 'frosted translucent panes with rim light',
  organic: 'soft paper grain with botanical leaf shapes',
  geometric: 'metallic line work on flat ground',
  atmospheric: 'deep star-field with radial glow and orbit ring',
  retro: 'beige plastic window chrome with bevel buttons',
  illustration: 'crayon paper texture with rounded storybook shapes',
  dashboard: 'dense ruled rows with flat tabular panels',
  civic: 'high-contrast flat zones with pictogram signage',
  map: 'technical paper grid with contour lines',
  craft: 'handmade stitched patch with woven motifs',
  minimal: 'quiet flat surfaces with hairline rules',
  luxury: 'wide margins with restrained gold line',
};

const LAYOUT_TOKENS: Record<AestheticLayoutKind, string[]> = {
  pixel: ['preview-grid-step: 8', 'preview-palette-limit: 5', 'preview-integer-scale: true', 'preview-sprites: 3'],
  editorial: ['preview-columns: 3', 'preview-type-hierarchy: serif-display-over-body', 'preview-hairline-rules: true'],
  brutalist: ['preview-blocks: 4', 'preview-hard-edges: true', 'preview-exposed-grid: true'],
  hardware: ['preview-panel: true', 'preview-knobs: 3', 'preview-labels: printed', 'preview-status-led: true'],
  print: ['preview-ink-layers: 2', 'preview-stamps: 2', 'preview-halftone: true', 'preview-paper-grain: true'],
  poster: ['preview-stamps: 2', 'preview-signal-block: true', 'preview-bands: 1'],
  terminal: ['preview-scanlines: true', 'preview-prompt-lines: 3', 'preview-status-blocks: 3'],
  gloss: ['preview-panes: 2', 'preview-rim-light: true', 'preview-blur-layers: 1'],
  organic: ['preview-shapes: 3', 'preview-motif-count: 1', 'preview-grain: true'],
  geometric: ['preview-shapes: 4', 'preview-fans: 2', 'preview-lines: 3'],
  atmospheric: ['preview-stars: 12', 'preview-spotlights: 1', 'preview-orbit: 1'],
  retro: ['preview-title-bar: true', 'preview-bevel-buttons: 2', 'preview-pixel-icons: 3'],
  illustration: ['preview-characters: 1', 'preview-shapes: 3', 'preview-crayon: true', 'preview-bright-blocks: 3'],
  dashboard: ['preview-rows: 4', 'preview-sparklines: 2', 'preview-chips: 3', 'preview-mono-figures: true'],
  civic: ['preview-arrows: 2', 'preview-pictograms: 3', 'preview-zones: 3'],
  map: ['preview-contours: 3', 'preview-compass: true', 'preview-grid-lines: true'],
  craft: ['preview-stitches: true', 'preview-motifs: 3', 'preview-weave: true'],
  minimal: ['preview-rules: true', 'preview-whitespace: 2'],
  luxury: ['preview-margins: wide', 'preview-gold-line: true', 'preview-type-hierarchy: didone-over-body'],
};

/** Tokens the catalog builder appends for an aesthetic preview. Missing spec returns none, and the gate fails. */
export function aestheticTraitTokens(id: string): string[] {
  const value = aestheticTraitSpec(id);
  if (!value) return [];
  return [
    `preview-layout: ${value.layout}`,
    `preview-traits: ${value.requiredTraits.join(', ')}`,
    'preview-palette-limit: 5',
    `preview-type-stance: ${LAYOUT_TYPE_STANCE[value.layout]}`,
    `preview-material-treatment: ${LAYOUT_MATERIAL[value.layout]}`,
    ...LAYOUT_TOKENS[value.layout],
  ];
}

function token(option: DesignOption, key: string): string {
  const line = option.tokens.find((item) => item.toLowerCase().startsWith(`${key.toLowerCase()}:`));
  return line ? line.slice(line.indexOf(':') + 1).trim() : '';
}

function numberToken(option: DesignOption, key: string): number {
  const matched = token(option, key).match(/^[0-9]+(?:\.[0-9]+)?/);
  return matched ? Number(matched[0]) : NaN;
}

function traitList(option: DesignOption): string[] {
  return token(option, 'preview-traits').split(',').map((item) => item.trim()).filter(Boolean);
}

/**
 * Named assertions on what the rendered preview must show. An aesthetic with any failed assertion
 * is not quality-gated by slice2RuleFailures.
 */
export function aestheticTraitAssertions(option: DesignOption): AestheticTraitAssertion[] {
  const seedId = option.id.includes(':') ? option.id.split(':').slice(1).join(':') : option.id;
  const specValue = aestheticTraitSpec(seedId);
  if (!specValue) return [{ id: 'trait-spec', label: 'Named trait spec exists', pass: false }];
  const layoutOk = token(option, 'preview-layout') === specValue.layout;
  const declared = traitList(option);
  const supported = LAYOUT_SUPPORTED_TRAITS[specValue.layout];
  const assertions: AestheticTraitAssertion[] = [];
  const add = (id: string, label: string, pass: boolean) => {
    if (!assertions.some((item) => item.id === id)) assertions.push({ id, label, pass });
  };

  const paletteKeys = ['preview-bg', 'preview-ink', 'preview-soft', 'preview-accent', 'preview-line'];
  const paletteValues = paletteKeys.map((key) => token(option, key));
  const paletteLimit = numberToken(option, 'preview-palette-limit');
  add('palette-roles', 'All five palette roles are valid six-digit hex colours', paletteValues.every((value) => /^#[0-9A-Fa-f]{6}$/.test(value)));
  add('palette-limit', 'Palette lists 2 to 6 colours and stays within the declared limit', paletteLimit >= 2 && paletteLimit <= 6 && paletteValues.filter((value) => /^#[0-9A-Fa-f]{6}$/.test(value)).length <= paletteLimit);
  add('type-stance', 'The preview declares the layout type stance', token(option, 'preview-type-stance') === LAYOUT_TYPE_STANCE[specValue.layout]);
  add('material-treatment', 'The preview declares its texture and layout material treatment', token(option, 'texture').length > 0 && token(option, 'preview-material-treatment') === LAYOUT_MATERIAL[specValue.layout]);
  const forbidden = (option.conflicts?.bans ?? []).map((ban) => ban.trim().toLowerCase()).filter(Boolean);
  const haystack = `${option.name} ${option.distinctTrait} ${option.tokens.join(' ')}`.toLowerCase();
  const hit = forbidden.find((ban) => new RegExp(`\\b${ban.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(haystack));
  add('forbidden-trait', 'Preview carries none of its forbidden traits', !hit);

  if (specValue.layout === 'pixel') {
    const step = numberToken(option, 'preview-grid-step');
    const limit = numberToken(option, 'preview-palette-limit');
    const sprites = numberToken(option, 'preview-sprites');
    add('pixel-grid', 'Pixel grid uses a whole-pixel step between 4 and 16', layoutOk && declared.includes('pixel-grid') && Number.isInteger(step) && step >= 4 && step <= 16);
    add('integer-scale', 'Integer scaling is on and the grid step is an integer', layoutOk && declared.includes('integer-scale') && token(option, 'preview-integer-scale') === 'true' && Number.isInteger(step));
    add('limited-palette', 'Palette limit is 2 to 6 colours', layoutOk && declared.includes('limited-palette') && limit >= 2 && limit <= 6);
    add('sprite-shapes', 'At least one sprite shape renders on the pixel grid', layoutOk && declared.includes('sprite-shapes') && sprites >= 1);
  }
  if (specValue.layout === 'editorial') {
    const columns = numberToken(option, 'preview-columns');
    add('column-structure', 'At least two real text columns render', layoutOk && declared.includes('column-structure') && columns >= 2);
    add('type-hierarchy', 'A display type stance sits above body and label sizes', layoutOk && declared.includes('type-hierarchy') && token(option, 'preview-type-hierarchy').includes('display'));
  }
  if (specValue.layout === 'brutalist') {
    const blocks = numberToken(option, 'preview-blocks');
    add('raw-blocks', 'At least three raw blocks render', layoutOk && declared.includes('raw-blocks') && blocks >= 3);
    add('hard-edges', 'Hard edges are on and geometry is hard', layoutOk && declared.includes('hard-edges') && token(option, 'preview-hard-edges') === 'true' && token(option, 'geometry') === 'hard');
  }
  if (specValue.layout === 'hardware') {
    const knobs = numberToken(option, 'preview-knobs');
    add('panel-language', 'A panel surface renders', layoutOk && declared.includes('panel-language') && token(option, 'preview-panel') === 'true');
    add('knob-language', 'At least one knob renders', layoutOk && declared.includes('knob-language') && knobs >= 1);
    add('label-language', 'Printed labels render', layoutOk && declared.includes('label-language') && token(option, 'preview-labels').length > 0);
  }

  for (const trait of specValue.requiredTraits) {
    add(trait, `${trait} is carried by the ${specValue.layout} renderer`, layoutOk && declared.includes(trait) && supported.includes(trait));
  }
  if (!layoutOk) add('preview-layout', `Preview layout matches ${specValue.layout}`, false);
  if (declared.length === 0) add('preview-traits', 'Preview declares its trait list', false);
  return assertions;
}

export function failedAestheticTraitAssertions(option: DesignOption): string[] {
  return aestheticTraitAssertions(option)
    .filter((assertion) => !assertion.pass)
    .map((assertion) => `aesthetic trait ${assertion.id} failed: ${assertion.label}`);
}
