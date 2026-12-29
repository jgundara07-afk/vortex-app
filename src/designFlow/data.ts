// Design flow excellence: real-image aesthetic worlds, real imagery options and category choices.
// Every image here comes from REAL_REFERENCES (public/references-real Met CC0 or public/library
// inspiration-only screenshots). No procedural image is used on a card that claims to be real.
import { REAL_REFERENCES } from '../designLibrary/referenceReal.generated.ts';
import type { RealReferenceRecord } from '../designLibrary/referenceTiers.ts';
import type { PaletteColors } from '../designLibrary/slice4Palettes.ts';

export interface Facets {
  mood: string;
  era: string;
  medium: string;
  colorFamily: string;
  density: 'airy' | 'balanced' | 'dense';
  motionFeeling: string;
  productFit: string;
}

export interface AestheticCard {
  id: string;
  name: string;
  feeling: string;
  sourceFamily: string;
  referenceId: string;
  image: string;
  thumb: string;
  imageWidth: number;
  imageHeight: number;
  rightsTier: 'exportable' | 'inspiration-only';
  /** Two reference lanes: software/interface evidence, or art/material inspiration. */
  lane: 'design' | 'inspiration';
  /** The trait role this card lends. Never palette for the base role. */
  traitRole: string;
  licence: string;
  sourceName: string;
  sourceUrl: string;
  traitToAdapt: string;
  traitsNotToCopy: string[];
  /** Colours recorded from the real image pixels, in ground/ink/soft/accent/line order. */
  imagePalette: string[];
  baseColors: PaletteColors;
  canonicalOptionId: string;
  texture: string;
  fontFamily: string;
  radius: number;
  borderWidth: number;
  imageryId: string;
  facets: Facets;
  keywords: string[];
}

export interface ImageryOption {
  id: string;
  name: string;
  description: string;
  traitNote: string;
  usage: string;
  image: string;
  fullImage: string;
  referenceId: string;
  rightsTier: 'exportable';
  licence: string;
  sourceName: string;
  sourceUrl: string;
}

const REF_BY_ID = new Map(REAL_REFERENCES.map((record) => [record.id, record]));

function ref(id: string): RealReferenceRecord {
  const record = REF_BY_ID.get(id);
  if (!record) throw new Error(`Unknown reference ${id}`);
  return record;
}

interface CardSeed {
  id: string;
  name: string;
  feeling: string;
  sourceFamily: string;
  referenceId: string;
  traitToAdapt: string;
  colors: PaletteColors;
  canonicalOptionId: string;
  texture: string;
  fontFamily: string;
  radius: number;
  borderWidth: number;
  imageryId?: string;
  feat: Facets;
  keywords: string[];
}

