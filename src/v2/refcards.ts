import type { ReferenceDef, ReferencePalette } from '../content/references.ts';
import type { ReferenceId } from '../types.ts';
import { tokenFences, type LiveTokens } from '../v3/refs.ts';
import { CATEGORY_LABELS, LIBRARY, type Category, type HarvestedCard } from './library.ts';

/**
 * V2 design reference cards come from the local library (public/library/<id>.jpg + measured tokens).
 * Each card is a real public product page, ranked per idea, and can be picked or mixed by accent.
 * Extra cards can be added at runtime from the optional live supplement (GitHub search on the free lane).
 */
export interface DesignCard {
  id: string;
  name: string;
  category: Category;
  url: string;
  image: string;
  why: string;
  line: string;
  layout: string;
  components: string;
  stack: string;
  tags: string[];
  closeTo: string;
  sources: Array<{ label: string; url: string }>;
  palette: ReferencePalette;
  type: ReferenceDef['type'];
  shape: ReferenceDef['shape'];
  grain: string;
  textureRule: string;
  never: string[];
  tokens: HarvestedCard['tokens'];
  source: 'library' | 'github';
  bytes?: number;
}

const LEGACY_MAP: Record<string, string> = {
  'quiet-paper': 'notion',
  'swiss-grid': 'linear',
  'warm-ledger': 'cash-app',
  'night-instrument': 'raycast',
  'field-console': 'native-instruments',
  'gallery-press': 'siteinspire',
};

export const DEFAULT_CARD_ID = 'raycast';

const NEVER = ['purple-blue gradients', 'glow effects', 'glass blur', 'emoji icons', 'generic three-card SaaS layout', 'a line under every heading'];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function harvestedToCard(card: HarvestedCard): DesignCard {
  const t = card.tokens;
  const category = card.category as Category;
  return {
    id: card.id,
    name: card.name,
    category,
    url: card.url,
    image: card.image,
    why: card.why,
    line: card.why,
    layout: card.layout,
    components: card.components,
    stack: card.stack,
    tags: card.tags,
    closeTo: hostOf(card.url),
    sources: [{ label: card.name, url: card.url }],
    palette: { ground: t.ground, surface: t.surface, ink: t.ink, soft: t.soft, accent: t.accent, line: t.line },
    type: {
      display: `${t.fontDisplay} for headlines`,
      text: `${t.fontText} for text`,
      label: `${t.fontLabel} for small labels`,
      displayPx: t.displayPx,
      titlePx: Math.min(36, Math.max(18, Math.round(t.displayPx * 0.64))),
      bodyPx: t.bodyPx,
      smallPx: Math.max(12, t.bodyPx - 3),
      labelPx: 12,
      phoneDisplayPx: t.phoneDisplayPx,
      phoneBodyPx: t.phoneBodyPx,
    },
    shape: { radius: t.radius, base: t.spacing, margin: 24, sectionGap: 56, fieldGap: 16, buttonHeight: t.buttonHeight },
    grain: 'No extra grain.',
    textureRule: 'Keep surfaces flat and real. No invented texture, gradient or glow.',
    never: NEVER,
    tokens: t,
    source: 'library',
    bytes: card.bytes,
  };
}

export const V2_CARDS: DesignCard[] = LIBRARY.map(harvestedToCard);
export const V2_CARD_IDS: string[] = V2_CARDS.map((card) => card.id);

const EXTRA: DesignCard[] = [];

export function registerExtraCards(cards: DesignCard[]): void {
  EXTRA.length = 0;
  cards.forEach((card) => EXTRA.push(card));
}

export function extraCards(): DesignCard[] {
  return [...EXTRA];
}

export function allCards(): DesignCard[] {
  return [...EXTRA, ...V2_CARDS];
}

export function hasCard(id: string): boolean {
  return V2_CARDS.some((card) => card.id === id) || EXTRA.some((card) => card.id === id);
}

export function cardById(id: string): DesignCard {
  const direct = V2_CARDS.find((card) => card.id === id) ?? EXTRA.find((card) => card.id === id);
  if (direct) return direct;
  const legacy = LEGACY_MAP[id];
  if (legacy) return V2_CARDS.find((card) => card.id === legacy) ?? V2_CARDS[0];
  return V2_CARDS.find((card) => card.id === DEFAULT_CARD_ID) ?? V2_CARDS[0];
}

/** The reused 12-part compiler runs on a valid engine reference; Part 5 and the design check are replaced for v2 cards. */
export function engineIdFor(_id: string): ReferenceId {
  return 'night-instrument';
}

export function resolveCardTokens(cardId: string, accentFrom: string | null = null): LiveTokens {
  const base = cardById(cardId);
  const accent = accentFrom && accentFrom !== base.id ? cardById(accentFrom) : null;
  return {
    referenceId: base.id,
    name: base.name,
    accentFrom: accent ? accent.id : null,
    ground: base.palette.ground,
    surface: base.palette.surface,
    ink: base.palette.ink,
    soft: base.palette.soft,
    accent: accent ? accent.palette.accent : base.palette.accent,
    line: base.palette.line,
    radius: base.shape.radius,
    spacing: base.shape.base,
    buttonHeight: base.shape.buttonHeight,
    displayPx: base.type.displayPx,
    titlePx: base.type.titlePx,
    phoneDisplayPx: base.type.phoneDisplayPx,
    bodyPx: base.type.bodyPx,
    phoneBodyPx: base.type.phoneBodyPx,
    typeDisplay: base.type.display,
    typeText: base.type.text,
    typeLabel: base.type.label,
    grain: base.grain,
    textureRule: base.textureRule,
    never: base.never,
  };
}

export function cardFences(card: DesignCard, tokens: LiveTokens): string[] {
  return [...tokenFences(tokens), ...card.never.map((rule) => `Never: ${rule}.`)];
}

export interface ExternalCardInput {
  id: string;
  name: string;
  url: string;
  category: string;
  why: string;
  stack: string;
  tags: string[];
  image: string;
  languageColor?: string;
  bytes?: number;
}

/** Builds a DesignCard from a live supplement result (GitHub repo on the free lane). */
export function externalCard(input: ExternalCardInput): DesignCard {
  const category = (CATEGORY_KEYS.includes(input.category) ? input.category : 'tool') as Category;
  const accent = input.languageColor || '#A855F7';
  const tokens: HarvestedCard['tokens'] = {
    ground: '#0D1117',
    surface: '#161B22',
    ink: '#F2F0EA',
    soft: '#A7A5AE',
    accent,
    line: '#30363D',
    fontDisplay: 'Repo display type',
    fontText: 'System sans',
    fontLabel: 'IBM Plex Mono',
    displayPx: 40,
    bodyPx: 16,
    phoneDisplayPx: 32,
    phoneBodyPx: 15,
    radius: 6,
    spacing: 4,
    buttonHeight: 40,
  };
  const card = harvestedToCard({
    id: input.id.slice(0, 40),
    name: input.name.slice(0, 60),
    url: input.url,
    category,
    layout: 'Repository landing with README and file preview',
    components: 'Repo header, README, file list, sidebar',
    stack: input.stack || 'GitHub',
    why: input.why,
    tags: input.tags,
    image: input.image,
    bytes: input.bytes ?? 0,
    harvestedAt: new Date().toISOString().slice(0, 10),
    tokens,
  });
  card.source = 'github';
  card.closeTo = hostOf(input.url);
  return card;
}

const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS);

export { CATEGORY_LABELS };
