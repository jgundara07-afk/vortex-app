// Recovered legacy software references: 71 public web/app screenshots (64 at 1200px+ width,
// 7 narrow reported separately). They are the MAIN suggestions in the design flow and are
// inspiration only: never exported as project assets, and compiled with exportable: false.
import { REAL_REFERENCES } from '../designLibrary/referenceReal.generated.ts';

export type SoftwareShape = 'music' | 'notes' | 'design' | 'developer tool' | 'dashboard' | 'shop' | 'booking' | 'finance' | 'social' | 'gaming' | 'writing' | 'travel' | 'fitness' | 'wellness';

export interface SoftwareReference {
  id: string;
  referenceId: string;
  slug: string;
  name: string;
  company: string;
  screenType: string;
  lane: 'design';
  laneLabel: string;
  rightsTier: 'inspiration-only';
  exportable: false;
  licence: string;
  image: string;
  thumb: string;
  width: number;
  height: number;
  meetsWidthStandard: boolean;
  widthLabel: string;
  traitRole: string;
  traitScope: string[];
  layoutShape: string;
  componentShape: string;
  typeFeel: string;
  material: string;
  copyVoice: string;
  shapes: SoftwareShape[];
  screens: string[];
  moods: string[];
  density: 'airy' | 'balanced' | 'dense';
  motionFeeling: string;
  keywords: string[];
}

type Group = {
  shapes: SoftwareShape[];
  screens: string[];
  moods: string[];
  density: 'airy' | 'balanced' | 'dense';
  motion: string;
  trait: string;
  scope: string[];
  slugs: string[];
};

const GROUPS: Group[] = [
  {
    shapes: ['music'], screens: ['music library', 'player', 'catalogue'], moods: ['calm', 'rich', 'focused'], density: 'balanced', motion: 'smooth',
    trait: 'layout and player placement', scope: ['layout', 'navigation', 'density', 'components', 'motion feel'],
    slugs: ['apple-music', 'deezer', 'soundcloud', 'bandlab', 'audius', 'splice', 'ableton', 'native-instruments'],
  },
  {
    shapes: ['design'], screens: ['gallery', 'editor', 'landing page', 'feed'], moods: ['bold', 'bright', 'calm'], density: 'balanced', motion: 'soft',
    trait: 'gallery grid and curation', scope: ['layout', 'navigation', 'density', 'components'],
    slugs: ['figma', 'framer', 'savee', 'dribbble', 'onepagelove', 'are-na', 'cosmos', 'godly', 'its-nice-that', 'pinterest'],
  },
  {
    shapes: ['developer tool', 'dashboard', 'notes'], screens: ['dashboard', 'command palette', 'editor', 'issue list', 'landing page'], moods: ['focused', 'dark', 'calm'], density: 'dense', motion: 'snappy',
    trait: 'tool panels and density', scope: ['layout', 'navigation', 'density', 'components', 'interaction', 'motion feel'],
    slugs: ['vercel', 'raycast', 'notion', 'posthog', 'plausible', 'metabase', 'supabase', 'retool', 'mixpanel', 'airtable', 'github', 'obsidian', 'vscode', 'zed', 'opencode', 'freebuff', 'linear'],
  },
  {
    shapes: ['shop'], screens: ['store grid', 'product page', 'landing page', 'checkout'], moods: ['warm', 'bold', 'bright'], density: 'balanced', motion: 'steady',
    trait: 'product grid and checkout', scope: ['layout', 'navigation', 'density', 'components'],
    slugs: ['shopify', 'gumroad', 'patagonia', 'allbirds', 'gymshark', 'glossier', 'bigcommerce'],
  },
  {
    shapes: ['booking'], screens: ['booking flow', 'landing page'], moods: ['calm', 'plain', 'warm'], density: 'airy', motion: 'soft',
    trait: 'booking flow and forms', scope: ['layout', 'navigation', 'density', 'components', 'interaction'],
    slugs: ['cal', 'calendly', 'fresha', 'booksy', 'mindbody', 'resy', 'square-appointments'],
  },
  {
    shapes: ['finance'], screens: ['pricing', 'dashboard', 'landing page'], moods: ['bold', 'focused', 'plain'], density: 'balanced', motion: 'snappy',
    trait: 'pricing cards and actions', scope: ['layout', 'density', 'components'],
    slugs: ['stripe', 'ramp', 'wise', 'cash-app'],
  },
  {
    shapes: ['social', 'gaming', 'writing'], screens: ['feed', 'chat', 'store grid', 'landing page'], moods: ['loud', 'playful', 'dark'], density: 'balanced', motion: 'springy',
    trait: 'feed layout and navigation', scope: ['layout', 'navigation', 'density', 'components', 'interaction'],
    slugs: ['bluesky', 'substack', 'discord', 'mastodon', 'tumblr', 'linkedin', 'steam', 'itch', 'playstation', 'roblox', 'riot', 'gog', 'xbox'],
  },
  {
    shapes: ['travel', 'fitness', 'wellness'], screens: ['mobile app', 'landing page'], moods: ['calm', 'bold', 'warm'], density: 'balanced', motion: 'smooth',
    trait: 'mobile cards and focus', scope: ['layout', 'navigation', 'components', 'motion feel'],
    slugs: ['flighty', 'airbnb', 'uber', 'strava', 'headspace'],
  },
];