const SEEDS: CardSeed[] = [
  {
    id: 'world:silver-portrait',
    name: 'Soft Silver Portrait',
    feeling: 'Quiet studio light and warm grain, so your app feels calm and human.',
    sourceFamily: 'Photography',
    referenceId: 'real:met:nadar-theophile-gautier',
    traitToAdapt: 'One subject holds the page with quiet margins and soft directional light.',
    colors: { ground: '#E9DCC8', surface: '#FBF6EC', ink: '#3B2E26', soft: '#6B584A', accent: '#9A5B34', line: '#CDBBA3' },
    canonicalOptionId: 'aesthetics:luxury-serif',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Fraunces', Georgia, serif",
    radius: 10,
    borderWidth: 1,
    feat: { mood: 'calm', era: '1800s', medium: 'photography', colorFamily: 'warm neutral', density: 'airy', motionFeeling: 'slow', productFit: 'journal, portfolio' },
    keywords: ['calm', 'quiet', 'evening', 'music', 'library', 'warm', 'portrait'],
  },
  {
    id: 'world:vintage-trade-card',
    name: 'Painted Trade Card',
    feeling: 'Sunny collectible colour that makes browsing feel like a small treat.',
    sourceFamily: 'Printed card',
    referenceId: 'real:met:allen-ginter-girls-series-card',
    imageryId: 'imagery:real:tiffany-favrile-vase',
    traitToAdapt: 'A small framed plate with a clear border and one flat colour story.',
    colors: { ground: '#F2E3C9', surface: '#FFF8E8', ink: '#43301F', soft: '#7A5C3E', accent: '#B5532C', line: '#D9C3A1' },
    canonicalOptionId: 'aesthetics:folk-craft',
    texture: '/textures/halftone.png',
    fontFamily: "'Instrument Sans', system-ui, sans-serif",
    radius: 12,
    borderWidth: 2,
    feat: { mood: 'playful', era: '1880s', medium: 'print', colorFamily: 'sunny warm', density: 'balanced', motionFeeling: 'springy', productFit: 'shop, collection' },
    keywords: ['fun', 'playful', 'shop', 'collection', 'cards', 'bright', 'friendly'],
  },
  {
    id: 'world:bold-shape-poster',
    name: 'Bold Shape Poster',
    feeling: 'Flat colour and strong diagonals that make every screen a statement.',
    sourceFamily: 'Poster',
    referenceId: 'real:met:popova-geometric-pattern-design',
    traitToAdapt: 'Two strong flat colours, one diagonal rhythm and big simple shapes.',
    colors: { ground: '#F6EDE2', surface: '#FFFFFF', ink: '#2E2648', soft: '#5C5478', accent: '#3F55A0', line: '#D8CCD8' },
    canonicalOptionId: 'aesthetics:swiss-grid',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    radius: 4,
    borderWidth: 2,
    feat: { mood: 'bold', era: '1920s', medium: 'poster', colorFamily: 'cobalt', density: 'balanced', motionFeeling: 'snappy', productFit: 'studio, gallery' },
    keywords: ['bold', 'poster', 'statement', 'modern', 'loud', 'graphic'],
  },
  {
    id: 'world:woven-pattern-cloth',
    name: 'Woven Pattern Cloth',
    feeling: 'Warm repeat pattern that wraps the whole app in craft.',
    sourceFamily: 'Textile',
    referenceId: 'real:met:hanging-simulated-silk-textile',
    traitToAdapt: 'One repeating motif used as a quiet border and surface texture.',
    colors: { ground: '#6E3418', surface: '#8A4A22', ink: '#FFF1DC', soft: '#F1D2AE', accent: '#F0B45A', line: '#B77A45' },
    canonicalOptionId: 'aesthetics:folk-craft',
    texture: '/textures/fabric.png',
    fontFamily: "'Fraunces', Georgia, serif",
    radius: 14,
    borderWidth: 1,
    feat: { mood: 'warm', era: '1500s', medium: 'textile', colorFamily: 'rust', density: 'balanced', motionFeeling: 'soft', productFit: 'music, archive' },
    keywords: ['warm', 'craft', 'texture', 'woven', 'music', 'rich'],
  },
  {
    id: 'world:armored-game-world',
    name: 'Lacquered Armor Plates',
    feeling: 'Hard dark plates and warm gold lacing, so the app feels like a gathered treasure.',
    sourceFamily: 'Armor and craft',
    referenceId: 'real:met:do-maru-armor',
    traitToAdapt: 'Layered plates and hard edges as a frame for collected items, not a colour source.',
    colors: { ground: '#1E1C1B', surface: '#2B2623', ink: '#F2E9DA', soft: '#C9B99F', accent: '#D08A3C', line: '#5B4A3B' },
    canonicalOptionId: 'aesthetics:pixel-arcade',
    texture: '/textures/brushed-metal.png',
    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
    radius: 4,
    borderWidth: 2,
    feat: { mood: 'bold', era: '1550s', medium: 'armor', colorFamily: 'dark bronze', density: 'dense', motionFeeling: 'stepped', productFit: 'collection, shop, music' },
    keywords: ['collection', 'craft', 'night', 'dark', 'music', 'treasure'],
  },
  {
    id: 'world:carved-wood-hardware',
    name: 'Carved Wood Hardware',
    feeling: 'Warm wood and solid joins that make the app feel built to last.',
    sourceFamily: 'Furniture and craft',
    referenceId: 'real:met:pabst-cabinet',
    traitToAdapt: 'Warm timber tones with clean joinery and one carved focal detail.',
    colors: { ground: '#F0E6D8', surface: '#FFF9EE', ink: '#3A2413', soft: '#6D4A2A', accent: '#9A5A1C', line: '#D2BFA6' },
    canonicalOptionId: 'aesthetics:nordic-wood',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Instrument Sans', system-ui, sans-serif",
    radius: 8,
    borderWidth: 1,
    feat: { mood: 'calm', era: '1870s', medium: 'hardware', colorFamily: 'walnut', density: 'balanced', motionFeeling: 'tactile', productFit: 'workshop, studio, library' },
    keywords: ['craft', 'wood', 'warm', 'tool', 'workshop', 'library', 'calm'],
  },
  {
    id: 'world:starlit-landscape',
    name: 'Starlit Landscape',
    feeling: 'A wide quiet night sky that gives the app room to breathe.',
    sourceFamily: 'Nature',
    referenceId: 'real:met:cross-landscape-with-stars',
    traitToAdapt: 'A wide quiet horizon with small bright points and soft washes.',
    colors: { ground: '#16213A', surface: '#1F2E4D', ink: '#F3F1E4', soft: '#BFC8D9', accent: '#E9C46A', line: '#3D4E70' },
    canonicalOptionId: 'aesthetics:space-observatory',
    texture: '/textures/dither.png',
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    radius: 12,
    borderWidth: 1,
    feat: { mood: 'calm', era: '1900s', medium: 'nature', colorFamily: 'night blue', density: 'airy', motionFeeling: 'slow', productFit: 'music, library, evening' },
    keywords: ['galaxy', 'calm', 'evening', 'night', 'music', 'stars', 'library', 'quiet'],
  },
  {
    id: 'world:stained-glass-glow',
    name: 'Stained Glass Glow',
    feeling: 'Jewel colour behind dark lead, so key moments feel luminous.',
    sourceFamily: 'Architecture',
    referenceId: 'real:met:cottier-stained-glass-window',
    traitToAdapt: 'Dark leading around saturated jewel panels; light one panel at a time.',
    colors: { ground: '#10151C', surface: '#1A2430', ink: '#F5EFE0', soft: '#C8D3DC', accent: '#E0A23C', line: '#3B4A5C' },
    canonicalOptionId: 'aesthetics:museum-wall',
    texture: '/textures/stone.png',
    fontFamily: "'Fraunces', Georgia, serif",
    radius: 10,
    borderWidth: 2,
    feat: { mood: 'bold', era: '1870s', medium: 'architecture', colorFamily: 'jewel', density: 'balanced', motionFeeling: 'glow', productFit: 'music, gallery, showcase' },
    keywords: ['galaxy', 'glow', 'night', 'music', 'beautiful', 'evening', 'atmospheric'],
  },
  {
    id: 'world:gilded-bookbinding',
    name: 'Gilded Bookbinding',
    feeling: 'Leather and gold lines that make the app feel like a treasured volume.',
    sourceFamily: 'Book',
    referenceId: 'real:met:quran-bookbinding-17c',
    traitToAdapt: 'A gold rule frame around a deep leather field with one centred motif.',
    colors: { ground: '#2B241D', surface: '#3A3026', ink: '#F6E8CC', soft: '#D4BE96', accent: '#D6A94E', line: '#6B5942' },
    canonicalOptionId: 'aesthetics:dark-academia',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Fraunces', Georgia, serif",
    radius: 8,
    borderWidth: 2,
    feat: { mood: 'quiet', era: '1600s', medium: 'book', colorFamily: 'gold on leather', density: 'balanced', motionFeeling: 'slow', productFit: 'library, reading, archive' },
    keywords: ['library', 'book', 'calm', 'evening', 'classic', 'music', 'collect'],
  },
  {
    id: 'world:iridescent-glass',
    name: 'Iridescent Glass',
    feeling: 'Soft oil-slick shimmer that makes simple surfaces feel precious.',
    sourceFamily: 'Object craft',
    referenceId: 'real:met:tiffany-favrile-vase',
    traitToAdapt: 'A smooth curved surface with a slow shift of muted colour.',
    colors: { ground: '#EEF0F1', surface: '#FFFFFF', ink: '#2A3138', soft: '#5D6873', accent: '#4C707E', line: '#CBD3D8' },
    canonicalOptionId: 'aesthetics:glass-orbit',
    texture: '/textures/brushed-metal.png',
    fontFamily: "'Instrument Sans', system-ui, sans-serif",
    radius: 18,
    borderWidth: 1,
    feat: { mood: 'calm', era: '1890s', medium: 'object', colorFamily: 'pearl grey', density: 'airy', motionFeeling: 'smooth', productFit: 'music, player, wellness' },
    keywords: ['calm', 'music', 'smooth', 'premium', 'evening', 'soft'],
  },
  {
    id: 'world:stage-costume',
    name: 'Stage Costume',
    feeling: 'Dramatic silhouette and rich teal that give the app a sense of occasion.',
    sourceFamily: 'Fashion',
    referenceId: 'real:met:worth-fancy-dress-costume',
    traitToAdapt: 'One dramatic focal silhouette against a calm field, with a rich jewel accent.',
    colors: { ground: '#EDE9E2', surface: '#FFFFFF', ink: '#24333A', soft: '#50646D', accent: '#2C7E90', line: '#C8C2B8' },
    canonicalOptionId: 'aesthetics:opera-stage',
    texture: '/textures/fabric.png',
    fontFamily: "'Fraunces', Georgia, serif",
    radius: 8,
    borderWidth: 1,
    feat: { mood: 'elegant', era: '1870s', medium: 'fashion', colorFamily: 'teal', density: 'airy', motionFeeling: 'dramatic', productFit: 'events, portfolio, music' },
    keywords: ['elegant', 'occasion', 'dramatic', 'music', 'showcase', 'evening'],
  },
  {
    id: 'world:hand-tinted-warrior',
    name: 'Hand-Tinted Story',
    feeling: 'Hand-coloured photo warmth that makes stories feel personal.',
    sourceFamily: 'Photography',
    referenceId: 'real:met:suzuki-actor-samurai-armor',
    traitToAdapt: 'A hand-tinted palette with soft edges and one storytelling figure.',
    colors: { ground: '#E8DAC2', surface: '#FBF2E1', ink: '#3D2B23', soft: '#725346', accent: '#A6503C', line: '#C9B497' },
    canonicalOptionId: 'aesthetics:vintage-map',
    texture: '/textures/halftone.png',
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    radius: 8,
    borderWidth: 1,
    feat: { mood: 'nostalgic', era: '1870s', medium: 'hand-tinted photograph', colorFamily: 'sepia rose', density: 'balanced', motionFeeling: 'gentle', productFit: 'stories, history, music' },
    keywords: ['story', 'nostalgic', 'warm', 'history', 'music', 'personal'],
  },
  {
    id: 'world:soft-notebook-pages',
    imageryId: 'imagery:real:cross-landscape-with-stars',
    name: 'Soft Notebook Pages',
    feeling: 'Paper-white pages and calm structure, so nothing feels heavy.',
    sourceFamily: 'Software',
    referenceId: 'real:legacy:notion',
    traitToAdapt: 'A quiet white page with one accent colour and generous line spacing.',
    colors: { ground: '#F7F5F0', surface: '#FFFFFF', ink: '#23211D', soft: '#615D55', accent: '#8A3A5C', line: '#DED9CE' },
    canonicalOptionId: 'aesthetics:calm-booking',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Instrument Sans', system-ui, sans-serif",
    radius: 12,
    borderWidth: 1,
    feat: { mood: 'calm', era: '2020s', medium: 'software', colorFamily: 'paper white', density: 'airy', motionFeeling: 'soft', productFit: 'notes, library, planner' },
    keywords: ['calm', 'simple', 'library', 'music', 'evening', 'note', 'clean'],
  },
  {
    id: 'world:dark-precision-console',
    imageryId: 'imagery:real:popova-geometric-pattern-design',
    name: 'Dark Precision Console',
    feeling: 'Quiet dark surface and tight type, so work feels fast and exact.',
    sourceFamily: 'Software',
    referenceId: 'real:legacy:linear',
    traitToAdapt: 'Near-black panels with one cool accent and compact type for fast scanning.',
    colors: { ground: '#101116', surface: '#191B22', ink: '#F2F3F5', soft: '#B4B8C4', accent: '#7C88E8', line: '#333744' },
    canonicalOptionId: 'aesthetics:finance-terminal',
    texture: '/textures/scanlines.png',
    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
    radius: 6,
    borderWidth: 1,
    feat: { mood: 'focused', era: '2020s', medium: 'software', colorFamily: 'ink black', density: 'dense', motionFeeling: 'snappy', productFit: 'tool, dashboard, music' },
    keywords: ['fast', 'dark', 'tool', 'music', 'library', 'pro', 'evening'],
  },
  {
    id: 'world:studio-instrument-desk',
    imageryId: 'imagery:real:tiffany-favrile-vase',
    name: 'Product Store Grid',
    feeling: 'A bright store page grid with clear rows, so browsing many items feels quick.',
    sourceFamily: 'Software',
    referenceId: 'real:legacy:native-instruments',
    traitToAdapt: 'A clean product grid with strong thumbnails, clear rows and plain labels.',
    colors: { ground: '#17181B', surface: '#212328', ink: '#F1F0EC', soft: '#B9B7B0', accent: '#E07A3A', line: '#3A3D45' },
    canonicalOptionId: 'aesthetics:analog-synth',
    texture: '/textures/brushed-metal.png',
    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
    radius: 6,
    borderWidth: 1,
    feat: { mood: 'focused', era: '2020s', medium: 'software', colorFamily: 'charcoal orange', density: 'dense', motionFeeling: 'tactile', productFit: 'music, audio, store' },
    keywords: ['music', 'library', 'audio', 'sound', 'store', 'shop', 'player', 'galaxy', 'evening'],
  },
  {
    id: 'world:open-workbench',
    imageryId: 'imagery:real:pabst-cabinet',
    name: 'Open Workbench',
    feeling: 'Honest plain and practical, so anyone can see how it works.',
    sourceFamily: 'Software',
    referenceId: 'real:legacy:github',
    traitToAdapt: 'Plain white panels with thin dividers and one clear green action colour.',
    colors: { ground: '#F6F8FA', surface: '#FFFFFF', ink: '#1F2328', soft: '#59636E', accent: '#1A7F37', line: '#D0D7DE' },
    canonicalOptionId: 'aesthetics:swiss-grid',
    texture: '/textures/paper-grain.png',
    fontFamily: "'Instrument Sans', system-ui, sans-serif",
    radius: 8,
    borderWidth: 1,
    feat: { mood: 'plain', era: '2020s', medium: 'software', colorFamily: 'cool white', density: 'balanced', motionFeeling: 'instant', productFit: 'tool, library, community' },
    keywords: ['simple', 'tool', 'library', 'music', 'open', 'practical'],
  },
];

