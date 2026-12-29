// Slice 2 canonical catalog builder, search/filter and brief ranking.
// Built from Vortex rules. No model lane ran.
import type { CategoryId, DesignOption, OptionCompatibility } from './schema.ts';
import {
  AESTHETIC_SEEDS,
  TYPOGRAPHY_SEEDS,
  LAYOUT_SEEDS,
  MATERIAL_SEEDS,
  EFFECT_SEEDS,
  MOTION_SEEDS,
  SOUND_SEEDS,
  COPY_SEEDS,
  ACCESSIBILITY_SEEDS,
  LIBRARY_SEEDS,
  SEED_COUNTS,
  type MotionSeed,
} from './slice2Data.ts';
import {
  SLICE2_ARCHETYPE,
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  type Slice2Category,
} from './slice2Constants.ts';
import { validateOptionCatalog, type CatalogValidation } from './schema.ts';
import { aestheticPaletteTokens } from './aestheticPalettes.ts';
import { aestheticTraitSpec, aestheticTraitTokens, failedAestheticTraitAssertions } from './aestheticTraits.ts';
import { failedRenderedAestheticTraitAssertions } from './aestheticPreviewGate.ts';

export {
  SLICE2_ARCHETYPE,
  SLICE2_ARCHETYPE_CONTENT,
  SLICE2_CATEGORIES,
  SLICE2_COUNTS,
  type Slice2Category,
} from './slice2Constants.ts';

export interface Slice2Brief {
  id: string;
  label: string;
  brief: string;
  bans: string[];
  expectedTop?: string;
  group?: 'named' | 'held-out' | 'adversarial';
}

export const SLICE2_BRIEFS: Slice2Brief[] = [
  { id: 'pixel', label: 'Pixel', brief: 'a pixel art retro arcade game dashboard', bans: ['photoreal', 'glass blur'], expectedTop: 'aesthetics:pixel-arcade' },
  { id: 'red-black-beige', label: 'Red black beige', brief: 'a bold red black and beige poster site', bans: ['purple', 'pastel'], expectedTop: 'aesthetics:red-black-beige' },
  { id: 'analog-synth', label: 'Analog synth', brief: 'an analog synth control panel with knobs and patch cables', bans: ['flat white', 'pastel'], expectedTop: 'aesthetics:analog-synth' },
  { id: 'calm-booking', label: 'Calm booking', brief: 'a calm booking app for a barber shop with open times', bans: ['neon', 'clutter'], expectedTop: 'aesthetics:calm-booking' },
  { id: 'editorial', label: 'Editorial', brief: 'an editorial magazine layout with serif headlines and strong grid', bans: ['neon', 'glassmorphism'], expectedTop: 'aesthetics:editorial-broadsheet' },
  { id: 'finance', label: 'Finance', brief: 'a finance dashboard with dense tables and clear numbers', bans: ['cartoon', 'playful'], expectedTop: 'aesthetics:finance-terminal' },
  { id: 'children-picture-book', label: "Children's picture book", brief: "a children's picture book story app with soft crayon drawings", bans: ['photoreal', 'corporate'], expectedTop: 'aesthetics:picture-book' },
];

// Held-out paraphrases written before implementation; cue lists were not edited to fit them.
export const SLICE2_HELD_OUT_BRIEFS: Slice2Brief[] = [
  { id: 'heldout-pixel-console', label: 'Held-out: pixel console', group: 'held-out', brief: 'a chunky low-resolution console with blocky characters and tile-based scenery on a fixed eight-step lattice', bans: ['photoreal', 'glass blur'], expectedTop: 'aesthetics:pixel-arcade' },
  { id: 'heldout-sand-paper-crimson', label: 'Held-out: sand paper crimson', group: 'held-out', brief: 'a campaign in three flat inks on cream stock with a crimson seal', bans: ['purple', 'pastel'], expectedTop: 'aesthetics:red-black-beige' },
  { id: 'heldout-brushed-console', label: 'Held-out: brushed console', group: 'held-out', brief: 'a brushed metal console with knurled rotary dials and printed legends', bans: ['flat white', 'pastel'], expectedTop: 'aesthetics:analog-synth' },
  { id: 'heldout-hair-salon', label: 'Held-out: hair salon calendar', group: 'held-out', brief: 'a gentle calendar for a hair salon with open times and tidy cream cards', bans: ['neon', 'clutter'], expectedTop: 'aesthetics:calm-booking' },
  { id: 'heldout-longform-journal', label: 'Held-out: long-form journal', group: 'held-out', brief: 'an editorial long-form journal in three narrow vertical text bands with a large serif masthead and a short standfirst', bans: ['neon', 'glassmorphism'], expectedTop: 'aesthetics:editorial-broadsheet' },
  { id: 'heldout-broker-screen', label: 'Held-out: broker screen', group: 'held-out', brief: 'a broker screen packed with ruled rows, small status marks and clear figures', bans: ['cartoon', 'playful'], expectedTop: 'aesthetics:finance-terminal' },
  { id: 'heldout-bedtime-tale', label: 'Held-out: bedtime tale', group: 'held-out', brief: 'a bedtime tale for little ones with wax sketches and generous open pages', bans: ['photoreal', 'corporate'], expectedTop: 'aesthetics:picture-book' },
  { id: 'heldout-drafting-sheet', label: 'Held-out: drafting sheet', group: 'held-out', brief: 'an engineering drawing sheet with pale blue drafting lines, tick marks and a visible graph-paper grid', bans: ['neon', 'playful'], expectedTop: 'aesthetics:blueprint' },
  { id: 'heldout-transit-directory', label: 'Held-out: transit directory', group: 'held-out', brief: 'an airport transit directory with bold signage arrows, pictograms and colour-coded zones', bans: ['pastel', 'glass'], expectedTop: 'aesthetics:civic-wayfinding' },
  { id: 'heldout-strobe-listing', label: 'Held-out: strobe listing', group: 'held-out', brief: 'a nightclub event listing with strobe cuts and hot spotlights in dark rooms', bans: ['calm', 'pastel'], expectedTop: 'aesthetics:nightclub-strobe' },
  { id: 'heldout-riso-poster', label: 'Held-out: riso poster', group: 'held-out', brief: 'a small-batch risograph print poster with one ink and slight overprint offsets', bans: ['glossy', 'neon'], expectedTop: 'aesthetics:mono-print' },
];