const GROUP_BY_SLUG = new Map<string, Group>();
for (const group of GROUPS) for (const slug of group.slugs) GROUP_BY_SLUG.set(slug, group);

const SHAPE_WORDS: Array<[RegExp, SoftwareShape]> = [
  [/galaxy|music|album|track|playlist|song|audio|sound|listen|player|library|evening/i, 'music'],
  [/note|notebook|document|wiki|knowledge/i, 'notes'],
  [/design|portfolio|art|gallery|moodboard|inspiration|creator/i, 'design'],
  [/code|developer|terminal|git|editor|agent|dev|api/i, 'developer tool'],
  [/dashboard|analytic|chart|data|stat|metric|ops/i, 'dashboard'],
  [/shop|store|product|cart|e-?commerce|checkout|fashion|brand/i, 'shop'],
  [/book|appointment|salon|restaurant|schedule|calendar|reservation|clinic/i, 'booking'],
  [/money|bank|pay|invoice|finance|budget|expense/i, 'finance'],
  [/social|community|chat|feed|post|friend|forum|network/i, 'social'],
  [/game|gaming|play|quest|xbox|playstation|steam/i, 'gaming'],
  [/write|blog|newsletter|essay|story|journal/i, 'writing'],
  [/travel|trip|flight|hotel|ride|map/i, 'travel'],
  [/fitness|run|workout|gym|health/i, 'fitness'],
  [/meditat|calm|sleep|wellness|mindful/i, 'wellness'],
];

function detectShapes(signal: string): SoftwareShape[] {
  const found = new Set<SoftwareShape>();
  for (const [re, shape] of SHAPE_WORDS) if (re.test(signal)) found.add(shape);
  return [...found];
}