export const AESTHETIC_CARDS: AestheticCard[] = SEEDS.map((seed) => {
  const record = ref(seed.referenceId);
  return {
    id: seed.id,
    name: seed.name,
    feeling: seed.feeling,
    sourceFamily: seed.sourceFamily,
    lane: seed.sourceFamily === 'Software' ? 'design' : 'inspiration',
    traitRole: seed.sourceFamily === 'Software'
      ? (seed.id === 'world:studio-instrument-desk' ? 'layout, catalog grid and browsing density' : seed.id === 'world:dark-precision-console' ? 'compact panels, navigation and fast scanning' : seed.id === 'world:open-workbench' ? 'plain rows, dividers and one clear action' : 'quiet page layout, spacing and one accent')
      : (seed.feat.medium === 'poster' ? 'composition, shape and brush energy' : seed.feat.medium === 'textile' ? 'texture, pattern and material feel' : seed.feat.medium === 'armor' ? 'shape, edges and material mood' : seed.feat.medium === 'architecture' ? 'composition, light and material mood' : 'brushwork, texture, composition and mood'),
    referenceId: record.id,
    image: record.image,
    thumb: record.thumb,
    imageWidth: record.width,
    imageHeight: record.height,
    rightsTier: record.tier === 'exportable' ? 'exportable' : 'inspiration-only',
    licence: record.licence,
    sourceName: record.sourceName,
    sourceUrl: record.sourceUrl,
    traitToAdapt: seed.traitToAdapt,
    traitsNotToCopy: record.doNot,
    imagePalette: [record.palette.ground, record.palette.ink, record.palette.soft, record.palette.accent, record.palette.line],
    baseColors: seed.colors,
    canonicalOptionId: seed.canonicalOptionId,
    texture: seed.texture,
    fontFamily: seed.fontFamily,
    radius: seed.radius,
    borderWidth: seed.borderWidth,
    imageryId: seed.imageryId ?? `imagery:real:${record.id.split(':').pop()}`,
    facets: seed.feat,
    keywords: seed.keywords,
  };
});

