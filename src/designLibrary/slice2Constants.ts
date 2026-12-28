// Shared Slice 2 constants. Built from Vortex rules. No model lane ran.

export const SLICE2_ARCHETYPE = 'calm-booking';

/** Same fixed content for every preview in this slice, on the named calm-booking archetype. */
export const SLICE2_ARCHETYPE_CONTENT = {
  brand: 'Chair & Comb',
  service: 'Beard trim',
  time: '2:30 PM',
  price: '$35',
  action: 'Book now',
} as const;

export const SLICE2_CATEGORIES = [
  'aesthetics',
  'typography',
  'layouts',
  'materials',
  'motion',
  'effects',
  'sound',
  'copyVoices',
  'accessibility',
  'libraries',
] as const;

export type Slice2Category = (typeof SLICE2_CATEGORIES)[number];

export const SLICE2_COUNTS: Record<Slice2Category, number> = {
  aesthetics: 50,
  typography: 40,
  layouts: 30,
  materials: 40,
  motion: 35,
  effects: 30,
  sound: 15,
  copyVoices: 12,
  accessibility: 12,
  libraries: 25,
};