function titleCase(slug: string): string {
  return slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export const SOFTWARE_REFERENCES: SoftwareReference[] = REAL_REFERENCES
  .filter((record) => record.id.startsWith('real:legacy:'))
  .map((record) => {
    const slug = record.id.split(':').pop() ?? record.id;
    const group = GROUP_BY_SLUG.get(slug) ?? GROUPS[2];
    const company = record.sourceName;
    const name = record.name.replace(/\s+web page$/i, '') === company ? `${company} web page` : record.name;
    const wide = (record.width ?? 0) >= 1200;
    const layoutShape = String((record.traits as Record<string, unknown> | undefined)?.layoutShape ?? 'Web page layout');
    const componentShape = String((record.traits as Record<string, unknown> | undefined)?.componentShape ?? 'Cards and buttons');
    const typeFeel = String((record.traits as Record<string, unknown> | undefined)?.typeFeel ?? '');
    const material = String((record.traits as Record<string, unknown> | undefined)?.material ?? '');
    const copyVoice = String((record.traits as Record<string, unknown> | undefined)?.copyVoice ?? '');
    const moodWords = `${name} ${layoutShape} ${group.moods.join(' ')}`.toLowerCase();
    const mood: string[] = [...new Set([
      ...group.moods,
      ...(/dark|night|black/.test(layoutShape.toLowerCase()) ? ['dark'] : []),
      ...(/bold|vibrant|bright/.test(layoutShape.toLowerCase()) ? ['bold'] : []),
      ...(/calm|quiet|gentle|soft/.test(layoutShape.toLowerCase()) ? ['calm'] : []),
      ...(/play|fun|bold/.test(moodWords) && group.shapes.includes('gaming') ? ['playful'] : []),
    ])];
    const screens = [...new Set([...group.screens, /dashboard/.test(layoutShape.toLowerCase()) ? 'dashboard' : '', /hero|landing/.test(layoutShape.toLowerCase()) ? 'landing page' : ''].filter(Boolean))];
    const keywords = [...new Set([
      slug, company.toLowerCase(), record.name.toLowerCase(),
      ...group.shapes, ...screens, ...mood, group.density, group.motion,
      ...layoutShape.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4),
      ...componentShape.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4),
      'software', 'design reference', 'interface',
    ])];
    return {
      id: `software:${slug}`,
      referenceId: record.id,
      slug,
      name,
      company,
      screenType: screens[0] ?? 'web page',
      lane: 'design' as const,
      laneLabel: 'Design reference',
      rightsTier: 'inspiration-only' as const,
      exportable: false as const,
      licence: record.licence,
      image: record.image,
      thumb: record.thumb,
      width: record.width ?? 0,
      height: record.height ?? 0,
      meetsWidthStandard: wide,
      widthLabel: wide ? `Wide screenshot, ${record.width}px` : `Narrow screenshot, ${record.width}px. Below the 1200px standard.`,
      traitRole: group.trait,
      traitScope: group.scope,
      layoutShape,
      componentShape,
      typeFeel,
      material,
      copyVoice,
      shapes: group.shapes,
      screens,
      moods: mood,
      density: group.density,
      motionFeeling: group.motion,
      keywords,
    };
  });

export const STANDARD_SOFTWARE = SOFTWARE_REFERENCES.filter((item) => item.meetsWidthStandard);
export const NARROW_SOFTWARE = SOFTWARE_REFERENCES.filter((item) => !item.meetsWidthStandard);

export function softwareById(id: string): SoftwareReference {
  return SOFTWARE_REFERENCES.find((item) => item.id === id) ?? SOFTWARE_REFERENCES.find((item) => item.slug === 'apple-music') ?? SOFTWARE_REFERENCES[0];
}

/** Inspectable ranking: prompt signals first, then product shape and screen matches, standard width first. */
export function rankSoftware(signal: string, rejected: string[] = []): Array<{ item: SoftwareReference; score: number; hit: string; match: 'direct' | 'closest' }> {
  const words = signal.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const wanted = detectShapes(signal);
  const uniq = [...new Set(words)];
  return SOFTWARE_REFERENCES
    .filter((item) => !rejected.includes(item.id))
    .map((item, index) => {
      let score = 0;
      let hit = '';
      let strongHit = false;
      for (const word of uniq) {
        if (item.keywords.includes(word)) {
          score += 1;
          if (!hit) hit = word;
          if (item.shapes.some((shape) => shape.includes(word) || word.includes(shape.split(' ')[0])) || item.screens.some((screen) => screen.includes(word)) || `${item.name} ${item.company}`.toLowerCase().includes(word)) strongHit = true;
        }
      }
      const shapeHit = wanted.filter((shape) => item.shapes.includes(shape));
      score += shapeHit.length * 2;
      if (shapeHit.length && !strongHit) { strongHit = true; hit = hit || shapeHit[0]; }
      if (item.meetsWidthStandard) score += 0.4;
      return { item, score, index, hit, strongHit };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item, score, hit, strongHit }) => ({ item, score: Number(score.toFixed(2)), hit, match: hit && (strongHit || wanted.length === 0) ? 'direct' : 'closest' }));
}

