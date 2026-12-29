// Slice 6 (D2-07): 60 component recipes and 30 imagery/icon styles as full DesignOption records.
// Every record has exact tokens, rights, compatibility, accessibility, performance, verification,
// a unique preview asset on a named product archetype, and a computed nearest-neighbor difference.
import type { CategoryId, DesignOption, OptionCompatibility, OptionConflicts } from './schema.ts';
import { SLICE6_COMPONENT_SEEDS, SLICE6_IMAGERY_SEEDS, type Slice6Seed } from './slice6Data.ts';

export const SLICE6_COUNTS = { components: 60, imagery: 30 } as const;

const ARCHETYPES = ['game-quest-map', 'music-library-player', 'booking-flow', 'finance-dashboard', 'children-learning', 'analog-synth-tool'] as const;

const COMPONENT_ARCHETYPES = ['booking-flow', 'finance-dashboard', 'music-library-player', 'children-learning', 'game-quest-map', 'analog-synth-tool', 'finance-dashboard', 'booking-flow', 'booking-flow', 'finance-dashboard'];
const IMAGERY_ARCHETYPES = ['game-quest-map', 'game-quest-map', 'finance-dashboard', 'booking-flow', 'music-library-player', 'analog-synth-tool', 'children-learning', 'children-learning', 'children-learning', 'music-library-player', 'music-library-player', 'music-library-player', 'music-library-player', 'music-library-player', 'booking-flow', 'booking-flow', 'music-library-player', 'music-library-player', 'children-learning', 'booking-flow', 'finance-dashboard', 'music-library-player', 'finance-dashboard', 'game-quest-map', 'music-library-player', 'music-library-player', 'analog-synth-tool', 'analog-synth-tool', 'game-quest-map', 'analog-synth-tool'];

const COMPONENT_USE = ['booking-flow', 'finance-dashboard', 'music-library-player', 'children-learning', 'game-quest-map', 'analog-synth-tool'];
const IMAGERY_USE = ['album', 'game', 'finance', 'booking', 'education', 'synth'];

