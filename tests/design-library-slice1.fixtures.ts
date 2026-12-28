import type { DesignOption } from '../src/designLibrary/index.ts';

/** Complete option used only to prove the schema validator and mutation checks. Not a library record. */
export function validOption(): DesignOption {
  return {
    id: 'aesthetic:test-fixture',
    category: 'aesthetics',
    name: 'Test fixture aesthetic',
    plainEffect: 'A calm test surface with one clear action.',
    whenToUse: 'Use only in schema tests.',
    preview: {
      kind: 'procedural',
      asset: 'renderer:test-fixture:generic-form',
      archetype: 'generic-form',
      alt: 'Test fixture rendered on a generic form archetype.',
    },
    provenance: 'authored',
    rights: {
      status: 'not-applicable',
      licence: 'Authored product rules in this repo',
      allowedUse: 'internal builder instructions',
      exportable: true,
    },
    tokens: ['ground #101014', 'ink #F2F0EA', 'accent #62D6D0'],
    appliesTo: ['generic-form', 'mobile-list-detail'],
    compatibility: {
      aesthetics: ['test-fixture'],
      eras: ['2020s'],
      media: ['software'],
      density: ['balanced'],
      mood: ['calm'],
      productTypes: ['generic-form'],
      platform: ['web', 'desktop'],
      mode: ['dark', 'light'],
      colorfulness: ['muted'],
      geometry: ['soft'],
      texture: ['flat'],
      performanceCost: 'low',
    },
    conflicts: {
      conflictsWith: ['neon-arcade'],
      bans: ['no glass blur'],
      repair: 'Keep the solid panel and drop the conflicting trait.',
    },
    accessibility: 'Text contrast 4.5:1 or better; visible focus ring; 44px targets.',
    performance: { cost: 'low', note: 'No image weight; CSS only.', fallback: 'Static flat surface.' },
    implementation: 'Use the three tokens and the generic form archetype.',
    verification: 'Screenshot at 1440 and 375; check contrast and focus ring.',
    distinctTrait: 'Test fixture only: teal accent on a near-black flat ground.',
    nearestNeighbor: { id: 'aesthetic:other', difference: 'Different palette temperature and geometry.' },
    states: { selected: false, locked: false, rejected: false, banned: false },
  };
}