// Adversarial briefs: contradiction, ban-heavy, reference-led without an aesthetic name, and a novel hybrid.
export const SLICE2_ADVERSARIAL_BRIEFS: Slice2Brief[] = [
  { id: 'adversarial-contradictory', label: 'Adversarial: contradictory signals', group: 'adversarial', brief: 'a pixel arcade game with glass blur dashboard and finance tables', bans: ['pixel', 'glass', 'photoreal'], expectedTop: 'aesthetics:finance-terminal' },
  { id: 'adversarial-ban-heavy', label: 'Adversarial: ban-heavy', group: 'adversarial', brief: 'a photoreal glass neon purple pastel playful finance dashboard', bans: ['photoreal', 'glass', 'neon', 'purple', 'pastel', 'playful'], expectedTop: 'aesthetics:finance-terminal' },
  { id: 'adversarial-reference-led', label: 'Adversarial: reference-led', group: 'adversarial', brief: 'like my favourite old train timetable and a vintage atlas, for a calm barber booking app', bans: ['neon', 'clutter'], expectedTop: 'aesthetics:calm-booking' },
  { id: 'adversarial-novel-composition', label: 'Adversarial: novel hybrid', group: 'adversarial', brief: 'a custom hybrid of botanical apothecary, Swiss editorial grid and analog synth panel: 60 percent botanical, 25 percent Swiss, 15 percent analog; glass garden for color only', bans: ['neon', 'pastel'] },
  { id: 'adversarial-reference-led-signs', label: 'Adversarial: reference-led signs', group: 'adversarial', brief: 'like the airport transit signs I saw last week, for a small workshop tool, no style name', bans: ['pastel', 'glass'] },
  { id: 'adversarial-ban-heavy-finance', label: 'Adversarial: ban-heavy finance', group: 'adversarial', brief: 'a playful cartoon candy neon finance dashboard with clear tables', bans: ['playful', 'cartoon', 'candy', 'neon'], expectedTop: 'aesthetics:finance-terminal' },
  { id: 'adversarial-contradictory-2', label: 'Adversarial: contradictory botanical raw terminal', group: 'adversarial', brief: 'a soft botanical garden plate with brutalist raw thick borders and dark terminal data', bans: ['photoreal', 'gloss'] },
];

export const SLICE2_EVAL_BRIEFS: Slice2Brief[] = [
  ...SLICE2_BRIEFS.map((brief) => ({ ...brief, group: 'named' as const })),
  ...SLICE2_HELD_OUT_BRIEFS,
  ...SLICE2_ADVERSARIAL_BRIEFS,
];

const NO_STATE = { selected: false, locked: false, rejected: false, banned: false };
const BASE_APPLIES = ['calm-booking', 'booking-confirmation', 'shop-admin'];
const BASE_PRODUCTS = ['booking-service', 'small-business', 'local-service'];
const BASE_PLATFORMS = ['web', 'mobile', 'desktop'];

function fullId(category: Slice2Category, seedId: string): string {
  return `${category}:${seedId}`;
}

type CompatibilityOverride = Partial<Omit<OptionCompatibility, 'mood' | 'performanceCost'>> & {
  mood: string;
  performanceCost: OptionCompatibility['performanceCost'];
};

function baseCompatibility(overrides: CompatibilityOverride): OptionCompatibility {
  const { mood, performanceCost, ...rest } = overrides;
  return {
    aesthetics: ['calm-booking'],
    eras: ['current'],
    media: ['software'],
    density: ['balanced'],
    productTypes: [...BASE_PRODUCTS],
    platform: [...BASE_PLATFORMS],
    mode: ['both'],
    colorfulness: ['balanced'],
    geometry: ['mixed'],
    texture: ['flat'],
    ...rest,
    mood: [mood],
    performanceCost,
  };
}

function makeOption(
  category: Slice2Category,
  seed: { id: string; name: string; trait: string },
  neighbor: { id: string; name: string; trait: string },
  data: {
    plainEffect: string;
    whenToUse: string;
    tokens: string[];
    rightsLicence: string;
    rightsAllowedUse?: string;
    compatibility: OptionCompatibility;
    conflictsWith: string[];
    bans: string[];
    repair: string;
    accessibility: string;
    performance: DesignOption['performance'];
    implementation: string;
    verification: string;
    sourceKind: NonNullable<DesignOption['sourceKind']>;
    appliesTo?: string[];
  },
): DesignOption {
  const id = fullId(category, seed.id);
  return {
    id,
    category: category as CategoryId,
    name: seed.name,
    plainEffect: data.plainEffect,
    whenToUse: data.whenToUse,
    preview: {
      kind: 'procedural',
      asset: `procedural://${category}/${seed.id}`,
      archetype: SLICE2_ARCHETYPE,
      alt: `${seed.name} shown on the calm-booking archetype with the same Chair & Comb booking content.`,
    },
    provenance: 'authored',
    rights: {
      status: 'clear',
      licence: data.rightsLicence,
      allowedUse: data.rightsAllowedUse ?? 'Use, edit and compile inside Vortex projects.',
      exportable: true,
    },
    tokens: data.tokens,
    appliesTo: data.appliesTo ?? [...BASE_APPLIES],
    compatibility: data.compatibility,
    conflicts: { conflictsWith: data.conflictsWith, bans: data.bans, repair: data.repair },
    accessibility: data.accessibility,
    performance: data.performance,
    implementation: data.implementation,
    verification: data.verification,
    distinctTrait: seed.trait,
    nearestNeighbor: {
      id: fullId(category, neighbor.id),
      difference: `${seed.name} versus ${neighbor.name}: ${seed.trait} By contrast, ${neighbor.name} uses: ${neighbor.trait}`,
    },
    states: { ...NO_STATE },
    sourceKind: data.sourceKind,
  };
}

function neighborFor<T extends { id: string; name: string; trait: string }>(seeds: T[], index: number): T {
  return index === 0 ? seeds[1] : seeds[index - 1];
}

function buildAesthetics(): DesignOption[] {
  return AESTHETIC_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(AESTHETIC_SEEDS, index);
    const option = makeOption('aesthetics', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: seed.useWhen,
      tokens: [
        `geometry: ${seed.geometry}`,
        `texture: ${seed.texture}`,
        `density: ${seed.density}`,
        `color: ${seed.colorfulness}`,
        `mode: ${seed.mode}`,
        ...aestheticPaletteTokens(seed.id),
        ...aestheticTraitTokens(seed.id),
        `cues: ${seed.cues.join(', ')}`,
      ],
      rightsLicence: 'Authored aesthetic rules in this repo; no third-party assets.',
      compatibility: baseCompatibility({
        mood: seed.mood,
        performanceCost: seed.texture === 'glossy' ? 'medium' : 'low',
      }),
      conflictsWith: [fullId('aesthetics', neighbor.id)],
      bans: seed.avoid,
      repair: `Switch to ${neighbor.name} or remove the ${seed.name} traits that clash with the locked brief.`,
      accessibility: `Keep body text at 4.5:1 contrast and a 3px focus ring. With ${seed.texture} texture, never place body copy over a busy pattern.`,
      performance: {
        cost: seed.texture === 'glossy' ? 'medium' : 'low',
        note: `CSS-only surfaces and geometry; ${seed.texture} texture is procedural with no image download.`,
        fallback: 'Flat fill with 1px border and the same spacing.',
      },
      implementation: `Apply ${seed.name}: ${seed.trait} Use ${seed.geometry} edges, ${seed.texture} surfaces and ${seed.density} spacing.`,
      verification: `Render the calm-booking archetype; confirm ${seed.name} is visible, text stays legible and focus shows at 1440 and 375.`,
      sourceKind: 'authored-slice2',
    });
    option.compatibility.aesthetics = [option.id];
    option.compatibility.eras = [`${seed.mood}-era`];
    option.compatibility.density = [seed.density];
    option.compatibility.mode = seed.mode === 'both' ? ['dark', 'light'] : [seed.mode as 'dark' | 'light'];
    option.compatibility.colorfulness = [seed.colorfulness];
    option.compatibility.geometry = [seed.geometry];
    option.compatibility.texture = [seed.texture];
    return option;
  });
}