/** Plain why line tied to the user's own words. No generic "matches your vibe". */
export function whyForAesthetic(card: AestheticCard, signal: string): string {
  const words: string[] = signal.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const hit = card.keywords.find((word) => words.includes(word));
  const role = card.traitRole;
  if (card.lane === 'design') {
    return hit
      ? `Because you mentioned "${hit}": ${role} only, not colours or mood.`
      : `Closest match for ${role} (gap: domain fit). No colours or mood taken.`;
  }
  return hit
    ? `Because you mentioned "${hit}": ${role} only. Not interface evidence, and its palette is not forced.`
    : `Closest match for ${role} (gap: subject fit). Style traits only, not layout or palette.`;
}

/** Design references are software/interface evidence; inspiration references are art and material. */
export function designReferences(): AestheticCard[] { return AESTHETIC_CARDS.filter((card) => card.lane === 'design'); }
export function inspirationReferences(): AestheticCard[] { return AESTHETIC_CARDS.filter((card) => card.lane === 'inspiration'); }

export function aestheticById(id: string): AestheticCard {
  return AESTHETIC_CARDS.find((card) => card.id === id) ?? AESTHETIC_CARDS[0];
}

export interface AestheticFilter {
  family?: string;
  mood?: string;
  era?: string;
  medium?: string;
  colorFamily?: string;
  density?: string;
  motionFeeling?: string;
  productFit?: string;
  query?: string;
}