/** One honest why line tied to the user's signals. Never generic. */
export function softwareWhy(entry: { item: SoftwareReference; hit: string; match: 'direct' | 'closest' }, signal: string): string {
  const item = entry.item;
  if (entry.match === 'direct' && entry.hit) {
    const screen = item.traitRole.replace(' and ', ' with ');
    return `You mentioned "${entry.hit}". ${item.company} is a ${item.screenType} screen, so this one shows how ${screen} can work for your product.`;
  }
  const wanted = detectShapes(signal)[0];
  if (wanted) {
    return `Closest match: ${item.company} is a ${item.screenType} screen, not a ${wanted} app. Its ${item.traitRole} is still useful, and a closer ${wanted} screen should replace it when one is added.`;
  }
  return `Closest match: your idea gives no clear screen signal. ${item.company} is a ${item.screenType} screen whose ${item.traitRole} is still useful to borrow.`;
}

export interface SoftwareFilter {
  query?: string;
  shape?: string;
  screen?: string;
  trait?: string;
  company?: string;
  mood?: string;
  density?: string;
  motionFeeling?: string;
  narrow?: 'all' | 'standard' | 'narrow';
}

export const SOFTWARE_FACETS = {
  shapes: [...new Set(SOFTWARE_REFERENCES.flatMap((item) => item.shapes))].sort(),
  screens: [...new Set(SOFTWARE_REFERENCES.flatMap((item) => item.screens))].sort(),
  companies: [...new Set(SOFTWARE_REFERENCES.map((item) => item.company))].sort(),
  moods: [...new Set(SOFTWARE_REFERENCES.flatMap((item) => item.moods))].sort(),
  densities: ['airy', 'balanced', 'dense'],
  motionFeelings: [...new Set(SOFTWARE_REFERENCES.map((item) => item.motionFeeling))].sort(),
  traits: [...new Set(SOFTWARE_REFERENCES.map((item) => item.traitRole))].sort(),
};

export function filterSoftware(filters: SoftwareFilter, rejected: string[] = []): SoftwareReference[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  return SOFTWARE_REFERENCES.filter((item) => {
    if (rejected.includes(item.id)) return false;
    if (filters.narrow === 'standard' && !item.meetsWidthStandard) return false;
    if (filters.narrow === 'narrow' && item.meetsWidthStandard) return false;
    if (filters.shape && !item.shapes.includes(filters.shape as SoftwareShape)) return false;
    if (filters.screen && !item.screens.includes(filters.screen)) return false;
    if (filters.trait && item.traitRole !== filters.trait) return false;
    if (filters.company && item.company !== filters.company) return false;
    if (filters.mood && !item.moods.includes(filters.mood)) return false;
    if (filters.density && item.density !== filters.density) return false;
    if (filters.motionFeeling && item.motionFeeling !== filters.motionFeeling) return false;
    if (!q) return true;
    const hay = `${item.name} ${item.company} ${item.screenType} ${item.slug} ${item.shapes.join(' ')} ${item.screens.join(' ')} ${item.moods.join(' ')} ${item.density} ${item.motionFeeling} ${item.traitRole} ${item.layoutShape} ${item.componentShape} ${item.typeFeel} ${item.licence}`.toLowerCase();
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
}

/** Sourcing backlog slots for design references the repository still lacks. Never counted as real references. */
export const SOURCING_SLOTS = [
  { id: 'slot:music-library-app', missingType: 'Music library app screen with album grid and queue', trait: 'library density, album grid, player placement and queue interaction', productShape: 'music library', rightsRule: 'Use an owned capture or licensed reference; never export a commercial screenshot as an asset; inspiration only until rights allow more.', supplyPlace: 'Mobbin or similar: add to the library references shelf', countsAsReal: false },
  { id: 'slot:onboarding-flow', missingType: 'Multi-step onboarding and sign-up flow', trait: 'form steps, progress and empty/error states', productShape: 'any account product', rightsRule: 'Licensed or owned screenshots only; inspiration only unless rights say otherwise.', supplyPlace: 'Mobbin or similar: add to the library references shelf', countsAsReal: false },
  { id: 'slot:mobile-native-screens', missingType: 'Native mobile screens at 1200px canvas width', trait: 'tab bar, stacked mobile lists and touch targets', productShape: 'mobile companion app', rightsRule: 'Owned capture or licensed reference; 7 narrow legacy shots stay below standard until replaced.', supplyPlace: 'Mobbin or similar: add to the library references shelf', countsAsReal: false },
] as const;