function buildTypography(): DesignOption[] {
  return TYPOGRAPHY_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(TYPOGRAPHY_SEEDS, index);
    return makeOption('typography', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the brief needs a ${seed.personality} tone with curated OFL web fonts and declared fallback stacks.`,
      tokens: [
        `display: ${seed.display} @ ${seed.displaySize}px/1.08`,
        `body: ${seed.body} @ ${seed.bodySize}px/${seed.lineHeight}`,
        `label: ${seed.label} @ ${seed.labelSize}px/1.2`,
        `line-height: ${seed.lineHeight} body, 1.08 display, 1.2 label`,
        `letter-spacing: ${seed.letterSpacing}`,
        `numeric: ${seed.numeric}`,
        `weights: ${seed.weights}`,
        `loading: ${seed.loadingCost}`,
        `licence: ${seed.fontLicence}; curated OFL web fonts; fallback stacks declared`,
        `fallback: ${seed.display}; ${seed.body}; ${seed.label}`,
        `fallback: ${seed.display}; ${seed.body}; ${seed.label}`,
      ],
      rightsLicence: 'Curated OFL web fonts under SIL Open Font License 1.1, self-hosted WOFF2.',
      compatibility: baseCompatibility({
        mood: seed.personality,
        performanceCost: 'low',
        geometry: ['mixed'],
        texture: ['flat'],
        density: seed.bodySize >= 18 ? ['airy'] : ['balanced'],
      }),
      conflictsWith: [fullId('typography', neighbor.id)],
      bans: ['unlicensed web font', 'image-only text'],
      repair: `Use ${neighbor.name} or remove the unlicensed font and keep the declared OFL stacks.`,
      accessibility: `Body at ${seed.bodySize}px with line-height ${seed.lineHeight}; labels at ${seed.labelSize}px; never disable zoom or text scaling.`,
      performance: {
        cost: 'low',
        note: seed.loadingCost,
        fallback: 'Each stack ends in serif, sans-serif or monospace so unsupported families fall back cleanly.',
      },
      implementation: `Set --font-display: ${seed.display}; --font-body: ${seed.body}; --font-label: ${seed.label}; display ${seed.displaySize}px/1.08, body ${seed.bodySize}px/${seed.lineHeight}, labels ${seed.labelSize}px/1.2 with letter-spacing ${seed.letterSpacing}.`,
      verification: `Render the specimen at display, body and label sizes; verify line-height ${seed.lineHeight}, tracking ${seed.letterSpacing}, numeric sample (${seed.numeric}), weights ${seed.weights} and loading cost ${seed.loadingCost}.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildLayouts(): DesignOption[] {
  return LAYOUT_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(LAYOUT_SEEDS, index);
    const tokenLines = seed.tokens.split(';').map((line) => line.trim()).filter(Boolean);
    return makeOption('layouts', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use on the calm-booking archetype when the screen needs the ${seed.name} reading rhythm.`,
      tokens: [`structure: ${seed.structure}`, ...tokenLines, `cost: ${seed.cost}`],
      rightsLicence: 'Authored layout rules in this repo; no third-party assets.',
      compatibility: baseCompatibility({
        mood: seed.mood,
        performanceCost: seed.cost,
        density: ['three-pane', 'kanban-board', 'dashboard-grid', 'sticky-table', 'data-sheet'].includes(seed.id) ? ['dense'] : ['balanced'],
        geometry: ['hard'],
      }),
      conflictsWith: [fullId('layouts', neighbor.id)],
      bans: ['horizontal scroll at 375', 'hidden primary action'],
      repair: `Use ${neighbor.name} or collapse the grid to one column at 375 before shipping.`,
      accessibility: 'At 375px collapse to one column; DOM order must match reading order; keep 44px targets and never hide the primary action.',
      performance: {
        cost: seed.cost,
        note: seed.cost === 'high' ? 'Canvas or many moving DOM nodes can drop frames on low-end phones.' : 'CSS grid/flex only; no layout library payload.',
        fallback: 'Single-column stacked flow with the same content order.',
      },
      implementation: `Build ${seed.name}: ${seed.trait} CSS: ${seed.tokens}. Keep DOM order as the reading order.`,
      verification: `Render the calm-booking archetype at 1440 and 375; check no horizontal scroll, the primary action stays visible and all content remains in reading order.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildMaterials(): DesignOption[] {
  return MATERIAL_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(MATERIAL_SEEDS, index);
    const recipeTokens = seed.recipe.split(';').map((line) => line.trim()).filter(Boolean);
    return makeOption('materials', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the calm-booking card surface should feel ${seed.mood} through ${seed.name.toLowerCase()}.`,
      tokens: [...recipeTokens, `texture: ${seed.trait}`, `cost: ${seed.cost}`],
      rightsLicence: 'Authored CSS material recipe in this repo; no texture image files or third-party assets.',
      compatibility: baseCompatibility({
        mood: seed.mood,
        performanceCost: seed.cost,
        texture: seed.id.includes('glass') || seed.id.includes('glaze') || seed.id.includes('foil') || seed.id.includes('chrome') || seed.id.includes('enamel') ? ['glossy'] : ['textured'],
        geometry: ['soft'],
      }),
      conflictsWith: [fullId('materials', neighbor.id)],
      bans: ['unlicensed texture asset', 'texture over body copy'],
      repair: `Use ${neighbor.name} or apply the plain fallback surface where the texture hurts text contrast.`,
      accessibility: 'Text on this surface stays at 4.5:1 contrast; keep texture off body copy and provide the plain fallback surface for low-power devices.',
      performance: {
        cost: seed.cost,
        note: 'Procedural CSS gradients only; no texture image request and no canvas layer.',
        fallback: 'Plain solid surface with a 1px border and the same radius.',
      },
      implementation: `Apply CSS material: ${seed.recipe}. Keep body copy on a calm, high-contrast area of the surface.`,
      verification: `Render the calm-booking card with this recipe at 1440 and 375; check text contrast, radius, border and that no texture file was requested.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildEffects(): DesignOption[] {
  return EFFECT_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(EFFECT_SEEDS, index);
    return makeOption('effects', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the calm-booking surface needs ${seed.name.toLowerCase()} and the plain fallback keeps the same meaning.`,
      tokens: [`effect: ${seed.trait}`, `recipe: ${seed.recipe}`, `fallback: ${seed.fallback}`, `cost: ${seed.cost}`, `mood: ${seed.mood}`],
      rightsLicence: 'Authored CSS effect recipe in this repo; no third-party assets.',
      compatibility: baseCompatibility({
        mood: seed.mood,
        performanceCost: seed.cost,
        texture: seed.cost === 'high' ? ['glossy'] : ['flat'],
      }),
      conflictsWith: [fullId('effects', neighbor.id)],
      bans: ['effect over body text', 'effect with no fallback'],
      repair: `Use ${neighbor.name} or remove the effect and keep its declared fallback.`,
      accessibility: `Provide the fallback (${seed.fallback}) and never place effects over body text without a contrast check; respect reduced motion for animated effects.`,
      performance: {
        cost: seed.cost,
        note: `Effect cost is ${seed.cost}; recipe uses CSS only, with no external asset.`,
        fallback: seed.fallback,
      },
      implementation: `Apply effect recipe: ${seed.recipe}. Ship the fallback path: ${seed.fallback}.`,
      verification: `Render the effect on the calm-booking card, then force the fallback; compare at 1440 and 375 and confirm meaning is unchanged.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildMotion(): DesignOption[] {
  return MOTION_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(MOTION_SEEDS, index);
    return makeOption('motion', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when ${seed.property} should move with a ${seed.mood} feel; match the brief's energy and keep reduced motion static.`,
      tokens: [
        `duration: ${seed.duration}ms`,
        `easing: ${seed.easing}`,
        `property: ${seed.property}`,
        `reduced-motion: ${seed.staticLabel}; ${seed.finalState}`,
        `archetype: ${SLICE2_ARCHETYPE}`,
        `cost: ${seed.cost}`,
      ],
      rightsLicence: 'Authored CSS motion recipe in this repo; no third-party assets.',
      compatibility: baseCompatibility({
        mood: seed.mood,
        performanceCost: seed.cost,
        density: ['balanced'],
      }),
      conflictsWith: [fullId('motion', neighbor.id)],
      bans: ['autoplay loop motion', 'motion without reduced-motion state'],
      repair: `Use ${neighbor.name} or switch to the static equivalent (${seed.staticLabel}) for any motion-sensitive user.`,
      accessibility: `Respects reduced motion: prefers-reduced-motion shows a static equivalent (${seed.staticLabel}) with duration 0ms. Every preview has play/pause controls.`,
      performance: {
        cost: seed.cost,
        note: seed.cost === 'high' ? 'High-cost motion should be removed on low-power devices.' : 'Animate transform/opacity where possible; no layout thrash.',
        fallback: `Static equivalent: ${seed.staticLabel}.`,
      },
      implementation: `Animate ${seed.property} over ${seed.duration}ms with ${seed.easing}. For reduced motion render the final state directly: ${seed.finalState}`,
      verification: `Play and pause the calm-booking motion preview; toggle reduced motion and confirm the static equivalent (${seed.staticLabel}) replaces the movement.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildSound(): DesignOption[] {
  return SOUND_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(SOUND_SEEDS, index);
    const silent = seed.waveform === 'silent';
    return makeOption('sound', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the product should sound ${seed.mood} on ${seed.event}; audio is always opt-in and muteable.`,
      tokens: silent
        ? ['waveform: silent', 'volume: muted', `event: ${seed.event}`, 'frequency: 0Hz', 'duration: 0ms', 'loading: 0 KB']
        : [`waveform: ${seed.waveform}`, `frequency: ${seed.frequency}Hz`, `duration: ${seed.durationMs}ms`, `gain: ${seed.gain}`, `volume: ${Math.round(seed.gain * 100)}%`, `event: ${seed.event}`, 'loading: 0 KB; synthesized at runtime'],
      rightsLicence: 'Authored procedural synthesis recipe in this repo; no bundled audio files.',
      compatibility: baseCompatibility({ mood: seed.mood, performanceCost: 'low', platform: ['web'] }),
      conflictsWith: [fullId('sound', neighbor.id)],
      bans: ['autoplay audio', 'audio with no mute control'],
      repair: `Use ${neighbor.name} or switch to silent-default and rely on visual labels.`,
      accessibility: 'No autoplay; opt-in only; one global mute control; never rely on sound alone for status; silent default is always available.',
      performance: {
        cost: 'low',
        note: 'Synthesized at runtime with Web Audio; 0 KB audio files.',
        fallback: 'Use the silent default and show a visual state label.',
      },
      implementation: silent
        ? 'Keep the silent default: no audio node is created, and every status is shown as text or icon.'
        : `Synthesize a ${seed.waveform} at ${seed.frequency}Hz for ${seed.durationMs}ms at gain ${seed.gain} on ${seed.event}; release the audio node after one play.`,
      verification: `Trigger each listed event in the calm-booking preview; confirm no autoplay, a visible mute control, and that the silent default produces no audio.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildCopyVoices(): DesignOption[] {
  return COPY_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(COPY_SEEDS, index);
    return makeOption('copyVoices', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait} Example: “${seed.headline}” and “${seed.button}”.`,
      whenToUse: `Use when interface copy should sound ${seed.mood} and every label stays under ${seed.maxWords} words.`,
      tokens: [`headline: ${seed.headline}`, `button: ${seed.button}`, `error: ${seed.error}`, `max words: ${seed.maxWords}`, `rules: ${seed.rules}`],
      rightsLicence: 'Authored copy rules and example strings in this repo.',
      compatibility: baseCompatibility({ mood: seed.mood, performanceCost: 'low' }),
      conflictsWith: [fullId('copyVoices', neighbor.id)],
      bans: ['filler copy', 'fake urgency', 'blaming error copy'],
      repair: `Use ${neighbor.name} or rewrite the line with ${seed.name} rules: ${seed.rules}`,
      accessibility: `Labels stay under ${seed.maxWords} words and use plain words; errors state the cause and one recovery step without blame.`,
      performance: { cost: 'low', note: 'Text only; 0 KB runtime cost.', fallback: 'Use the plain-direct voice when a line is unclear.' },
      implementation: `Rewrite labels with ${seed.name} rules: ${seed.rules} Start from the authored examples: “${seed.headline}”, “${seed.button}”, “${seed.error}”.`,
      verification: `Apply the copy to the calm-booking archetype; count words per label (max ${seed.maxWords}) and confirm each error names cause and recovery.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildAccessibility(): DesignOption[] {
  return ACCESSIBILITY_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(ACCESSIBILITY_SEEDS, index);
    return makeOption('accessibility', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the build must satisfy ${seed.rule.split(';')[0]} without adding a new product feature.`,
      tokens: [`rule: ${seed.rule}`, `target: ${seed.target}`, `budget: ${seed.budget}`, `cost: ${seed.cost}`],
      rightsLicence: 'Authored accessibility and performance rules in this repo.',
      compatibility: baseCompatibility({ mood: seed.mood, performanceCost: seed.cost }),
      conflictsWith: [fullId('accessibility', neighbor.id)],
      bans: ['inaccessible default', 'budget claim without measurement'],
      repair: `Use ${neighbor.name} or apply the fallback: ${seed.fallback}`,
      accessibility: `${seed.trait} Rule: ${seed.rule}. Target: ${seed.target}.`,
      performance: { cost: seed.cost, note: seed.budget, fallback: seed.fallback },
      implementation: `Apply setting ${seed.name}: ${seed.rule}. Cover ${seed.target}.`,
      verification: `Check ${seed.rule} on the calm-booking screen at 1440 and 375 with keyboard, zoom and reduced motion where relevant.`,
      sourceKind: 'authored-slice2',
    });
  });
}

function buildLibraries(): DesignOption[] {
  return LIBRARY_SEEDS.map((seed, index) => {
    const neighbor = neighborFor(LIBRARY_SEEDS, index);
    return makeOption('libraries', seed, neighbor, {
      plainEffect: `${seed.name}: ${seed.trait}`,
      whenToUse: `Use when the calm-booking archetype needs ${seed.name.toLowerCase()} and the team can accept ${seed.cost} cost.`,
      tokens: [`integration: ${seed.implementation}`, `cost: ${seed.cost}`, 'source: authored repo taste card'],
      rightsLicence: 'Authored integration card in this repo; no third-party code or assets bundled.',
      rightsAllowedUse: 'Edit, copy and compile into generated projects.',
      compatibility: baseCompatibility({ mood: seed.mood, performanceCost: seed.cost }),
      conflictsWith: [fullId('libraries', neighbor.id)],
      bans: ['unlicensed third-party asset', 'unmeasured cost claim'],
      repair: `Use ${neighbor.name} or turn this card off and keep the native control path.`,
      accessibility: `Keep the card removable: ${seed.implementation.split('Removal:')[1]?.trim() ?? 'turn it off and use the native control.'} Check 44px targets and keyboard access after removal.`,
      performance: {
        cost: seed.cost,
        note: seed.cost === 'high' ? 'High-cost card needs a measured budget before shipping.' : 'Small local integration; no third-party bundle is added by the card itself.',
        fallback: 'Turn the card off and keep the plain native control path.',
      },
      implementation: `Integrate ${seed.name}: ${seed.implementation}`,
      verification: `Run the calm-booking screen with this card on and off; check the integration, the removal path and the accessibility note.`,
      sourceKind: 'authored-integration-card',
    });
  });
}

let cachedOptions: DesignOption[] | null = null;

/** Build all 289 Slice 2 options from the authored seeds. */
export function buildSlice2Options(): DesignOption[] {
  if (cachedOptions) return cachedOptions;
  // Fail loudly if an authored row is missing: no silent padding to reach a denominator.
  for (const [category, expected] of Object.entries(SLICE2_COUNTS)) {
    const actual = SEED_COUNTS[category as Slice2Category];
    if (actual !== expected) throw new Error(`Slice 2 seed count mismatch for ${category}: expected ${expected}, got ${actual}`);
  }
  cachedOptions = [
    ...buildAesthetics(),
    ...buildTypography(),
    ...buildLayouts(),
    ...buildMaterials(),
    ...buildEffects(),
    ...buildMotion(),
    ...buildSound(),
    ...buildCopyVoices(),
    ...buildAccessibility(),
    ...buildLibraries(),
  ];
  return cachedOptions;
}

export function findOption(id: string): DesignOption | undefined {
  return buildSlice2Options().find((option) => option.id === id);
}

export function nearestNeighborIds(category: Slice2Category): string[] {
  return buildSlice2Options()
    .filter((option) => option.category === category)
    .map((option) => option.nearestNeighbor.id);
}

export interface Slice2CatalogValidation extends CatalogValidation {
  counts: Record<Slice2Category, number>;
  shortfalls: Partial<Record<Slice2Category, number>>;
  passedCategories: Slice2Category[];
  total: number;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;
const PREVIEW_PALETTE_KEYS = ['preview-bg', 'preview-ink', 'preview-soft', 'preview-accent', 'preview-line'] as const;
const MOTION_PROPERTIES = new Set(['opacity', 'transform', 'width', 'height', 'background-position', 'clip-path', 'stroke-dashoffset', 'text content', 'box-shadow']);

/** Unique catalog signature for an option's rendered preview recipe. */
export function previewSignature(option: DesignOption): string {
  const palette = PREVIEW_PALETTE_KEYS.map((key) => {
    const token = option.tokens.find((line) => line.toLowerCase().startsWith(`${key}:`));
    return token ? token.slice(token.indexOf(':') + 1).trim().toLowerCase() : '';
  }).join(',');
  const geometry = option.tokens.find((line) => /^geometry:/i.test(line)) ?? '';
  const texture = option.tokens.find((line) => /^texture:/i.test(line)) ?? '';
  const layout = option.tokens.find((line) => /^preview-layout:/i.test(line)) ?? '';
  const traits = option.tokens.find((line) => /^preview-traits:/i.test(line)) ?? '';
  return palette ? `${palette}|${geometry}|${texture}|${layout}|${traits}` : option.preview.asset;
}

/** Category-specific rules that the generic option schema cannot see. */
export function slice2RuleFailures(option: DesignOption): string[] {
  const failures: string[] = [];
  const text = option.tokens.join(' | ');
  if (option.preview.archetype !== SLICE2_ARCHETYPE) failures.push(`preview must use the named ${SLICE2_ARCHETYPE} archetype`);
  if (option.category === 'aesthetics') {
    for (const key of PREVIEW_PALETTE_KEYS) {
      const value = option.tokens.find((line) => line.toLowerCase().startsWith(`${key}:`))?.split(':').slice(1).join(':').trim() ?? '';
      if (!HEX.test(value)) failures.push(`aesthetics needs a valid ${key} preview palette token`);
    }
    if (!/geometry:/.test(text) || !/texture:/.test(text)) failures.push('aesthetics needs geometry and texture tokens');
    const seedId = option.id.split(':').slice(1).join(':');
    if (!aestheticTraitSpec(seedId)) failures.push('aesthetics needs a named trait spec');
    if (!/preview-layout:/.test(text)) failures.push('aesthetics needs a preview-layout token');
    if (!/preview-traits:/.test(text)) failures.push('aesthetics needs a preview-traits token');
    failures.push(...failedAestheticTraitAssertions(option));
    failures.push(...failedRenderedAestheticTraitAssertions(option));
  }
  if (option.category === 'typography') {
    if (!/display:/.test(text)) failures.push('typography needs a display specimen stack');
    if (!/body:/.test(text)) failures.push('typography needs a body specimen stack');
    if (!/label:/.test(text)) failures.push('typography needs a label specimen stack');
    if (!/fallback:/.test(text)) failures.push('typography needs declared fallback stacks');
    if (!/line-height/.test(text)) failures.push('typography needs line-height');
    if (!/letter-spacing/.test(text)) failures.push('typography needs letter-spacing');
    if (!/numeric:/.test(text)) failures.push('typography needs numeric behaviour');
    if (!/loading:\s*[1-9]\d* KB/i.test(text)) failures.push('typography needs a real web-font loading cost in KB');
    if (!/weights:/i.test(text)) failures.push('typography needs declared font weights');
    if (!/licence:.*SIL Open Font License 1\.1/i.test(text) || !/SIL Open Font License/i.test(option.rights.licence)) failures.push('typography needs OFL licence proof');
    if (option.performance.cost !== 'low') failures.push('system typography must be low cost');
  }
  if (option.category === 'motion') {
    if (!/duration:/.test(text)) failures.push('motion needs duration');
    if (!/easing:/.test(text)) failures.push('motion needs easing');
    if (!/property:/.test(text)) failures.push('motion needs a property token');
    const properties = (text.match(/property:\s*([^|]+)/)?.[1] ?? '').split(',').map((value) => value.trim()).filter(Boolean);
    if (properties.length === 0 || properties.some((value) => !MOTION_PROPERTIES.has(value))) failures.push('motion property must be a named animatable property');
    if (!/reduced-motion:/.test(text)) failures.push('motion needs a reduced-motion static equivalent');
  }
  if (option.category === 'sound') {
    if (!/waveform:/.test(text)) failures.push('sound needs a waveform or silent marker');
    if (!/event:/.test(text)) failures.push('sound needs event bindings');
    if (!/volume:|muted/.test(text)) failures.push('sound needs a volume or muted state');
  }
  if (option.category === 'copyVoices') {
    if (!/headline:/.test(text) || !/button:/.test(text) || !/error:/.test(text) || !/max words:/.test(text)) failures.push('copy voice needs headline, button, error and word limit');
  }
  if (option.category === 'accessibility') {
    if (!/rule:/.test(text) || !/target:/.test(text) || !/budget:/.test(text)) failures.push('accessibility setting needs rule, target and budget');
  }
  if (option.category === 'libraries') {
    if (option.rights.status !== 'clear') failures.push('library card needs clear rights');
    if (option.sourceKind !== 'authored-integration-card') failures.push('library card needs authored-integration-card source');
    if (!/integrat/i.test(option.implementation) || !/remov|turn off/i.test(option.implementation)) failures.push('library card needs integration and removal instructions');
  }
  return failures;
}

/** Validate the Slice 2 catalog against the generic gate, category rules and exact counts. */
export function validateSlice2Catalog(options: DesignOption[] = buildSlice2Options()): Slice2CatalogValidation {
  const base = validateOptionCatalog(options);
  const ruleFailures = options
    .map((option) => ({ id: option.id, failures: slice2RuleFailures(option) }))
    .filter((item) => item.failures.length > 0);
  const signatures = new Map<string, string>();
  for (const option of options.filter((item) => item.category === 'aesthetics')) {
    const signature = previewSignature(option);
    const first = signatures.get(signature);
    if (first) ruleFailures.push({ id: option.id, failures: [`aesthetic preview signature duplicates ${first}`] });
    else signatures.set(signature, option.id);
  }
  const qualityGateFailures = [...base.qualityGateFailures, ...ruleFailures];
  const counts = Object.fromEntries(
    SLICE2_CATEGORIES.map((category) => [category, options.filter((option) => option.category === category).length]),
  ) as Record<Slice2Category, number>;
  const shortfalls: Partial<Record<Slice2Category, number>> = {};
  for (const category of SLICE2_CATEGORIES) {
    const failing = qualityGateFailures.filter((failure) => options.find((option) => option.id === failure.id)?.category === category).length;
    const actual = counts[category] - failing;
    if (actual < SLICE2_COUNTS[category]) shortfalls[category] = SLICE2_COUNTS[category] - actual;
  }
  const passedCategories = SLICE2_CATEGORIES.filter((category) => shortfalls[category] === undefined);
  return {
    ...base,
    pass: base.pass && ruleFailures.length === 0 && passedCategories.length === SLICE2_CATEGORIES.length,
    qualityGateFailures,
    counts,
    shortfalls,
    passedCategories,
    total: options.length,
  };
}

export interface Slice2Filters {
  query?: string;
  mood?: string;
  performance?: 'low' | 'medium' | 'high';
}

function searchableText(option: DesignOption): string {
  return [
    option.name,
    option.distinctTrait,
    option.plainEffect,
    option.whenToUse,
    option.implementation,
    ...option.tokens,
    ...option.compatibility.mood,
  ].join(' ').toLowerCase();
}

/** Search within one Slice 2 category. Case-insensitive match on name, trait, effect, tokens or mood. */
export function searchSlice2Options(category: Slice2Category, query: string): DesignOption[] {
  const needle = query.trim().toLowerCase();
  const options = buildSlice2Options().filter((option) => option.category === category);
  if (!needle) return options;
  return options.filter((option) => searchableText(option).includes(needle));
}

/** Filter within one Slice 2 category by query, mood and performance cost. */
export function filterSlice2Options(category: Slice2Category, filters: Slice2Filters = {}): DesignOption[] {
  let options = searchSlice2Options(category, filters.query ?? '');
  if (filters.mood) options = options.filter((option) => option.compatibility.mood.includes(filters.mood!));
  if (filters.performance) options = options.filter((option) => option.compatibility.performanceCost === filters.performance);
  return options;
}

export interface RankingBanFilter {
  terms: string[];
  applied: boolean;
  excludedCount: number;
  excluded: Array<{ id: string; name: string; term: string }>;
  leaked: string[];
}

export interface RankingWeightChange {
  trait: string;
  delta: number;
}

export interface RankingRunnerUp {
  id: string;
  name: string;
  score: number;
  margin: number;
  difference: string;
}

export interface RankingReason {
  signals: string[];
  traitsMatched: string[];
  banFiltering: RankingBanFilter;
  weightChanges: RankingWeightChange[];
  runnerUp?: RankingRunnerUp;
  novelComposition: boolean;
  closestStartingPoint: boolean;
  summary: string;
}

export interface RankedAesthetic {
  option: DesignOption;
  score: number;
  matchedCues: string[];
  matchedTraits: string[];
  signalsFired: string[];
  reason: RankingReason;
  novelComposition: boolean;
  closestStartingPoint: boolean;
}

function parseBans(bans: string | string[] | undefined): string[] {
  if (!bans) return [];
  const list = Array.isArray(bans) ? bans : bans.split(',');
  return list.map((term) => term.trim().toLowerCase()).filter(Boolean);
}

function wordsOf(text: string): string[] {
  return [...new Set(text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])];
}

const RANK_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'each', 'every', 'their', 'they', 'them',
  'use', 'when', 'your', 'you', 'are', 'can', 'will', 'has', 'have', 'had', 'was', 'were', 'not', 'but', 'all',
  'one', 'two', 'three', 'more', 'most', 'than', 'then', 'also', 'some', 'any', 'per', 'via', 'like', 'about',
  'across', 'after', 'before', 'between', 'through', 'under', 'within', 'make', 'makes', 'keep', 'keeps', 'plus',
]);

function stemWord(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(ses|xes|zes|ches|shes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function stemsOf(text: string): string[] {
  return [...new Set(wordsOf(text).map(stemWord).filter((word) => word.length >= 3 && !RANK_STOPWORDS.has(word)))];
}

function rankVocabulary(option: DesignOption): string {
  return `${option.name} ${option.distinctTrait} ${option.plainEffect} ${option.whenToUse}`;
}

function escapeRegExp(text: string): string {
  return [...text].map((ch) => ('.*+?^${}()|[]\\'.includes(ch) ? `\\${ch}` : ch)).join('');
}

/** Whole-word cue match: plural endings allowed, no accidental substring match such as raw in drawings. */
function cueMatches(text: string, cue: string): boolean {
  const words = cue.toLowerCase().split(/\s+/).map(escapeRegExp);
  const last = words.pop() ?? '';
  const phrase = [...words, `${last}(?:s|es)?`].join('\\s+');
  return new RegExp(`(?:^|[^a-z0-9])${phrase}(?:$|[^a-z0-9])`).test(text);
}

function isNovelBrief(brief: string): boolean {
  return /\b(hybrid|custom\s+(?:hybrid|composition|mix)|novel\s+composition|blend|weighted\s+mix)\b/i.test(brief) || /\d+\s*percent|\d+\s*%/.test(brief);
}

/**
 * Rank aesthetics for a brief. Banned traits are removed before ranking, so no banned
 * direction can appear in the results. Cue matches dominate; shared trait/name words add
 * a small relevance score; optional More/Less trait weights change the score and are
 * recorded in the reason. Every result explains signals, matched traits, ban filtering,
 * weight changes and the runner-up difference. Novel briefs are labelled closest starting
 * points, never a forced preset.
 */
export function rankAesthetics(
  brief: string,
  options: { bans?: string | string[]; limit?: number; weights?: Record<string, number>; novel?: boolean } = {},
): RankedAesthetic[] {
  const text = brief.toLowerCase();
  const banTerms = parseBans(options.bans);
  const briefStems = stemsOf(brief);
  const weightEntries = Object.entries(options.weights ?? {})
    .map(([trait, delta]) => ({ trait: trait.trim().toLowerCase(), delta: Number(delta) }))
    .filter((item) => item.trait.length > 0 && Number.isFinite(item.delta) && item.delta !== 0);
  const novelComposition = options.novel ?? isNovelBrief(brief);
  const all = buildSlice2Options().filter((option) => option.category === 'aesthetics');
  const seeds = new Map(AESTHETIC_SEEDS.map((seed) => [fullId('aesthetics', seed.id), seed]));
  const excluded: RankingBanFilter['excluded'] = [];
  const scored: Array<{
    option: DesignOption;
    score: number;
    matchedCues: string[];
    matchedTraits: string[];
    signals: string[];
    weightChanges: RankingWeightChange[];
  }> = [];
  for (const option of all) {
    const haystack = searchableText(option);
    const banned = banTerms.find((term) => haystack.includes(term));
    if (banned) {
      excluded.push({ id: option.id, name: option.name, term: banned });
      continue;
    }
    const seed = seeds.get(option.id);
    if (!seed) continue;
    const matchedCues = seed.cues.filter((cue) => cueMatches(text, cue));
    const cueScore = matchedCues.reduce((sum, cue) => sum + (cue.includes(' ') ? 3 : 1), 0);
    const optionStems = new Set(stemsOf(rankVocabulary(option)));
    const sharedWords = briefStems.filter((word) => optionStems.has(word)).slice(0, 8);
    const sharedScore = sharedWords.length * 0.5;
    const weightChanges: RankingWeightChange[] = [];
    let weightScore = 0;
    for (const entry of weightEntries) {
      const matches = matchedCues.some((cue) => cue.toLowerCase() === entry.trait || cue.toLowerCase().includes(entry.trait))
        || sharedWords.some((word) => word === entry.trait);
      if (matches) {
        weightScore += entry.delta;
        weightChanges.push({ trait: entry.trait, delta: entry.delta });
      }
    }
    const score = Number((cueScore + sharedScore + weightScore).toFixed(3));
    if (score <= 0) continue;
    const signals = [
      ...matchedCues.map((cue) => `cue:${cue}`),
      ...sharedWords.map((word) => `trait word:${word}`),
      ...weightChanges.map((change) => `weight ${change.delta > 0 ? '+' : ''}${change.delta} ${change.trait}`),
    ];
    const matchedTraits = [...new Set([...matchedCues, ...sharedWords])];
    scored.push({ option, score, matchedCues, matchedTraits, signals, weightChanges });
  }
  scored.sort((a, b) => b.score - a.score || a.option.name.localeCompare(b.option.name));
  const top = scored.slice(0, options.limit ?? 3);
  const banFiltering: RankingBanFilter = {
    terms: banTerms,
    applied: banTerms.length > 0,
    excludedCount: excluded.length,
    excluded,
    leaked: top.filter((row) => banTerms.some((term) => searchableText(row.option).includes(term))).map((row) => row.option.id),
  };
  return top.map((row, index) => {
    const other = top[index + 1] ?? top[index - 1];
    const runnerUp = other
      ? {
          id: other.option.id,
          name: other.option.name,
          score: other.score,
          margin: Number((row.score - other.score).toFixed(3)),
          difference: row.score >= other.score
            ? `${row.option.name} scores ${row.score} over ${other.option.name} ${other.score} because it matches ${row.matchedTraits.slice(0, 4).join(', ') || 'the brief cues'}.`
            : `${row.option.name} trails ${other.option.name} by ${Math.abs(Number((row.score - other.score).toFixed(3)))} because ${other.option.name} matches ${other.matchedTraits.slice(0, 4).join(', ') || 'more cues'}.`,
        }
      : undefined;
    const weightsText = row.weightChanges.length
      ? row.weightChanges.map((change) => `${change.delta > 0 ? '+' : ''}${change.delta} ${change.trait}`).join(', ')
      : 'none';
    const summary = [
      novelComposition ? `Closest starting points; no preset forced for this composition.` : '',
      `${row.option.name} scores ${row.score}.`,
      `Signals: ${row.signals.join(', ')}.`,
      `Traits matched: ${row.matchedTraits.join(', ')}.`,
      `Ban filtering: removed ${excluded.length} option(s) for [${banTerms.join(', ') || 'none'}].`,
      `More / Less weights: ${weightsText}.`,
      runnerUp ? (row.score >= runnerUp.score ? `Ahead of ${runnerUp.name} by ${runnerUp.margin}.` : `Behind ${runnerUp.name} by ${Math.abs(runnerUp.margin)}.`) : 'No runner-up scored.',
    ].filter(Boolean).join(' ');
    const reason: RankingReason = {
      signals: row.signals,
      traitsMatched: row.matchedTraits,
      banFiltering,
      weightChanges: row.weightChanges,
      runnerUp,
      novelComposition,
      closestStartingPoint: novelComposition,
      summary,
    };
    return {
      option: row.option,
      score: row.score,
      matchedCues: row.matchedCues,
      matchedTraits: row.matchedTraits,
      signalsFired: row.signals,
      reason,
      novelComposition,
      closestStartingPoint: novelComposition,
    };
  });
}

export interface TypographySpecimen {
  id: string;
  name: string;
  displayFont: string;
  bodyFont: string;
  labelFont: string;
  displayStack: string;
  bodyStack: string;
  labelStack: string;
  displaySizePx: number;
  bodySizePx: number;
  labelSizePx: number;
  lineHeight: number;
  letterSpacing: string;
  numeric: string;
  loadingCost: string;
  licence: string;
  weights: string;
  fallback: string;
  trait: string;
  personality: string;
}

function firstFamily(stack: string): string {
  return stack.split(',')[0].trim().replace(/^['"]|['"]$/g, '');
}

export function typographySpecimen(id: string): TypographySpecimen | undefined {
  const option = findOption(id) ?? findOption(`typography:${id}`);
  if (!option || option.category !== 'typography') return undefined;
  const seedId = option.id.split(':')[1];
  const seed = TYPOGRAPHY_SEEDS.find((item) => item.id === seedId);
  if (!seed) return undefined;
  return {
    id: option.id,
    name: seed.name,
    displayFont: firstFamily(seed.display),
    bodyFont: firstFamily(seed.body),
    labelFont: firstFamily(seed.label),
    displayStack: seed.display,
    bodyStack: seed.body,
    labelStack: seed.label,
    displaySizePx: seed.displaySize,
    bodySizePx: seed.bodySize,
    labelSizePx: seed.labelSize,
    lineHeight: seed.lineHeight,
    letterSpacing: seed.letterSpacing,
    numeric: seed.numeric,
    loadingCost: seed.loadingCost,
    licence: seed.fontLicence,
    weights: seed.weights,
    fallback: `${seed.display}; ${seed.body}; ${seed.label}`,
    trait: seed.trait,
    personality: seed.personality,
  };
}

export interface MotionReducedView {
  staticLabel: string;
  finalState: string;
}

export function motionReducedFor(option: DesignOption): MotionReducedView | undefined {
  if (option.category !== 'motion') return undefined;
  const seedId = option.id.split(':')[1];
  const seed: MotionSeed | undefined = MOTION_SEEDS.find((item) => item.id === seedId);
  if (!seed) return undefined;
  return { staticLabel: seed.staticLabel, finalState: seed.finalState };
}

export function motionReducedStatic(id: string): MotionReducedView | undefined {
  const option = findOption(id) ?? findOption(`motion:${id}`);
  if (!option) return undefined;
  return motionReducedFor(option);
}

export type MotionStaticFrame =
  | 'rest-card'
  | 'list-rows'
  | 'full-text'
  | 'back-face'
  | 'drawer-open'
  | 'modal-full'
  | 'progress-full'
  | 'loading-static'
  | 'open-panel'
  | 'closed-panel'
  | 'toast-bottom'
  | 'check-filled'
  | 'final-value'
  | 'underline-selected'
  | 'success-badge'
  | 'solid-caret'
  | 'error-field'
  | 'marker-final';

export const MOTION_PREVIEW_ANIMATIONS: Record<string, string> = {
  'instant-cut': 'none',
  'quick-fade': 'dlFade',
  'slide-up': 'dlSlideUp',
  'slide-down': 'dlSlideDown',
  'slide-left': 'dlSlideLeft',
  'slide-right': 'dlSlideRight',
  'scale-in': 'dlScaleIn',
  'pop-in': 'dlPopIn',
  'gentle-spring': 'dlGentleSpring',
  'snap-ease': 'dlSnapEase',
  'slow-settle': 'dlSlowSettle',
  'list-stagger': 'dlListStagger',
  'text-typewriter': 'dlTypewriter',
  'soft-pulse': 'dlSoftPulse',
  'attention-shake': 'dlAttentionShake',
  'card-flip': 'dlCardFlip',
  'drawer-slide': 'dlDrawerSlide',
  'modal-zoom': 'dlModalZoom',
  'page-turn': 'dlPageTurn',
  'progress-fill': 'dlProgressFill',
  'skeleton-shimmer': 'dlSkeletonShimmer',
  'tap-ripple': 'dlTapRipple',
  'accordion-open': 'dlAccordionOpen',
  'toast-slide': 'dlToastSlide',
  'check-draw': 'dlCheckDraw',
  'number-count': 'dlNumberCount',
  'tab-underline': 'dlTabUnderline',
  'drag-lift': 'dlDragLift',
  'orbit-spin': 'dlOrbitSpin',
  'parallax-scroll': 'dlParallaxScroll',
  'confetti-burst': 'dlConfettiBurst',
  'caret-blink': 'dlCaretBlink',
  'bounce-in': 'dlBounceIn',
  'ink-reveal': 'dlInkReveal',
  'panel-collapse': 'dlPanelCollapse',
};

const MOTION_STATIC_FRAMES: Record<string, MotionStaticFrame> = {
  'list-stagger': 'list-rows',
  'text-typewriter': 'full-text',
  'attention-shake': 'error-field',
  'card-flip': 'back-face',
  'drawer-slide': 'drawer-open',
  'modal-zoom': 'modal-full',
  'progress-fill': 'progress-full',
  'skeleton-shimmer': 'loading-static',
  'accordion-open': 'open-panel',
  'toast-slide': 'toast-bottom',
  'check-draw': 'check-filled',
  'number-count': 'final-value',
  'tab-underline': 'underline-selected',
  'orbit-spin': 'loading-static',
  'confetti-burst': 'success-badge',
  'caret-blink': 'solid-caret',
  'bounce-in': 'marker-final',
  'ink-reveal': 'full-text',
  'panel-collapse': 'closed-panel',
};

export interface MotionPreviewSpec {
  id: string;
  animationName: string;
  durationMs: number;
  easing: string;
  property: string;
  animates: string[];
  staticFrame: MotionStaticFrame;
}

/** Per-preset preview spec: the stage animates the named preset and reduced motion shows its static frame. */
export function motionPreviewSpec(option: DesignOption): MotionPreviewSpec {
  const seedId = option.id.split(':')[1] ?? '';
  const duration = Number((option.tokens.find((line) => /^duration:/i.test(line))?.split(':')[1] ?? '').replace(/[^0-9.]/g, '')) || 0;
  const easing = option.tokens.find((line) => /^easing:/i.test(line))?.split(':').slice(1).join(':').trim() || 'linear';
  const property = option.tokens.find((line) => /^property:/i.test(line))?.split(':').slice(1).join(':').trim() || 'opacity';
  const animates = property.split(',').map((value) => value.trim()).filter(Boolean);
  const animationName = seedId === 'instant-cut' ? 'none' : (MOTION_PREVIEW_ANIMATIONS[seedId] ?? 'dlFade');
  const previewDuration = seedId === 'parallax-scroll' && duration === 0 ? 1600 : duration;
  return {
    id: option.id,
    animationName,
    durationMs: previewDuration,
    easing,
    property,
    animates: animationName === 'none' ? [] : animates,
    staticFrame: MOTION_STATIC_FRAMES[seedId] ?? 'rest-card',
  };
}

export interface SoundPlaybackPlan {
  silent: boolean;
  waveform: 'sine' | 'square' | 'triangle' | 'sawtooth';
  frequency: number;
  durationMs: number;
  gain: number;
  noise: boolean;
  partialRatio?: number;
  chirpTo?: number;
  bend: 'none' | 'up' | 'down';
  summary: string;
}

const SOUND_NOISE_IDS = new Set(['wood-tap', 'typewriter-key', 'paper-rustle', 'retro-modem', 'cinematic-hit']);
const SOUND_PARTIALS: Record<string, number> = { 'bell-chime': 2, 'kalimba-pluck': 2.76, 'marimba-note': 3, 'ambient-pad': 1.5 };
/** Translate authored sound tokens into the synthesis recipe the preview actually plays. */
export function soundPlaybackPlan(option: DesignOption): SoundPlaybackPlan {
  const seedId = option.id.split(':')[1] ?? '';
  const waveformToken = option.tokens.find((line) => /^waveform:/i.test(line))?.split(':')[1]?.trim() ?? 'silent';
  const frequency = Number((option.tokens.find((line) => /^frequency:/i.test(line))?.split(':')[1] ?? '').replace(/[^0-9.]/g, '')) || 0;
  const durationMs = Number((option.tokens.find((line) => /^duration:/i.test(line))?.split(':')[1] ?? '').replace(/[^0-9.]/g, '')) || 0;
  const gain = Number((option.tokens.find((line) => /^gain:/i.test(line))?.split(':')[1] ?? '').trim()) || 0.15;
  if (waveformToken === 'silent' || !frequency || !durationMs) {
    return { silent: true, waveform: 'sine', frequency: 0, durationMs: 0, gain: 0, noise: false, bend: 'none', summary: 'Silent default: no audio plays. Every state has a text label.' };
  }
  const waveform = waveformToken === 'square' || waveformToken === 'triangle' || waveformToken === 'sawtooth' ? waveformToken : 'sine';
  const noise = SOUND_NOISE_IDS.has(seedId) || /noise|data-burst/i.test(option.distinctTrait);
  const partialRatio = SOUND_PARTIALS[seedId];
  const chirpTo = seedId === 'coin-arcade' ? Math.round(frequency * 1.335) : seedId === 'water-drop' ? Math.round(frequency * 1.35) : undefined;
  const bend = seedId === 'water-drop' ? 'up' : seedId === 'typewriter-key' ? 'down' : 'none';
  const parts = [noise ? 'noise' : `${waveform} ${frequency}Hz`, partialRatio ? `plus partial ${Math.round(frequency * partialRatio)}Hz` : '', chirpTo ? `gliding to ${chirpTo}Hz` : '', bend === 'down' ? 'with a slight pitch drop' : '', `for ${durationMs}ms`].filter(Boolean);
  return { silent: false, waveform, frequency, durationMs, gain, noise, partialRatio, chirpTo, bend, summary: `Playing ${parts.join(' ')}.` };
}

export { validateOptionCatalog };