export function filterAesthetics(filters: AestheticFilter): AestheticCard[] {
  const query = (filters.query ?? '').trim().toLowerCase();
  return AESTHETIC_CARDS.filter((card) => {
    if (filters.family && card.sourceFamily !== filters.family) return false;
    if (filters.mood && card.facets.mood !== filters.mood) return false;
    if (filters.era && card.facets.era !== filters.era) return false;
    if (filters.medium && card.facets.medium !== filters.medium) return false;
    if (filters.colorFamily && card.facets.colorFamily !== filters.colorFamily) return false;
    if (filters.density && card.facets.density !== filters.density) return false;
    if (filters.motionFeeling && card.facets.motionFeeling !== filters.motionFeeling) return false;
    if (filters.productFit && card.facets.productFit !== filters.productFit) return false;
    if (!query) return true;
    const hay = `${card.name} ${card.feeling} ${card.sourceFamily} ${card.facets.mood} ${card.facets.era} ${card.facets.medium} ${card.facets.colorFamily} ${card.facets.motionFeeling} ${card.facets.productFit}`.toLowerCase();
    return query.split(/\s+/).every((word) => hay.includes(word));
  });
}

export function filterFacets(): Record<keyof Omit<AestheticFilter, 'query'>, string[]> {
  const pick = (get: (card: AestheticCard) => string) => [...new Set(AESTHETIC_CARDS.map(get))];
  return {
    family: pick((card) => card.sourceFamily),
    mood: pick((card) => card.facets.mood),
    era: pick((card) => card.facets.era),
    medium: pick((card) => card.facets.medium),
    colorFamily: pick((card) => card.facets.colorFamily),
    density: pick((card) => card.facets.density),
    motionFeeling: pick((card) => card.facets.motionFeeling),
    productFit: pick((card) => card.facets.productFit),
  };
}

