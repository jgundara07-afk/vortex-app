import { HARVESTED, type HarvestedCard } from './library.generated.ts';

export type { HarvestedCard };

export const CATEGORIES = ['landing', 'dashboard', 'booking', 'commerce', 'social', 'music', 'game', 'portfolio', 'tool', 'mobile'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  landing: 'Landing',
  dashboard: 'Dashboard',
  booking: 'Booking',
  commerce: 'Commerce',
  social: 'Social',
  music: 'Music',
  game: 'Game',
  portfolio: 'Portfolio',
  tool: 'Tool',
  mobile: 'Mobile',
};

/**
 * A few sites ship a monochrome palette, so the DOM scan finds no accent and falls back.
 * These accents are the site's own public brand colour or its ink colour for true black-and-white brands.
 */
export const ACCENT_OVERRIDES: Record<string, string> = {
  notion: '#111114',
  figma: '#F24E1E',
  bluesky: '#0085FF',
  'are-na': '#111111',
  cosmos: '#111114',
  godly: '#111114',
  'its-nice-that': '#111114',
  'apple-music': '#FA2D48',
  bandlab: '#FF5A1F',
  savee: '#111114',
  zed: '#111114',
  flighty: '#111114',
  patagonia: '#111114',
  headspace: '#F47D31',
};

export const MAX_CARD_BYTES = 400 * 1024;

export const LIBRARY: HarvestedCard[] = HARVESTED.map((card) =>
  ACCENT_OVERRIDES[card.id] ? { ...card, tokens: { ...card.tokens, accent: ACCENT_OVERRIDES[card.id] } } : card,
);

export function libraryCardById(id: string): HarvestedCard | undefined {
  return LIBRARY.find((card) => card.id === id);
}

export function categoryCounts(cards: HarvestedCard[] = LIBRARY): Record<Category, number> {
  const counts = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<Category, number>;
  cards.forEach((card) => {
    if (card.category in counts) counts[card.category as Category] += 1;
  });
  return counts;
}

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}