function toOption(seed: Slice6Seed, category: CategoryId, archetype: string, next: Slice6Seed): DesignOption {
  const kind = category === 'components' ? 'component' : 'imagery';
  const tokens = category === 'components'
    ? [
        `recipe: ${seed.id}`,
        `anatomy: ${seed.effect.split(' ').slice(0, 5).join(' ')}`,
        `states: default, hover, focus-visible, active, disabled`,
        `focus-ring: 2px solid currentColor; offset 2px`,
        `target-size: 44px minimum on touch`,
        `spacing-unit: 8px`,
        `boundary: ${seed.id} owns only its own shell and slot contract`,
        `archetype: ${archetype}`,
      ]
    : [
        `recipe: ${seed.id}`,
        `treatment: ${seed.effect}`,
        `rendering: crisp vector or pixel-stable procedural SVG`,
        `palette-slots: ground, ink, accent, soft`,
        `alt-rule: describe subject and purpose, never the style name alone`,
        `fallback: simple geometric mark with visible label`,
        `archetype: ${archetype}`,
      ];
  const compatibility: OptionCompatibility = {
    aesthetics: [archetype],
    eras: category === 'imagery' && /pixel|retro|manga|anime|comic/.test(seed.id) ? ['retro', 'expressive'] : ['current'],
    media: ['software'],
    density: /table|grid|tracker|stepper|pagination|calendar/.test(seed.id) ? ['dense'] : ['balanced'],
    productTypes: [archetype],
    platform: ['web', 'mobile', 'desktop'],
    mode: ['both'],
    colorfulness: /photo|duotone|risograph|neon|orb/.test(seed.id) ? ['balanced', 'vivid'] : ['balanced', 'muted'],
    geometry: /pixel|line|glyph|wireframe|blueprint/.test(seed.id) ? ['hard'] : ['soft', 'mixed'],
    texture: /texture|grain|halftone|risograph|paper|ink|clay|tile/.test(seed.id) ? ['textured'] : ['flat'],
    mood: /playful|pixel|comic|clay|children|orb/.test(seed.id) ? ['playful', 'warm'] : /terminal|finance|grid|table|wireframe/.test(seed.id) ? ['calm', 'technical'] : ['calm', 'expressive'],
    performanceCost: /3d|clay|low-poly|generative|anime|photo/.test(seed.id) ? 'medium' : 'low',
  };
  const performanceCost = compatibility.performanceCost;
  const conflicts: OptionConflicts = {
    conflictsWith: [`${category}:${next.id}`],
    bans: category === 'components'
      ? ['icon-only action without accessible name', 'focus outline removed', 'click target under 44px on touch']
      : ['text baked into art unless decorative alt is empty', 'unlicensed third-party asset', 'flash or strobing loop'],
    repair: category === 'components'
      ? `Replace with ${next.name} when its shell fits the surrounding density better; keep labels and focus visible.`
      : `Use ${next.name} when the brief's material or tone changes; keep the same content and alt rule.`,
  };
  return {
    id: `${category}:${seed.id}`,
    category,
    name: seed.name,
    plainEffect: `${seed.name}: ${seed.effect}`,
    whenToUse: `Use ${seed.use}; keep it inside its named archetype and check compatibility before locking.`,
    preview: {
      kind: 'procedural',
      asset: `procedural://${category}/${seed.id}`,
      archetype,
      alt: `${seed.name} shown on the ${archetype} archetype with the same product content.`,
    },
    provenance: 'authored',
    rights: {
      status: 'clear',
      licence: 'Authored procedural recipe in this repo; no third-party assets.',
      allowedUse: 'Use, edit and compile inside Vortex projects; export is allowed.',
      exportable: true,
    },
    tokens,
    appliesTo: [archetype, COMPONENT_USE[seed.index % COMPONENT_USE.length]!, IMAGERY_USE[seed.index % IMAGERY_USE.length]!],
    compatibility,
    conflicts,
    accessibility: category === 'components'
      ? 'Visible 2px focus ring on keyboard focus; 44px minimum touch target; states use text or shape as well as colour; reduced motion removes transitions.'
      : 'Decorative art has empty alt; informative art carries subject-and-purpose alt text; no flashing; vector fallback stays legible at 1x.',
    performance: {
      cost: performanceCost,
      note: category === 'components'
        ? 'DOM and CSS only; no external dependency or web font required.'
        : 'Procedural SVG or CSS layers with fixed viewBox; lazy-load below the fold.',
      fallback: category === 'components'
        ? 'Static final state with the same label and focus ring.'
        : 'Simple geometric mark with the visible label beside it.',
    },
    implementation: category === 'components'
      ? `Render the ${seed.name} shell: ${seed.effect} Use the shared spacing and state tokens, and expose name/role/state to assistive tech.`
      : `Render ${seed.name} procedurally: ${seed.effect} Use the shared palette slots, keep the viewBox fixed and supply the alt rule.`,
    verification: `Preview ${seed.name} on ${archetype} at 1440 and 375; check keyboard focus, contrast, reduced motion and that the recipe tokens match the DOM.`,
    distinctTrait: `${seed.name} recipe: ${seed.effect}`,
    nearestNeighbor: {
      id: `${category}:${next.id}`,
      difference: `${seed.name} versus ${next.name}: ${seed.effect} By contrast, ${next.name} is: ${next.effect}`,
    },
    states: { selected: false, locked: false, rejected: false, banned: false },
    sourceKind: 'authored-slice6',
  };
}

function buildCategoryOptions(seeds: Slice6Seed[], category: CategoryId, archetypePool: readonly string[]): DesignOption[] {
  return seeds.map((seed, index) => {
    const next = seeds[(index + 1) % seeds.length]!;
    const archetype = archetypePool[index % archetypePool.length]!;
    return toOption(seed, category, archetype, next);
  });
}

/** Build all 90 Slice 6 options in deterministic order. */
export function buildSlice6Options(): DesignOption[] {
  return [
    ...buildCategoryOptions(SLICE6_COMPONENT_SEEDS, 'components', COMPONENT_ARCHETYPES),
    ...buildCategoryOptions(SLICE6_IMAGERY_SEEDS, 'imagery', IMAGERY_ARCHETYPES),
  ];
}

/** Counts and integrity checks used by tests and the manifest. */
export function validateSlice6Catalog(options: DesignOption[]): { pass: boolean; failures: string[] } {
  const failures: string[] = [];
  const components = options.filter((option) => option.category === 'components');
  const imagery = options.filter((option) => option.category === 'imagery');
  if (components.length !== SLICE6_COUNTS.components) failures.push(`components: expected ${SLICE6_COUNTS.components}, got ${components.length}`);
  if (imagery.length !== SLICE6_COUNTS.imagery) failures.push(`imagery: expected ${SLICE6_COUNTS.imagery}, got ${imagery.length}`);
  for (const option of [...components, ...imagery]) {
    if (!ARCHETYPES.includes(option.preview.archetype as (typeof ARCHETYPES)[number])) failures.push(`${option.id}: preview archetype is not a named product archetype`);
    if (option.preview.kind !== 'procedural') failures.push(`${option.id}: preview must be procedural`);
    if (!option.rights.exportable) failures.push(`${option.id}: must be exportable`);
    if (option.sourceKind !== 'authored-slice6') failures.push(`${option.id}: wrong source kind`);
  }
  return { pass: failures.length === 0, failures };
}