/** Plain-English recommendation from the user's own words. No look signal = diverse starter order. */
export function recommendAesthetics(signal: string): { ordered: AestheticCard[]; recommendedId: string; why: string } {
  const words: string[] = signal.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const scored = AESTHETIC_CARDS.map((card, index) => {
    let score = 0;
    for (const word of new Set(words)) if (card.keywords.includes(word)) score += 1;
    return { card, score, index };
  });
  const max = Math.max(...scored.map((item) => item.score));
  if (max === 0) {
    const starterIds = ['world:soft-notebook-pages', 'world:starlit-landscape', 'world:bold-shape-poster', 'world:armored-game-world', 'world:woven-pattern-cloth', 'world:stage-costume'];
    const ordered = [
      ...starterIds.map((id) => aestheticById(id)),
      ...AESTHETIC_CARDS.filter((card) => !starterIds.includes(card.id)),
    ];
    return { ordered, recommendedId: ordered[0].id, why: 'A calm first choice. Six references are shown first so you can pick by sight.' };
  }
  const sorted = [...scored].sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.card);
  const best = sorted.find((card) => card.lane === 'inspiration') ?? sorted[0];
  const hit = best.keywords.find((word) => words.includes(word)) ?? '';
  return { ordered: sorted, recommendedId: best.id, why: `Recommended for "${hit}". Closest starting point for style traits only; colors are an optional template.` };
}

