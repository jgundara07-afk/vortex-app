// Current bundled option records, derived from live source data.
// These are truth counts, not a completion claim: none has a product-archetype preview in Slice 1.
import type { DesignGraph } from '../compiler/types.ts';
import { SHIPPED_STYLE_PACK_IDS, buildStylePack } from '../compiler/packs/style/index.ts';
import { TASTE_CARDS } from '../v2/designEngine.ts';
import type { CategoryId, DesignOption, OptionCompatibility, OptionConflicts, OptionPerformance } from './schema.ts';
import { buildSlice2Options } from './slice2.ts';
import { buildReferenceOptions } from './slice3References.ts';
import { buildPaletteOptions } from './slice4Palettes.ts';
import { buildSlice6Options } from './slice6Library.ts';

const NONE_PREVIEW = {
  kind: 'none' as const,
  asset: '',
  archetype: '',
  alt: 'No product-archetype preview rendered in Slice 1.',
};

const NO_STATE = { selected: false, locked: false, rejected: false, banned: false };

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'record';
}

function compatibilityFor(design: DesignGraph): OptionCompatibility {
  const text = `${design.aestheticName} ${design.paletteName} ${design.traits.join(' ')}`.toLowerCase();
  const light = /paper|beige|cream|white|daylight|minimal|editorial|swiss/.test(text);
  const dark = /dark|black|night|galaxy|cinema|pixel|retro|avalanche|synth|brutal/.test(text);
  const dense = /dense|terminal|data|grid|editorial|dashboard|finance/.test(text);
  return {
    aesthetics: [design.aestheticId],
    eras: ['current-pack'],
    media: ['software'],
    density: [dense ? 'dense' : 'balanced'],
    mood: [design.aestheticName.split(/[,(]/)[0].trim().toLowerCase() || 'calm'],
    productTypes: ['generic-form'],
    platform: ['web', 'desktop'],
    mode: dark && light ? ['dark', 'light'] : dark ? ['dark'] : ['light'],
    colorfulness: [/limited|three|monochrome|muted|black ink/.test(text) ? 'muted' : 'balanced'],
    geometry: [/pixel|brutal|swiss|retro/.test(text) ? 'hard' : 'soft'],
    texture: [/paper|newsprint|grain|halftone|pixel/.test(text) ? 'textured' : 'flat'],
    performanceCost: 'low',
  };
}

function conflictsFor(design: DesignGraph, packId: string): OptionConflicts {
  return {
    conflictsWith: design.compatConflicts?.slice(0, 3) ?? [],
    bans: design.bans.slice(0, 4),
    repair: design.compatConflicts?.[0] ?? `Keep the ${packId} hard bans and repair the conflicting trait before shipping.`,
  };
}

function accessibilityFor(design: DesignGraph): string {
  return design.accessibility[0] ?? 'Check contrast, focus visibility, target size and reduced motion.';
}

function performanceFor(cost: OptionPerformance['cost'], note: string, fallback: string): OptionPerformance {
  return { cost, note, fallback };
}

function baseOption(
  id: string,
  category: CategoryId,
  name: string,
  plainEffect: string,
  whenToUse: string,
  tokens: string[],
  design: DesignGraph,
  sourceKind: DesignOption['sourceKind'],
  overrides: Partial<DesignOption> = {},
): DesignOption {
  return {
    id,
    category,
    name,
    plainEffect,
    whenToUse,
    preview: { ...NONE_PREVIEW },
    provenance: 'authored',
    rights: {
      status: 'not-applicable',
      licence: 'Authored product rules in this repo',
      allowedUse: 'internal builder instructions',
      exportable: true,
    },
    tokens,
    appliesTo: ['generic-form', 'mobile-list-detail'],
    compatibility: compatibilityFor(design),
    conflicts: conflictsFor(design, design.packId),
    accessibility: accessibilityFor(design),
    performance: performanceFor('low', 'Rules only; no external asset weight measured yet.', 'Static CSS/DOM fallback.'),
    implementation: `Follow ${design.packId} rules: ${design.layout[0] ?? design.aestheticSummary}`,
    verification: design.screenshotChecks[0] ?? 'Screenshot at 1440 and 375; check contrast and focus ring.',
    distinctTrait: `${name}: ${design.traits.slice(0, 3).join(', ')}`,
    nearestNeighbor: { id: 'unassigned', difference: 'Nearest-neighbor comparison is not computed in Slice 1.' },
    states: { ...NO_STATE },
    sourceKind,
    ...overrides,
  };
}

/** Generate the legacy raw records from style packs and legacy taste cards (pre-Slice 2 truth). */
function buildLegacyBundledOptions(): DesignOption[] {
  const options: DesignOption[] = [];
  const designs = SHIPPED_STYLE_PACK_IDS.map((id) => ({ id, design: buildStylePack(id) }));

  for (const { id: packId, design } of designs) {
    const short = design.aestheticName;
    options.push(
      baseOption(
        `aesthetic:${packId}`,
        'aesthetics',
        short,
        design.aestheticSummary,
        `Use when the brief's look cues match ${design.traits.slice(0, 4).join(', ')}.`,
        design.traits,
        design,
        'style-pack',
        { distinctTrait: `${short}: ${design.aestheticSummary}` },
      ),
    );

    options.push(
      baseOption(
        `palette:${packId}`,
        'palettes',
        design.paletteName,
        `Palette tokens for ${short}.`,
        `Use with the ${packId} aesthetic or when its colour roles fit the brief.`,
        design.tokens.map((token) => `${token.name}: ${token.hex}`),
        design,
        'style-pack',
        { distinctTrait: `${design.paletteName}: ${design.tokens.map((token) => token.hex).join(' ')}` },
      ),
    );

    options.push(
      baseOption(
        `typography:${packId}`,
        'typography',
        `${short} typography`,
        design.typography.map((role) => `${role.role} ${role.font}`).join(', '),
        'Use when this type hierarchy matches the product tone.',
        design.typography.map((role) => `${role.role}: ${role.font} (${role.licence})`),
        design,
        'style-pack',
        {
          rights: {
            status: 'clear',
            licence: [...new Set(design.typography.map((role) => role.licence))].join('; '),
            allowedUse: 'Declared by pack licence field; font files not bundled yet.',
            exportable: true,
          },
          distinctTrait: `${short} type: ${design.typography.map((role) => role.font).join(' + ')}`,
        },
      ),
    );

    options.push(
      baseOption(
        `layout:${packId}`,
        'layouts',
        `${short} layout`,
        design.layout[0] ?? short,
        'Use when the screen shape and reading rhythm should match this pack.',
        design.layout,
        design,
        'style-pack',
        { distinctTrait: `${short} layout: ${design.layout.join(' ')}` },
      ),
    );

    options.push(
      baseOption(
        `material:${packId}`,
        'materials',
        `${short} material`,
        design.material[0] ?? short,
        'Use when the surface feel and texture should match this pack.',
        design.material,
        design,
        'style-pack',
        { distinctTrait: `${short} material: ${design.material.join(' ')}` },
      ),
    );

    options.push(
      baseOption(
        `motion:${packId}`,
        'motion',
        `${short} motion`,
        design.motion[0] ?? short,
        'Use when motion timing and reduced-motion behaviour should match this pack.',
        design.motion,
        design,
        'style-pack',
        { distinctTrait: `${short} motion: ${design.motion.join(' ')}` },
      ),
    );

    options.push(
      baseOption(
        `effect:${packId}`,
        'effects',
        `${short} effects`,
        design.effects[0] ?? short,
        'Use when the rendering rules and effect limits should match this pack.',
        design.effects,
        design,
        'style-pack',
        { distinctTrait: `${short} effects: ${design.effects.join(' ')}` },
      ),
    );

    if (design.sound.some((line) => !/^No audio by default/i.test(line))) {
      options.push(
        baseOption(
          `sound:${packId}`,
          'sound',
          `${short} sound`,
          design.sound[0],
          'Use when audio behaviour should match this pack.',
          design.sound,
          design,
          'style-pack',
          { distinctTrait: `${short} sound: ${design.sound.join(' ')}` },
        ),
      );
    }

    for (const [index, reference] of design.references.entries()) {
      options.push(
        baseOption(
          `reference:${packId}:${slug(reference.name)}`,
          'references',
          reference.name,
          reference.assumption ?? reference.role,
          `Use as a text-only style cue: ${reference.role}.`,
          [reference.role, reference.doNotClone],
          design,
          'text-fixture',
          {
            provenance: 'fixture',
            preview: { ...NONE_PREVIEW },
            rights: {
              status: 'unknown',
              licence: 'Unknown; style-pack text fixture only',
              allowedUse: 'Internal inspiration only. Never export as a builder image asset.',
              exportable: false,
            },
            distinctTrait: `${reference.name}: ${reference.role} (${packId} fixture ${index + 1})`,
            implementation: `Use the written trait only: ${reference.assumption ?? reference.role}`,
            verification: 'Must become an image-backed record with rights and preview before it counts as a reference.',
          },
        ),
      );
    }
  }

  const sharedAccessibility = [...new Set(designs.flatMap(({ design }) => design.accessibility))];
  const firstDesign = designs[0].design;
  options.push(
    baseOption(
      'accessibility:shared-default',
      'accessibility',
      'Shared default accessibility rules',
      'Visible focus, logical focus order, 4.5:1 text contrast, 150% text scaling, reduced motion and 44px targets.',
      'Use for every build until selectable accessibility/performance settings exist.',
      sharedAccessibility.length > 0 ? sharedAccessibility : ['Visible focus ring and 4.5:1 text contrast.'],
      firstDesign,
      'shared-rule',
      { distinctTrait: 'Shared default accessibility rule set. One rule set; no selectable alternatives yet.' },
    ),
  );

  for (const card of TASTE_CARDS) {
    const licenceUnknown = /as declared/i.test(card.licence);
    options.push(
      baseOption(
        `library:${card.id}`,
        'libraries',
        card.name,
        `${card.does} Source: ${card.source}. Licence: ${card.licence}.`,
        `Use when ${card.useWhen.replace(/\.$/, '').toLowerCase()}.`,
        [`does: ${card.does}`, `cost: ${card.cost}`],
        firstDesign,
        'legacy-taste-card',
        {
          provenance: 'migrated-legacy',
          preview: { ...NONE_PREVIEW },
          rights: {
            status: licenceUnknown ? 'unknown' : 'clear',
            licence: card.licence,
            allowedUse: licenceUnknown ? 'Internal inspiration only until the author confirms rights.' : 'Declared by the card licence field.',
            exportable: !licenceUnknown,
          },
          appliesTo: [card.useWhen],
          accessibility: 'No accessibility rule is attached to this card yet; verify before migration.',
          performance: performanceFor(/high/i.test(card.cost) ? 'high' : /medium/i.test(card.cost) ? 'medium' : 'low', card.cost, 'Remove the card if it harms performance or accessibility.'),
          implementation: `Use ${card.name}: ${card.does} Removal path: turn the card off.`,
          verification: 'Migration requires a product-archetype preview, confirmed rights, accessibility note and verification check.',
          distinctTrait: `${card.name}: ${card.does}`,
          nearestNeighbor: { id: 'unassigned', difference: 'Legacy card is disconnected; no nearest-neighbor comparison yet.' },
        },
      ),
    );
  }

  return options;
}

/** Legacy raw records that Slice 2 has not replaced: palettes, reference text fixtures, components and imagery. */
export function buildLegacyRemainderOptions(): DesignOption[] {
  const keep = new Set<CategoryId>(['palettes', 'references', 'components', 'imagery']);
  return buildLegacyBundledOptions().filter((option) => keep.has(option.category));
}

/** Current records after Slice 3: Slice 2 canonical options + 200 image-backed references + legacy raw remainder. */
export function buildAllCurrentOptions(): DesignOption[] {
  return [...buildSlice2Options(), ...buildPaletteOptions(), ...buildReferenceOptions(), ...buildSlice6Options(), ...buildLegacyRemainderOptions()];
}

/** Backward-compatible name for the current truth list. */
export function buildCurrentOptions(): DesignOption[] {
  return buildAllCurrentOptions();
}