/* ---------- imagery options: real licensed assets, not procedural SVGs ---------- */

const IMAGERY_SEEDS: Array<{ slug: string; name: string; description: string; traitNote: string; usage: string }> = [
  { slug: 'nadar-theophile-gautier', name: 'Silver portrait plate', description: 'One quiet photographic portrait held inside a calm margin.', traitNote: 'Use one real photo as the hero. Never invent a second face.', usage: 'Album art and empty-state hero' },
  { slug: 'allen-ginter-girls-series-card', name: 'Printed trade card', description: 'A framed colour print with a clear border and flat colour.', traitNote: 'Frame the picture like a collectible card; keep the frame thin.', usage: 'Cover tiles and cards' },
  { slug: 'popova-geometric-pattern-design', name: 'Bold geometric shapes', description: 'Large flat shapes in two strong colours with diagonal energy.', traitNote: 'Use as cover pattern; keep text off busy intersections.', usage: 'Cover art and headers' },
  { slug: 'hanging-simulated-silk-textile', name: 'Woven repeat pattern', description: 'A warm repeat motif used at the edge of a surface.', traitNote: 'Repeat only at low contrast behind content.', usage: 'Background band and section edges' },
  { slug: 'do-maru-armor', name: 'Lacquered object plate', description: 'A dark hard-edged object photographed straight on.', traitNote: 'One object on a plain field as collectible art.', usage: 'Reward and collection art' },
  { slug: 'pabst-cabinet', name: 'Carved wood detail', description: 'Warm timber with one carved focal detail.', traitNote: 'Show a real material close-up instead of an icon.', usage: 'Feature and workshop art' },
  { slug: 'cross-landscape-with-stars', name: 'Watercolour night wash', description: 'A wide soft wash of night sky with small bright points.', traitNote: 'Keep the horizon low so text stays clear above it.', usage: 'Header art and listening screen' },
  { slug: 'cottier-stained-glass-window', name: 'Leaded stained glass', description: 'Jewel colour panels held by dark lead lines.', traitNote: 'Light one panel at a time and keep ink contrast high.', usage: 'Feature panels and dividers' },
  { slug: 'quran-bookbinding-17c', name: 'Gilded leather tooling', description: 'A gold rule frame on deep leather around one centred motif.', traitNote: 'Use as a thin frame, never behind small text.', usage: 'Card frames and book covers' },
  { slug: 'tiffany-favrile-vase', name: 'Iridescent glass still', description: 'A smooth curved object with a slow shift of muted colour.', traitNote: 'One soft object photo on a light field.', usage: 'Player art and product stills' },
  { slug: 'worth-fancy-dress-costume', name: 'Dramatic costume still', description: 'A full figure in rich fabric against a calm studio field.', traitNote: 'Keep one figure as the focus and let the fabric carry colour.', usage: 'Feature and event art' },
  { slug: 'suzuki-actor-samurai-armor', name: 'Hand-tinted figure', description: 'A hand-coloured photographic figure with soft edges.', traitNote: 'Use the warm hand-tinted tones; keep the figure small and clear of text.', usage: 'Story and history art' },
];

export const IMAGERY_OPTIONS: ImageryOption[] = IMAGERY_SEEDS.map((seed) => {
  const record = ref(`real:met:${seed.slug}`);
  return {
    id: `imagery:real:${seed.slug}`,
    name: seed.name,
    description: seed.description,
    traitNote: seed.traitNote,
    usage: seed.usage,
    image: record.thumb,
    fullImage: record.image,
    referenceId: record.id,
    rightsTier: 'exportable',
    licence: record.licence,
    sourceName: record.sourceName,
    sourceUrl: record.sourceUrl,
  };
});

export function imageryById(id: string): ImageryOption {
  return IMAGERY_OPTIONS.find((item) => item.id === id) ?? IMAGERY_OPTIONS[0];
}

/* ---------- category-by-category fine tuning (from the existing design library) ---------- */

export interface CategoryChoice {
  id: string;
  name: string;
  category: string;
  trait: string;
  plainEffect: string;
  tokens: string[];
}

export const FINE_TUNE_CATEGORIES: Array<{ key: string; label: string; libraryCategory: string; question: string }> = [
  { key: 'typography', label: 'Type', libraryCategory: 'typography', question: 'How should the words look?' },
  { key: 'layout', label: 'Layout', libraryCategory: 'layouts', question: 'How should the screen be arranged?' },
  { key: 'components', label: 'Components', libraryCategory: 'components', question: 'How should buttons and fields feel?' },
  { key: 'material', label: 'Material', libraryCategory: 'materials', question: 'What should the surface feel like?' },
  { key: 'effects', label: 'Effects', libraryCategory: 'effects', question: 'How much depth should it have?' },
  { key: 'sound', label: 'Sound feel', libraryCategory: 'sound', question: 'How should it sound?' },
  { key: 'copyVoice', label: 'Copy voice', libraryCategory: 'copyVoices', question: 'How should it talk?' },
  { key: 'accessibility', label: 'Accessibility', libraryCategory: 'accessibility', question: 'What must stay easy for everyone?' },
  { key: 'libraries', label: 'Integrations', libraryCategory: 'libraries', question: 'What should it connect to?' },
];

export const TEXTURE_FILES = ['paper-grain', 'brushed-metal', 'fabric', 'halftone', 'scanlines', 'pixel-tiles', 'stone', 'dither'] as const;

export function textureForChoice(choice: CategoryChoice | undefined): string | null {
  if (!choice) return null;
  const hay = `${choice.id} ${choice.name} ${choice.trait} ${choice.tokens.join(' ')}`.toLowerCase();
  for (const slug of TEXTURE_FILES) if (hay.includes(slug)) return `/textures/${slug}.png`;
  if (/paper|grain|print|editorial/.test(hay)) return '/textures/paper-grain.png';
  if (/metal|steel|brass|industrial/.test(hay)) return '/textures/brushed-metal.png';
  if (/cloth|fabric|weave|canvas/.test(hay)) return '/textures/fabric.png';
  if (/halftone|news|comic/.test(hay)) return '/textures/halftone.png';
  if (/scan|crt|retro/.test(hay)) return '/textures/scanlines.png';
  if (/pixel|tile|8-bit|16-bit/.test(hay)) return '/textures/pixel-tiles.png';
  if (/stone|concrete|brutal/.test(hay)) return '/textures/stone.png';
  if (/dither|noise|grainy/.test(hay)) return '/textures/dither.png';
  return null;
}

/** Plain word check for the five-color preview text. */
export function readableInk(ink: string, on: string): boolean {
  return ink !== on;
}
