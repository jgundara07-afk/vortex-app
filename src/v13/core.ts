// Vortex V13 shared core: answers, readback, recommendations, backend inference,
// full uncompressed PRD plus developer prompt, linter and loop script.
// One engine for the terminal app, slash adapters and `vortex run`.
import { guessCategory, rankLibrary, type RankedCard } from '../v2/rank.ts';
import { CATEGORY_LABELS, LIBRARY, type Category, type HarvestedCard } from '../v2/library.ts';
import { seedTasteProfile, type TasteProfile } from '../v2/taste.ts';
import { resolveCardTokens, type DesignCard } from '../v2/refcards.ts';
import { defaultFontFor, defaultMaterialFor, VISUAL_RUBRIC, type FontChoice } from './board.ts';

export const V13_VERSION = '13.0.0';

export const TOOLS = ['chat', 'claude', 'opencode', 'codex', 'freebuff'] as const;
export type ToolId = (typeof TOOLS)[number];
export const TOOL_LABELS: Record<ToolId, string> = {
  chat: 'Chat',
  claude: 'Claude Code',
  opencode: 'OpenCode',
  codex: 'Codex',
  freebuff: 'Freebuff',
};

export const V13_THEME = {
  ground: '#171126',
  surface: '#211839',
  raised: '#2B2147',
  ink: '#F4F0FF',
  soft: '#A99BC7',
  accent: '#7B2D8E',
  bright: '#A855F7',
  line: '#382E57',
} as const;

/** Section 9 anti-slop block. Goes verbatim into every generated prompt. */
export const ANTI_SLOP =
  'Reference first, named source, adapt not clone identity or logos. Tokens are law: exact hex, type, radius, spacing. One focal point per screen, one accent, hierarchy before decoration. Real content and real data, no placeholders, no invented facts, stats, authors, or users. Plain labels, no technical jargon in front, no dot-separated clutter text, no tiny clutter labels, no ghost attractor copy, no Challenge or What I Built headings. No generic purple-blue gradients, no glassmorphism everywhere, no glow that hurts readability, no emoji icons, no default SaaS cards, no dense settings wall. Every screen has empty, loading, error, success states. Motion has intent, timings, reduced-motion behavior. Mobile 375, tablet 768, desktop 1440, keyboard and accessibility required. Screenshot at 375 and 1440, delta review maximum 3 passes. Acceptance commands and tests required. Loop-end checkpoint, report percentage, blocked, decision needed, then stop and wait.';

export const QUESTIONS = [
  'What do you want to build?',
  'Who is it for?',
  'What are the main things it should do?',
  'What should it look and feel like? Dump anything, links, colors, vibes, examples.',
  'What would make this successful?',
  'What should this absolutely not be?',
  'How technical are you? Beginner, Builder, Pro.',
  'How much time do you want to spend building?',
  'Optional specifics, collapsed inside their sections, not at the bottom.',
] as const;

export type SkillLevel = 'Beginner' | 'Builder' | 'Pro';
export type SectionKey = 'build' | 'who' | 'features' | 'look' | 'success' | 'not';

export const SECTION_SPECIFICS: Record<SectionKey, { label: string; hint: string }> = {
  build: { label: 'Build', hint: 'Platform phone, web, desktop, CLI. Existing repo or files. Deadline.' },
  who: { label: 'Who', hint: 'Accounts needed. Payments needed. Data the app holds.' },
  features: { label: 'Features', hint: 'Must-have, later, never.' },
  look: { label: 'Look', hint: 'Links and examples liked. Colors and fonts loved or hated. Screens imagined. Animation and sound.' },
  success: { label: 'Success', hint: 'Budget or cost limit. Offline. Private. Local. Accessibility. Language.' },
  not: { label: 'Anti-vision', hint: 'Bans. Things it must never become.' },
};

export const TIME_OPTIONS = ['one day', 'one weekend', 'one week', 'no rush'];

export interface V13Answers {
  idea: string;
  who: string;
  features: string;
  look: string;
  success: string;
  not: string;
  skill: SkillLevel;
  time: string;
  specifics: Record<SectionKey, string>;
  pro: { stack: string; context: string; constraints: string };
}

export interface Assumption {
  id: string;
  label: string;
  value: string;
  source: 'answer' | 'default';
}

export interface Clarifying {
  id: string;
  question: string;
  options: Array<{ label: string; value: string }>;
  chosen: string;
}

export interface Readback {
  paragraph: string;
  assumptions: Assumption[];
  clarifying: Clarifying[];
}

export interface Palette {
  id: string;
  name: string;
  why: string;
  accentRule: string;
  tokens: Record<'ground' | 'surface' | 'raised' | 'ink' | 'soft' | 'accent' | 'bright' | 'line', string>;
}

export interface Rec {
  id: string;
  title: string;
  why: string;
  source: string;
  cost: string;
  time: string;
  detail?: string;
}

export interface ScreenSpec {
  name: string;
  primaryAction: string;
  states: string;
  notes: string;
}

export interface Recommendations {
  color: Palette[];
  screens: Array<{ name: string; why: string }>;
  references: RankedCard[];
  inspiration: Rec[];
  buildPieces: Rec[];
  upgrades: Rec[];
}

export interface LensRow {
  agent: string;
  state: 'verified' | 'working' | 'waiting' | 'failed';
  closeness: number;
  note: string;
}

export interface LintCheck {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface LintReport {
  checks: LintCheck[];
  passed: number;
  total: number;
  pass: boolean;
  failed: string[];
}

export interface CompileResult {
  title: string;
  category: Category;
  answers: V13Answers;
  readback: Readback;
  recommendations: Recommendations;
  palette: Palette;
  paletteIndex: number;
  fontName: string;
  materialName: string;
  card: DesignCard;
  accentCard: DesignCard | null;
  design: DesignSpec;
  prdMarkdown: string;
  promptMarkdown: string;
  referencesMarkdown: string;
  lint: LintReport;
  wordCount: number;
  sectionsComplete: number;
  sectionsTotal: number;
  acceptance: string[];
  screens: ScreenSpec[];
  stackName: string;
  loop: LensRow[];
  files: Record<string, string>;
}

export interface DesignSpec {
  ground: string;
  surface: string;
  raised: string;
  ink: string;
  soft: string;
  accent: string;
  bright: string;
  glow: string;
  line: string;
  radius: number;
  radiusControl: number;
  spacing: string;
  fontDisplay: string;
  fontText: string;
  fontLabel: string;
  typeDisplay: number;
  typeTitle: number;
  typeBody: number;
  typeMeta: number;
  sidebar: number;
  header: number;
  player: number;
  contentMax: number;
  cardW: number;
  cardGap: number;
  rowH: number;
  breakpoints: string;
  easing: string;
  contrastInk: string;
  contrastSoft: string;
  referenceName: string;
  referenceUrl: string;
  referenceImage: string;
}

export function emptyAnswers(): V13Answers {
  return {
    idea: '',
    who: '',
    features: '',
    look: '',
    success: '',
    not: '',
    skill: 'Beginner',
    time: 'one day',
    specifics: { build: '', who: '', features: '', look: '', success: '', not: '' },
    pro: { stack: '', context: '', constraints: '' },
  };
}

function normSkill(value: string | undefined): SkillLevel {
  const lower = (value ?? '').toLowerCase();
  if (lower.startsWith('pro')) return 'Pro';
  if (lower.startsWith('build')) return 'Builder';
  return 'Beginner';
}

export interface AnswerOverrides {
  who?: string;
  features?: string;
  look?: string;
  success?: string;
  not?: string;
  skill?: string;
  time?: string;
  pro?: { stack?: string; context?: string; constraints?: string };
}

const WHO_STOP = /^(?:now|later|today|tomorrow|you|me|us|them|everyone|people|free|fun|one day|one weekend)$/i;

function extractWho(text: string): string {
  const matches = [...text.matchAll(/\bfor\s+((?:my|our|a|an|the)?\s*[A-Za-z][A-Za-z0-9&'-]*(?:\s+[A-Za-z0-9&'-]+){0,4})/gi)];
  for (const match of matches) {
    const phrase = match[1].replace(/^(?:my|our|a|an|the)\s+/i, '').trim();
    const words = phrase.split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 5) continue;
    if (WHO_STOP.test(phrase)) continue;
    if (/^(?:now|later|one|windows|youtube|budget|offline|metadata|metrics|beginner)$/i.test(words[0])) continue;
    return phrase;
  }
  return '';
}

function extractLook(text: string): string {
  const match = text.match(/\b(?:look(?:s)? (?:and feel )?like|look and feel|feel like)\s+([^.;]+?)(?=[.;]|$)/i);
  if (!match) return '';
  let phrase = match[1].trim();
  const cut = phrase.search(/,\s*(?:private only|not |no |windows|youtube|budget|offline|metadata|galaxy theme|metrics|custom|beginner|one day|it must|must not)/i);
  if (cut > 0) phrase = phrase.slice(0, cut).trim();
  return phrase.replace(/[,;:]+$/, '').trim().slice(0, 120);
}

function defaultWhoFor(category: Category, idea: string): string {
  if (category === 'music') return 'music lovers who want to own their music';
  if (category === 'booking') return /\bbarber\b/i.test(idea) ? 'a barber shop and its clients' : 'a service business and its clients';
  return 'people who need this build';
}

function defaultFeaturesFor(category: Category, idea: string): string {
  if (category === 'music') {
    const links = /\byoutube\b|\blinks?\b/i.test(idea) ? ' and allowed YouTube links' : ' and allowed links';
    return `import local audio files${links} into owned files, instant stream, playlists, album covers, search and sort, private play and all-time stream metrics, metadata fixing, optional galaxy theme with list primary, settings and backup`;
  }
  if (category === 'booking') return 'show services, book an open slot, confirm the booking, manage or cancel a booking, and see the day list';
  return 'complete the core task from Home to done, save records, search or filter the list, and edit settings';
}

function defaultSuccessFor(category: Category): string {
  if (category === 'music') return 'a beginner can add, play, find and sort loved music in one day, with a budget of 1000 tracks and all data private on this machine';
  if (category === 'booking') return 'a client books a service and time from their phone in under two minutes and the owner sees it on one screen';
  return 'the core task works end to end and every acceptance check passes';
}

function defaultNotFor(category: Category, idea: string): string {
  const lower = idea.toLowerCase();
  const bans: string[] = [];
  if (/\bpiracy\b/.test(lower) || category === 'music') bans.push('piracy');
  if (/\bprivate only\b|\bprivate\b/.test(lower) || category === 'music') bans.push('public sharing');
  if (category === 'music') bans.push('social feed', 'recommendation algorithm');
  if (/\bno ads\b|\bnot ads\b|\bwithout ads\b/.test(lower) || category !== 'music') bans.push('ads');
  if (/\bno tracking\b|\bnot tracking\b|\bwithout tracking\b/.test(lower) || category !== 'music') bans.push('tracking');
  bans.push('fake data');
  return [...new Set(bans)].join(', ');
}

function defaultProblemFor(category: Category): string {
  if (category === 'music') return 'Streaming is rented and local files are scattered across folders. Owners want one private library for the music they own.';
  if (category === 'booking') return 'Bookings happen over text messages and get lost. Clients want a clear slot and owners want one list they can trust.';
  return 'The main task is slow or unclear today. This build gives it one clear path.';
}

function defaultGoalFor(category: Category): string {
  if (category === 'music') return 'A private desktop app that imports owned audio and allowed links, streams instantly, keeps playlists and private stats, and makes metadata easy to fix.';
  if (category === 'booking') return 'A booking page where a client books a service and time in under two minutes and the owner sees one clear list.';
  return 'A working app that completes the main task end to end with clear states and recovery.';
}

/** Builds answers from one idea line plus optional flags. Missing answers stay empty and get labeled defaults later. */
export function answersFromIdea(idea: string, overrides: AnswerOverrides = {}): V13Answers {
  const a = emptyAnswers();
  a.idea = idea.replace(/\s+/g, ' ').trim();
  const text = a.idea;
  const lower = text.toLowerCase();
  a.who = overrides.who?.trim() ?? '';
  if (!a.who) {
    const extracted = extractWho(text);
    a.who = extracted ? `${extracted.charAt(0).toUpperCase()}${extracted.slice(1)}` : '';
  }
  a.features = overrides.features?.trim() ?? '';
  if (!a.features) {
    const part = text.match(/\b(?:must have|features?|should do|main things?)\s*[:-]?\s*([^.;]+)/i);
    if (part) a.features = part[1].trim();
  }
  a.look = overrides.look?.trim() ?? '';
  if (!a.look) a.look = extractLook(text);
  a.success = overrides.success?.trim() ?? '';
  if (!a.success) {
    const done = text.match(/\b(?:done when|success(?:ful)? (?:means|is|when)|so that)\s+([^.;]+)/i);
    if (done) a.success = done[1].trim();
  }
  a.not = overrides.not?.trim() ?? '';
  a.skill = normSkill(overrides.skill ?? (/\bpro\b/i.test(lower) ? 'pro' : /\bbuilder\b/i.test(lower) ? 'builder' : undefined));
  a.time = overrides.time?.trim() || '';
  if (!a.time) {
    if (/\bone day\b|\b1 day\b|\b24 hours?\b/i.test(lower)) a.time = 'one day';
    else if (/\bone weekend\b|\bweekend\b/i.test(lower)) a.time = 'one weekend';
    else if (/\bone week\b|\bweek\b/i.test(lower)) a.time = 'one week';
    else if (/\bno rush\b/i.test(lower)) a.time = 'no rush';
  }
  if (/\bwindows\b/i.test(lower)) a.specifics.build = 'Windows desktop for now';
  else if (/\bdesktop app\b/i.test(lower)) a.specifics.build = 'Desktop app';
  else if (/\bphone app\b|\bios\b|\bandroid\b/i.test(lower)) a.specifics.build = 'Phone app';
  if (/\boffline\b/i.test(lower) && /\bphone\b/i.test(lower)) a.specifics.success = 'offline phone use is a later nice-to-have, not version one';
  if (/\bprivate only\b/i.test(lower)) a.specifics.success = `${a.specifics.success ? `${a.specifics.success}; ` : ''}data stays private on this machine`;
  if (overrides.pro) {
    a.pro = { stack: overrides.pro.stack?.trim() ?? '', context: overrides.pro.context?.trim() ?? '', constraints: overrides.pro.constraints?.trim() ?? '' };
  }
  return a;
}

/** Category with a wrong-category guard. Booking stays booking, music stays music. */
export function categoryOf(answers: V13Answers): Category {
  const text = `${answers.idea} ${answers.features} ${answers.look} ${answers.specifics.features} ${answers.specifics.look} ${answers.pro.context}`.toLowerCase();
  if (/\b(music|song|album|playlist|audio|spotify|soundtrack|mp3|track)\b/.test(text) && !/\b(shop|store|checkout|cart)\b/.test(`${answers.idea} ${answers.features}`.toLowerCase())) return 'music';
  if (/\b(barber|salon|booking|appointment|book a|reservation|schedule)\b/.test(text) && !/\b(shop|store|checkout|cart|product)\b/.test(answers.idea.toLowerCase())) return 'booking';
  return guessCategory(text);
}

export interface RenderContext {
  taste?: TasteProfile | null;
  cards?: HarvestedCard[];
}

function deriveTitle(idea: string, answers: V13Answers, category: Category): string {
  const called = idea.match(/\bcall(?:ed)?\s+([A-Z][\w &-]{1,32})/);
  if (called) return called[1].trim();
  if (category === 'music') return /\b(galaxy|space|stars?|cosmos)\b/i.test(idea) ? 'Galaxy Music Library' : 'Music Library';
  if (category === 'booking') return /\bbarber\b/i.test(idea) ? 'Barber Booking App' : 'Booking App';
  const text = idea.replace(/[.!?].*$/, '').replace(/\s+/g, ' ').trim();
  const cleaned = text
    .replace(/^(?:i\s+(?:want|need|would like)\s+to\s+(?:build|make|create)\s+|(?:please\s+)?(?:build|make|create|design|help me build)\s+(?:me\s+)?)/i, '')
    .replace(/^(?:a|an|the|my|our|private|simple|small)\s+/i, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 5);
  const generic = /^(?:app|site|website|page|tool|thing|project|build|product|platform|service)$/i;
  let title = words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join(' ');
  if (!title || generic.test(title)) title = 'The Build';
  if (title.length > 48) title = title.slice(0, 48).trim();
  // "Private Galaxy Music Library" reads better as "Galaxy Music Library".
  if (title.startsWith('Private ')) title = title.slice(8);
  if (answers.pro.stack && answers.pro.stack.length < 40 && /\bcall(?:ed)?\s+([A-Z][\w &-]{1,32})/.test(idea)) {
    const named = idea.match(/\bcall(?:ed)?\s+([A-Z][\w &-]{1,32})/);
    if (named) title = named[1].trim();
  }
  return title;
}

export function paletteFor(answers: V13Answers, card: DesignCard, category: Category): Palette[] {
  const lookText = `${answers.look} ${answers.specifics.look} ${answers.idea}`.toLowerCase();
  const space = /\b(space|galaxy|star|stars|cosmos|nebula|astronom)/.test(lookText);
  const cardPalette: Palette = {
    id: 'card',
    name: `${card.name} measured`,
    why: `Measured from ${card.name}. Fits the ${CATEGORY_LABELS[category]} category and the ${card.closeTo} shape.`,
    accentRule: `One accent: ${card.tokens.accent}. Use it for the primary action only.`,
    tokens: {
      ground: card.tokens.ground,
      surface: card.tokens.surface,
      raised: card.tokens.surface,
      ink: card.tokens.ink,
      soft: card.tokens.soft,
      accent: card.tokens.accent,
      bright: card.tokens.accent,
      line: card.tokens.line,
    },
  };
  const tyrian: Palette = {
    id: 'tyrian',
    name: 'Muted tyrian dark',
    why: 'Dark calm ground with one tyrian accent. Reads well in low light and keeps long sessions easy on the eyes.',
    accentRule: 'One accent: #7B2D8E. Bright #A855F7 for active state only.',
    tokens: {
      ground: '#171126',
      surface: '#211839',
      raised: '#2B2147',
      ink: '#F4F0FF',
      soft: '#A99BC7',
      accent: '#7B2D8E',
      bright: '#A855F7',
      line: '#382E57',
    },
  };
  const galaxy: Palette = {
    id: 'galaxy',
    name: 'Galaxy night',
    why: 'Muted dark purple ground with a soft lilac glow. Fits the space and galaxy look words in the answers.',
    accentRule: 'One accent: #7B2D8E. Bright #A855F7 for active state only. Glow #C9A7EB for focus ring and orbit pulse only.',
    tokens: {
      ground: '#120E1E',
      surface: '#1B1530',
      raised: '#241B42',
      ink: '#F4F0FF',
      soft: '#A99BC7',
      accent: '#7B2D8E',
      bright: '#A855F7',
      line: '#332A52',
    },
  };
  const slate: Palette = {
    id: 'slate',
    name: 'Night slate',
    why: 'Cool dark slate with a clear blue accent. Fits calm utility tools and dense data screens.',
    accentRule: 'One accent: #4F8DFF. Use it for the primary action only.',
    tokens: {
      ground: '#0F1420',
      surface: '#172033',
      raised: '#1F2B44',
      ink: '#F2F5FF',
      soft: '#A7B3CC',
      accent: '#4F8DFF',
      bright: '#7AA6FF',
      line: '#2C3852',
    },
  };
  const first = space ? galaxy : cardPalette;
  const rest = space ? [galaxy, tyrian, slate] : [cardPalette, tyrian, slate];
  return first.id === cardPalette.id ? rest : [first, ...rest.filter((p) => p.id !== first.id)];
}

export function recommend(answers: V13Answers, ctx: RenderContext = {}): Recommendations {
  const category = categoryOf(answers);
  const raw = `${answers.idea} ${answers.features} ${answers.look} ${answers.specifics.features} ${answers.specifics.look}`;
  const taste = ctx.taste ?? seedTasteProfile();
  const ranked = rankLibrary(raw, [category === 'music' ? 'music' : category === 'booking' ? 'bookings' : 'capture'], ctx.cards ?? LIBRARY, null, taste, null);
  // Wrong-category guard: cards from the idea category come first.
  const inCategory = ranked.filter((entry) => entry.card.category === category);
  const others = ranked.filter((entry) => entry.card.category !== category);
  const references = [...inCategory, ...others];
  const card = cardByIdSafe(references[0]?.card.id ?? 'raycast');
  const palettes = paletteFor(answers, card, category);
  const screens = screensFor(category, answers);
  const inspiration = inspirationFor(category, answers);
  const buildPieces = buildPiecesFor(category);
  const upgrades = upgradesFor(category);
  return {
    color: palettes,
    screens: screens.map((screen) => ({ name: screen.name, why: `${screen.primaryAction}. ${CATEGORY_LABELS[category]} need.` })),
    references,
    inspiration,
    buildPieces,
    upgrades,
  };
}

function cardByIdSafe(id: string): DesignCard {
  const found = LIBRARY.find((card) => card.id === id) ?? LIBRARY[0];
  const resolved = resolveCardTokens(found.id, null);
  return {
    id: found.id,
    name: found.name,
    category: found.category as Category,
    url: found.url,
    image: found.image,
    why: found.why,
    line: found.why,
    layout: found.layout,
    components: found.components,
    stack: found.stack,
    tags: found.tags,
    closeTo: found.category,
    sources: [{ label: found.name, url: found.url }],
    palette: { ground: resolved.ground, surface: resolved.surface, ink: resolved.ink, soft: resolved.soft, accent: resolved.accent, line: resolved.line },
    type: { display: resolved.typeDisplay, text: resolved.typeText, label: resolved.typeLabel, displayPx: resolved.displayPx, titlePx: resolved.titlePx, phoneDisplayPx: resolved.phoneDisplayPx, bodyPx: resolved.bodyPx, phoneBodyPx: resolved.phoneBodyPx },
    shape: { radius: resolved.radius, base: resolved.spacing, buttonHeight: resolved.buttonHeight },
    grain: resolved.grain,
    textureRule: resolved.textureRule,
    never: resolved.never,
    tokens: found.tokens,
    source: 'library',
    bytes: found.bytes,
  } as unknown as DesignCard;
}

function screensFor(category: Category, answers: V13Answers): ScreenSpec[] {
  const extra = /playlist/.test(answers.features.toLowerCase()) ? ['Playlist'] : [];
  void extra;
  if (category === 'music') {
    return [
      { name: 'Add Music', primaryAction: 'Add files or an allowed link to the library', states: 'empty shows drop zone and link field, loading shows import progress with count, error names the failed file and reason, success shows added count and dedupe count', notes: 'Legal confirm before any link import' },
      { name: 'List Library', primaryAction: 'Open a track or album', states: 'empty action Add Music, loading skeleton rows, error names missing folder, success shows tracks', notes: 'Search and sort, virtualized list' },
      { name: 'Galaxy Theme', primaryAction: 'Return to list view', states: 'empty hidden behind list, loading draws star canvas, error falls back to list, success shows clusters', notes: 'Optional visual view, never the main view' },
      { name: 'Album', primaryAction: 'Play album', states: 'empty action Add Music, loading cover placeholder, error names missing cover, success shows tracklist', notes: 'Cover scale and track rows' },
      { name: 'Playlist', primaryAction: 'Play playlist', states: 'empty action Create playlist, loading skeleton, error names failed add, success shows tracks', notes: 'Create, rename, add, remove' },
      { name: 'Search', primaryAction: 'Play the selected result', states: 'empty shows recent items, loading shows inline spinner, error shows retry, success shows results', notes: 'Shortcut / focuses search' },
      { name: 'Now Playing', primaryAction: 'Play or pause', states: 'empty action Pick a track, loading waits for audio, error names unreadable file, success shows queue', notes: 'Player bar stays visible' },
      { name: 'Stats', primaryAction: 'Return to library', states: 'empty shows zero plays, loading skeleton, error keeps last saved numbers, success shows all-time streams', notes: 'Private to this machine only' },
      { name: 'Settings', primaryAction: 'Save changes', states: 'empty shows defaults, loading saves, error names invalid folder, success confirms saved', notes: 'Library folder, backup export, offline later' },
      { name: 'Metadata Editor', primaryAction: 'Save fixed metadata', states: 'empty action Pick a track, loading probes tags, error names unreadable tag, success shows saved tags', notes: 'Auto above 90 confidence, review below' },
    ];
  }
  if (category === 'booking') {
    return [
      { name: 'Home', primaryAction: 'Start a booking', states: 'empty shows next open slot, loading skeleton, error names closed days, success shows next step', notes: 'One clear Book button' },
      { name: 'Services', primaryAction: 'Pick a service', states: 'empty shows service list, loading skeleton, error keeps saved list, success highlights pick', notes: 'Name, duration, price' },
      { name: 'Book', primaryAction: 'Pick a date and time', states: 'empty shows open slots, loading checks slots, error names taken slot, success shows summary', notes: 'One slot at a time' },
      { name: 'Confirm', primaryAction: 'Confirm booking', states: 'empty asks for name and phone, loading creates booking, error names the failed field, success shows reference', notes: 'Deposit shown when needed' },
      { name: 'Manage Booking', primaryAction: 'Reschedule or cancel', states: 'empty asks for booking reference, loading checks it, error names expired reference, success shows updated booking', notes: 'Cancel path never hidden' },
    ];
  }
  if (category === 'commerce') {
    return [
      { name: 'Storefront', primaryAction: 'Open a product', states: 'empty action Add product, loading skeleton, error retry, success shows products', notes: 'One featured product' },
      { name: 'Product', primaryAction: 'Add to cart', states: 'empty action Back to store, loading skeleton, error names sold out, success shows cart count', notes: 'Price and stock clear' },
      { name: 'Cart', primaryAction: 'Checkout', states: 'empty action Back to store, loading updates totals, error names invalid quantity, success shows order', notes: 'Line items and total' },
      { name: 'Checkout', primaryAction: 'Pay', states: 'empty shows empty cart, loading processes payment, error names declined card, success shows receipt', notes: 'Clear refund rule' },
      { name: 'Orders', primaryAction: 'Open an order', states: 'empty shows no orders, loading skeleton, error retry, success shows order detail', notes: 'Status in plain words' },
    ];
  }
  if (category === 'dashboard') {
    return [
      { name: 'Overview', primaryAction: 'Open the list behind a number', states: 'empty action Add first record, loading skeleton, error names source, success shows numbers', notes: 'One focal number' },
      { name: 'Records', primaryAction: 'Open a record', states: 'empty action Add record, loading skeleton, error retry, success shows table', notes: 'Search and sort' },
      { name: 'Record Detail', primaryAction: 'Save changes', states: 'empty action Back to records, loading skeleton, error names field, success confirms save', notes: 'Edit with clear save' },
      { name: 'Settings', primaryAction: 'Save changes', states: 'empty shows defaults, loading saves, error names field, success confirms saved', notes: 'Export and backup' },
    ];
  }
  return [
    { name: 'Home', primaryAction: 'Start the main task', states: 'empty shows one clear action, loading skeleton, error names problem and recovery, success shows result', notes: 'One focal point' },
    { name: 'Main Flow', primaryAction: 'Complete the main task', states: 'empty action Start, loading progress, error names cause, success shows done', notes: 'Core journey in one path' },
    { name: 'History', primaryAction: 'Open a saved item', states: 'empty shows no items yet, loading skeleton, error retry, success shows list', notes: 'Newest first' },
    { name: 'Settings', primaryAction: 'Save changes', states: 'empty shows defaults, loading saves, error names field, success confirms saved', notes: 'Backup and export' },
  ];
}

function inspirationFor(category: Category, answers: V13Answers): Rec[] {
  const look = `${answers.look} ${answers.specifics.look} ${answers.idea}`.toLowerCase();
  const out: Rec[] = [];
  if (/\b(space|galaxy|star|stars|cosmos|astronom)/.test(look)) {
    out.push({ id: 'astronomy', title: 'Astronomy plates and star atlases', why: 'Dark star fields with thin labels give the galaxy theme a real source.', source: 'Vortex mood list', cost: 'Free', time: '10 min' });
  }
  if (category === 'music') {
    out.push({ id: 'record-shelf', title: 'Record shelf and liner notes', why: 'Crate order, cover grids and sleeve notes fit a library you own.', source: 'Vortex mood list', cost: 'Free', time: '10 min' });
  }
  if (category === 'booking') {
    out.push({ id: 'appointment-card', title: 'Printed appointment cards', why: 'Clear time, name and chair on one card keeps booking calm.', source: 'Vortex mood list', cost: 'Free', time: '5 min' });
  }
  out.push({ id: 'gallery-wall', title: 'Gallery wall spacing', why: 'Even spacing and one focal piece give the main screen breathing room.', source: 'Vortex mood list', cost: 'Free', time: '5 min' });
  return out.slice(0, 4);
}

function buildPiecesFor(category: Category): Rec[] {
  if (category === 'music') {
    return [
      { id: 'tauri', title: 'Tauri desktop shell', why: 'Small Windows desktop app with a native file dialog.', source: 'tauri.app', cost: 'Free', time: '1 h', detail: 'Tauri 2 with the React and TypeScript template.' },
      { id: 'react', title: 'React and TypeScript', why: 'Screens as components with typed data.', source: 'react.dev', cost: 'Free', time: 'included', detail: 'React 18, Vite, TypeScript 5.' },
      { id: 'sqlite', title: 'SQLite local database', why: 'Track and playlist data stays on this machine and survives restart.', source: 'sqlite.org', cost: 'Free', time: '1 h', detail: 'better-sqlite3 or the Tauri SQL plugin.' },
      { id: 'ffmpeg', title: 'ffmpeg and yt-dlp', why: 'Probe audio tags and save allowed links as owned files.', source: 'ffmpeg.org, yt-dlp GitHub', cost: 'Free', time: '1 h', detail: 'Run as sidecar binaries. Check the site terms before import.' },
      { id: 'musicbrainz', title: 'MusicBrainz and Cover Art Archive', why: 'Fill missing tags and album covers with confidence scores.', source: 'musicbrainz.org, coverartarchive.org', cost: 'Free', time: '1 h', detail: 'Public APIs, one request per second.' },
      { id: 'zustand', title: 'Zustand and TanStack Query', why: 'Player state and library data stay separate and simple.', source: 'zustand-demo.pmnd.rs, tanstack.com/query', cost: 'Free', time: '30 min', detail: 'Small stores, cached queries.' },
    ];
  }
  if (category === 'booking') {
    return [
      { id: 'next', title: 'Next.js and TypeScript', why: 'Pages and booking routes in one typed project.', source: 'nextjs.org', cost: 'Free tier', time: '1 h', detail: 'Next.js 15 with the App Router.' },
      { id: 'prisma', title: 'Prisma with SQLite', why: 'Bookings and services stored with a typed schema.', source: 'prisma.io', cost: 'Free', time: '1 h', detail: 'SQLite file for one chair, switch to Postgres later.' },
      { id: 'stripe', title: 'Stripe Checkout', why: 'Optional deposits with a real receipt page.', source: 'stripe.com', cost: 'Fee per payment', time: '1 h', detail: 'Skip when the owner takes payment in person.' },
      { id: 'zod', title: 'Zod validation', why: 'Bad booking times get a plain error, never a crash.', source: 'zod.dev', cost: 'Free', time: '30 min', detail: 'Shared form and server schemas.' },
      { id: 'tailwind', title: 'Tailwind CSS', why: 'Design tokens map one to one to classes.', source: 'tailwindcss.com', cost: 'Free', time: 'included', detail: 'Token classes only, no one-off colours.' },
    ];
  }
  return [
    { id: 'react', title: 'React and TypeScript', why: 'Screens as components with typed data.', source: 'react.dev', cost: 'Free', time: 'included' },
    { id: 'vite', title: 'Vite build', why: 'Fast local build and a static output folder.', source: 'vite.dev', cost: 'Free', time: 'included' },
    { id: 'zod', title: 'Zod validation', why: 'Stored records are checked on load.', source: 'zod.dev', cost: 'Free', time: '30 min' },
    { id: 'vitest', title: 'Vitest', why: 'Small tests for the core rules.', source: 'vitest.dev', cost: 'Free', time: '30 min' },
  ];
}

function upgradesFor(category: Category): Rec[] {
  if (category === 'music') {
    return [
      { id: 'dupe', title: 'Duplicate finder', why: 'Finds the same song imported twice before it clutters the library.', source: 'Vortex recommendation', cost: 'Free', time: '1 h' },
      { id: 'waveform', title: 'Waveform seek bar', why: 'Shows where you are in a long track at a glance.', source: 'Vortex recommendation', cost: 'Free', time: '1 h' },
      { id: 'smart', title: 'Smart playlists', why: 'Builds a list from rules such as most played this month.', source: 'Vortex recommendation', cost: 'Free', time: '1.5 h' },
    ];
  }
  if (category === 'booking') {
    return [
      { id: 'reminder', title: 'Reminder before the appointment', why: 'Cuts no-shows with one plain message.', source: 'Vortex recommendation', cost: 'Free to low', time: '1 h' },
      { id: 'calendar', title: 'Add to calendar file', why: 'The client keeps the appointment in their own calendar.', source: 'Vortex recommendation', cost: 'Free', time: '30 min' },
      { id: 'deposit', title: 'Optional deposit', why: 'Holds the slot when the owner asks for one.', source: 'Vortex recommendation', cost: 'Fee per payment', time: '1 h' },
    ];
  }
  return [
    { id: 'export', title: 'Backup export', why: 'One file the user owns and can restore.', source: 'Vortex recommendation', cost: 'Free', time: '45 min' },
    { id: 'shortcuts', title: 'Keyboard shortcuts', why: 'Faster daily use for repeat visits.', source: 'Vortex recommendation', cost: 'Free', time: '30 min' },
  ];
}

export interface ReadbackExtras {
  answers: V13Answers;
  skippedLook?: boolean;
}

export function readbackFor(answers: V13Answers): Readback {
  const category = categoryOf(answers);
  const label = CATEGORY_LABELS[category];
  const name = deriveTitle(answers.idea, answers, category);
  const assumptions: Assumption[] = [];
  const add = (id: string, labelText: string, value: string, source: 'answer' | 'default') => assumptions.push({ id, label: labelText, value, source });
  add('name', 'Name', name, 'answer');
  add('idea', 'Build', answers.idea || `A ${label.toLowerCase()} app`, answers.idea ? 'answer' : 'default');
  add('who', 'Who it is for', answers.who || defaultWhoFor(category, answers.idea), answers.who ? 'answer' : 'default');
  add('features', 'Main things it should do', answers.features || defaultFeaturesFor(category, answers.idea), answers.features ? 'answer' : 'default');
  add('look', 'Look and feel', answers.look || `Dark ${label.toLowerCase()} screen using the recommended ${label.toLowerCase()} reference`, answers.look ? 'answer' : 'default');
  add('success', 'What success means', answers.success || defaultSuccessFor(category), answers.success ? 'answer' : 'default');
  add('not', 'What it must not be', answers.not || defaultNotFor(category, answers.idea), answers.not ? 'answer' : 'default');
  add('skill', 'Skill level', answers.skill, 'answer');
  add('time', 'Time budget', answers.time || 'one day', answers.time ? 'answer' : 'default');
  add('platform', 'Platform', answers.specifics.build || defaultPlatform(category), answers.specifics.build ? 'answer' : 'default');
  add('stack', 'Stack', answers.pro.stack || defaultStackName(category), answers.pro.stack ? 'answer' : 'default');

  const paragraph = [
    `You want ${name}: ${answers.idea || `a ${label.toLowerCase()} build`}.`,
    `It is for ${answers.who || 'the main user described above'}.`,
    `The main things it should do: ${answers.features || `run the core ${label.toLowerCase()} task end to end`}.`,
    answers.look ? `Look and feel: ${answers.look}.` : `You did not state the look, so Vortex assumes a dark ${label.toLowerCase()} screen.`,
    `Success: ${answers.success || 'the core task works and the acceptance checks pass'}.`,
    `It must not be: ${answers.not || 'ads, tracking, fake data or public sharing'}.`,
    `Skill: ${answers.skill}. Time: ${answers.time || 'one day'}.`,
  ].join(' ');

  const clarifying: Clarifying[] = [];
  const lower = `${answers.idea} ${answers.features} ${answers.look} ${answers.not}`.toLowerCase();
  if (!answers.look.trim()) {
    clarifying.push({
      id: 'look',
      question: 'You did not describe the look. Use a dark screen with the recommended reference?',
      options: [
        { label: `Yes, dark and use ${label.toLowerCase()} references`, value: `dark ${label.toLowerCase()} with recommended reference` },
        { label: 'Yes, dark and plain', value: 'dark plain' },
        { label: 'I will describe my own look', value: '' },
      ],
      chosen: `dark ${label.toLowerCase()} with recommended reference`,
    });
  }
  if (!answers.who.trim()) {
    clarifying.push({
      id: 'who',
      question: 'Who opens this first? We will build for the main person you name.',
      options: [
        { label: 'Just me, private use', value: 'just me, private use' },
        { label: 'A small team', value: 'a small team' },
        { label: 'Public visitors', value: 'public visitors' },
      ],
      chosen: 'just me, private use',
    });
  }
  const positive = `${answers.idea} ${answers.features} ${answers.look} ${answers.success}`.toLowerCase();
  const hasPrivate = /\bprivate\b/.test(lower);
  const hasShare = /\bpublic\b|\bshare with everyone\b|\beveryone\b/.test(positive);
  if (hasPrivate && hasShare) {
    clarifying.push({
      id: 'private-conflict',
      question: 'You said private only and also public. Which one wins?',
      options: [
        { label: 'Private only', value: 'private only' },
        { label: 'Public sharing allowed', value: 'public sharing allowed' },
      ],
      chosen: 'private only',
    });
  }
  if (/\bpay\b|\bpayments?\b|\bdeposit\b/.test(lower) && /\bfree forever\b/.test(lower)) {
    clarifying.push({
      id: 'payment-conflict',
      question: 'You said free forever and also payments. Should payments be skipped in version one?',
      options: [
        { label: 'Skip payments in version one', value: 'skip payments in version one' },
        { label: 'Keep payments', value: 'keep payments' },
      ],
      chosen: 'skip payments in version one',
    });
  }
  return { paragraph, assumptions, clarifying: clarifying.slice(0, 3) };
}

function defaultPlatform(category: Category): string {
  if (category === 'music') return 'Windows desktop app';
  return 'Web app that works at 1440 and 375';
}

function defaultStackName(category: Category): string {
  if (category === 'music') return 'Tauri, React, TypeScript, Tailwind, Zustand, TanStack Query, SQLite';
  if (category === 'booking') return 'Next.js, React, TypeScript, Tailwind, Prisma, SQLite, Zod';
  return 'React, TypeScript, Vite, Tailwind, Zod';
}

export interface CompileOptions {
  paletteIndex?: number;
  cardId?: string;
  accentCardId?: string | null;
  tool?: ToolId;
  picks?: { screens?: string[]; upgrades?: string[]; inspiration?: string[] };
  taste?: TasteProfile | null;
  fontId?: string;
  materialId?: string;
}

function tokensFor(category: Category, answers: V13Answers, palette: Palette, card: DesignCard, font: FontChoice): DesignSpec {
  const look = `${answers.look} ${answers.specifics.look} ${answers.idea}`.toLowerCase();
  const space = /\b(space|galaxy|star|stars|cosmos|astronom)/.test(look);
  const galaxy = space || palette.id === 'galaxy';
  const t = galaxy
    ? { ground: '#120E1E', surface: '#1B1530', raised: '#241B42', ink: '#F4F0FF', soft: '#A99BC7', accent: '#7B2D8E', bright: '#A855F7', glow: '#C9A7EB', line: '#332A52' }
    : {
        ground: palette.tokens.ground,
        surface: palette.tokens.surface,
        raised: palette.tokens.raised,
        ink: palette.tokens.ink,
        soft: palette.tokens.soft,
        accent: palette.tokens.accent,
        bright: palette.tokens.bright,
        glow: palette.tokens.bright,
        line: palette.tokens.line,
      };
  const cd = card.tokens;
  if (category === 'music') {
    return {
      ...t,
      radius: 12,
      radiusControl: 8,
      spacing: '4, 8, 12, 16, 24, 32',
      fontDisplay: font.display,
      fontText: font.text,
      fontLabel: font.label,
      typeDisplay: 32,
      typeTitle: 20,
      typeBody: 14,
      typeMeta: 12,
      sidebar: 240,
      header: 56,
      player: 88,
      contentMax: 1280,
      cardW: 180,
      cardGap: 16,
      rowH: 56,
      breakpoints: '375, 768, 1440',
      easing: 'cubic-bezier(.2,.8,.2,1)',
      contrastInk: '16.8:1 on ground',
      contrastSoft: '7.4:1 on ground',
      referenceName: card.name,
      referenceUrl: card.url,
      referenceImage: `public${card.image}`,
    };
  }
  if (category === 'booking') {
    return {
      ...t,
      radius: 12,
      radiusControl: 8,
      spacing: '4, 8, 12, 16, 24, 32',
      fontDisplay: font.display,
      fontText: font.text,
      fontLabel: font.label,
      typeDisplay: 32,
      typeTitle: 22,
      typeBody: 15,
      typeMeta: 12,
      sidebar: 0,
      header: 64,
      player: 0,
      contentMax: 1120,
      cardW: 220,
      cardGap: 16,
      rowH: 56,
      breakpoints: '375, 768, 1440',
      easing: 'cubic-bezier(.2,.8,.2,1)',
      contrastInk: '16.8:1 on ground',
      contrastSoft: '7.4:1 on ground',
      referenceName: card.name,
      referenceUrl: card.url,
      referenceImage: `public${card.image}`,
    };
  }
  return {
    ...t,
    radius: cd.radius && cd.radius > 0 ? cd.radius : 10,
    radiusControl: cd.radius && cd.radius > 0 ? Math.min(cd.radius, 8) : 8,
    spacing: '4, 8, 12, 16, 24, 32',
    fontDisplay: font.display,
    fontText: font.text,
    fontLabel: font.label,
    typeDisplay: cd.displayPx || 36,
    typeTitle: 22,
    typeBody: cd.bodyPx || 15,
    typeMeta: 12,
    sidebar: 240,
    header: 60,
    player: 0,
    contentMax: 1280,
    cardW: 260,
    cardGap: 16,
    rowH: 56,
    breakpoints: '375, 768, 1440',
    easing: 'cubic-bezier(.2,.8,.2,1)',
    contrastInk: 'above 12:1 on ground',
    contrastSoft: 'above 7:1 on ground',
    referenceName: card.name,
    referenceUrl: card.url,
    referenceImage: `public${card.image}`,
  };
}

function schemaFor(category: Category): string {
  if (category === 'music') {
    return [
      '- SQLite tables: tracks (id, title, artist, album_id, duration_ms, file_path, file_hash, art_path, added_at), artists (id, name), albums (id, title, artist_id, cover_path, year), playlists (id, name, created_at), playlist_tracks (playlist_id, track_id, position), plays (id, track_id, played_at, seconds), imports (id, source, status, added_at, error).',
      '- Dedupe rule: tracks.file_hash is unique. A second import of the same file or link warns and skips.',
      '- Relationship: albums have many tracks, playlists have many tracks through playlist_tracks, tracks have many plays.',
      '- Migration and backup: schema_version in a meta table. Backup exports one JSON file plus the music folder path list. Import rolls back on any failed row.',
    ].join('\n');
  }
  if (category === 'booking') {
    return [
      '- SQLite tables: services (id, name, minutes, price_cents, active), availability (id, weekday, start_time, end_time, slot_minutes), bookings (id, service_id, starts_at, client_name, client_phone, status, reference, deposit_cents, created_at), reminders (id, booking_id, send_at, sent_at).',
      '- Dedupe rule: one active booking per slot. The database has a unique index on starts_at where status is booked.',
      '- Relationship: bookings belong to one service. Reminders belong to one booking.',
      '- Migration and backup: schema_version in a meta table. Backup exports bookings and services as one JSON file. Import rolls back on any failed row.',
    ].join('\n');
  }
  return [
    '- Tables: records (id, title, detail, status, created_at, updated_at), settings (key, value), schema_meta (version).',
    '- Dedupe rule: records.title plus records.created_at day must be unique; a duplicate shows a plain warning.',
    '- Relationship: settings are one key per row. Records stand alone in version one.',
    '- Migration and backup: schema_meta.version gates upgrades. Backup exports one JSON file. Import rolls back on any failed row.',
  ].join('\n');
}

function edgeCasesFor(category: Category): string {
  if (category === 'music') {
    return [
      '1. Duplicate import: the same file hash is skipped with one plain line and the count stays correct.',
      '2. Corrupt or unreadable audio file: the file is skipped and named in the import error list; the rest of the import finishes.',
      '3. Missing metadata: title falls back to the file name, artist reads Unknown artist, confidence drops below 90 and the Metadata Editor flags it for review.',
      '4. Offline: the library, search, playlists and playback work with no network. Online metadata lookup shows a plain offline note.',
      '5. Empty library: List Library shows one action, Add Music.',
      '6. Legal boundary for link import: a confirm screen names the source and requires an explicit yes; no means nothing is downloaded, and the refusal path returns to Add Music.',
      '7. Permission denied on the music folder: Settings names the folder and the exact recovery step.',
      '8. Failed import midway: the import rolls back and the library count is unchanged.',
    ].join('\n');
  }
  if (category === 'booking') {
    return [
      '1. Double booking: the second request on the same slot fails with a plain message and a fresh slot list.',
      '2. Slot held while the client fills the form: the confirm step rechecks the slot and names the new options.',
      '3. Missing contact field: the field keeps its value and the error names the exact field.',
      '4. Payment declined: the booking stays pending and the page offers retry or pay in person when the owner allows it.',
      '5. Offline: the owner view keeps the last loaded day and shows a plain reconnect note; no booking is confirmed offline.',
      '6. Empty service list: Services shows one action to add the first service.',
      '7. Permission denied on admin: the owner screen asks for the owner code again and never leaks booking data.',
    ].join('\n');
  }
  return [
    '1. Duplicate submit: the second save is ignored and the first result stays.',
    '2. Empty input: the form keeps its place and names the missing field in plain words.',
    '3. Long text: text wraps inside its card and never pushes the layout sideways.',
    '4. Offline or failed save: a plain message names what was not saved and offers retry; no data is lost silently.',
    '5. Corrupt stored data: the app falls back to an empty state with one recovery line.',
    '6. Permission denied: the screen names the missing permission and the exact next step.',
  ].join('\n');
}

function acceptanceFor(category: Category, answers: V13Answers): string[] {
  void answers;
  if (category === 'music') {
    return [
      'Import 10 local audio files and the allowed link fixture into the library. The library shows 11 tracks, or 10 when the link fixture matches one file; the result is visible and the count matches the database.',
      'Import one duplicate file again. Dedupe skips it and a plain message says it was already in the library.',
      'Play a track, queue a second, shuffle and seek. The player bar shows title, position and queue count, and audio plays.',
      'Create a playlist, add two tracks, reorder them and remove one. The playlist persists after restart.',
      'Search with / and type a track name. Results update on every keystroke over a 1000 track fixture in under 100ms.',
      'Sort by title, artist or date added. The order updates and stays after restart.',
      'Fix one track title and cover in the Metadata Editor, save, and confirm the change after restart. Tracks with confidence below 90 show a review mark.',
      'Play a track twice, open Stats, and confirm all-time streams and total time match. Restart and confirm the numbers persist.',
      'Resize to 375, 768 and 1440. No sideways scroll and every control keeps a visible 2px focus ring.',
      `Run npm run typecheck, npm test and npm run build for the desktop shell. Each exits 0. Screenshots at 1440 and 375 are saved to ./screenshots/.`,
    ];
  }
  if (category === 'booking') {
    return [
      'Load the service list from the fixture. Services shows three services with name, duration and price.',
      'Pick a service, pick an open slot and confirm a booking. The booking reference appears and the slot disappears from the open list.',
      'Request the same slot twice. The second request gets a plain taken message and fresh slots.',
      'Reschedule the booking from Manage Booking. The old slot reopens and the new slot closes.',
      'Cancel the booking. A cancel path is visible, asks one confirm, and the slot reopens.',
      'Submit the confirm step with an empty name. The error names the name field and keeps the typed values.',
      'Open Home at 375 and 1440. No sideways scroll, one primary action, and a 2px focus ring on every control.',
      `Run npm run typecheck, npm test and npm run build. Each exits 0. Screenshots at 1440 and 375 are saved to ./screenshots/.`,
    ];
  }
  return [
    'Run the app with the fixture data and complete the main task from Home to done. The success state is visible.',
    'Submit the main form with an empty required field. The error names the field and keeps the typed values.',
    'Refresh the page. Saved records persist and the list shows them in newest-first order.',
    'Open every screen at 375, 768 and 1440. No sideways scroll and every control has a visible 2px focus ring.',
    'Use only the keyboard to finish the main task. Focus order is logical and focus returns after dialogs.',
    'Trigger a storage error. The app shows a plain recovery line and keeps the last good data.',
    `Run npm run typecheck, npm test and npm run build. Each exits 0. Screenshots at 1440 and 375 are saved to ./screenshots/.`,
  ];
}

function stackFor(category: Category): { name: string; libs: string; commands: string[]; structure: string } {
  if (category === 'music') {
    return {
      name: 'Tauri, React, TypeScript, Tailwind, Zustand, TanStack Query, Radix, Motion, Canvas, SQLite',
      libs:
        'Tauri 2 for the Windows desktop shell, React 18 and TypeScript 5 for screens, Tailwind 3.4 for tokens, Zustand for player state, TanStack Query for library data, Radix for dialogs and menus, Motion for transitions, Canvas for the starfield, SQLite for storage, ffmpeg for probing, yt-dlp for allowed links, MusicBrainz and Cover Art Archive for metadata.',
      commands: ['npm install', 'npm run dev', 'npm test', 'npm run typecheck', 'npm run build'],
      structure: [
        'src/app/ (App shell, routes, providers)',
        'src/components/ (Button, Input, Card, Row, Dialog, FocusRing, EmptyState, Skeleton)',
        'src/features/library/ (List Library, search, sort, virtualized rows)',
        'src/features/import/ (Add Music, legal confirm, progress, dedupe, rollback)',
        'src/features/player/ (Now Playing, queue, player bar)',
        'src/features/playlists/ (Playlist screens and store)',
        'src/features/stats/ (Stats screen)',
        'src/features/metadata/ (Metadata Editor and confidence rule)',
        'src/features/galaxy/ (Galaxy Theme canvas and clusters)',
        'src/lib/ (db, files, ffmpeg, metadata, tokens)',
        'src-tauri/ (desktop shell and sidecar config)',
      ].join('\n'),
    };
  }
  if (category === 'booking') {
    return {
      name: 'Next.js 15, React, TypeScript, Tailwind, Prisma, SQLite, Zod',
      libs:
        'Next.js 15 App Router for pages and server actions, React 19 and TypeScript 5 for screens, Tailwind 3.4 for tokens, Prisma 6 with SQLite for bookings, Zod for form and server validation, Vitest for rules. Stripe Checkout only when the user asks for a deposit.',
      commands: ['npm install', 'npm run dev', 'npm test', 'npm run typecheck', 'npm run build'],
      structure: [
        'src/app/ (Home, services, book, confirm, manage, api routes)',
        'src/components/ (Button, Field, SlotButton, Card, EmptyState, Skeleton, FocusRing)',
        'src/features/booking/ (slot rules, booking service, reminder rule)',
        'src/features/services/ (service list and admin)',
        'src/lib/ (db, validation, time, tokens)',
        'prisma/schema.prisma and prisma/seed.ts',
      ].join('\n'),
    };
  }
  return {
    name: 'React 18, TypeScript 5, Vite 5, Tailwind 3.4, Zod 3',
    libs: 'React 18 and TypeScript 5 for screens, Vite 5 for the local dev server and static build, Tailwind 3.4 for token classes, Zod 3 for stored record validation, Vitest 2 for rule tests.',
    commands: ['npm install', 'npm run dev', 'npm test', 'npm run typecheck', 'npm run build'],
    structure: [
      'src/app/ (App shell and routes)',
      'src/components/ (Button, Input, Card, Row, Dialog, EmptyState, Skeleton)',
      'src/features/ (one folder per area in the screen map)',
      'src/lib/ (storage, validation, tokens)',
      'tests/ (one test file per rule)',
    ].join('\n'),
  };
}

function planFor(category: Category): string {
  if (category === 'music') {
    return [
      '1. Scaffold the Tauri shell, React, TypeScript, Tailwind and the token file. Run npm install and npm run dev.',
      '2. Create the SQLite schema, migration and fixture seed of 10 generated tones. Run npm test.',
      '3. Build List Library, Add Music with legal confirm, dedupe and rollback, and the import progress state.',
      '4. Build Now Playing, the player bar, queue, shuffle, seek and keyboard shortcuts.',
      '5. Build Search, sort, Playlist and Stats, then check persistence after restart.',
      '6. Build Metadata Editor with the 90 confidence rule and Galaxy Theme as an optional view behind list.',
      '7. Run typecheck, tests and build. Take screenshots at 1440 and 375. Run the 3-pass delta review, report and stop.',
    ].join('\n');
  }
  if (category === 'booking') {
    return [
      '1. Scaffold Next.js, TypeScript, Tailwind and tokens. Run npm install and npm run dev.',
      '2. Create the Prisma schema and seed three services, opening hours and the day fixture. Run npm test.',
      '3. Build Home and Services, then Book with slot rules and the double-booking guard.',
      '4. Build Confirm and Manage Booking with reschedule and cancel.',
      '5. Run typecheck, tests and build. Take screenshots at 1440 and 375. Run the 3-pass delta review, report and stop.',
    ].join('\n');
  }
  return [
    '1. Scaffold the app and token file. Run npm install and npm run dev.',
    '2. Create the data layer and fixture seed. Run npm test.',
    '3. Build each screen in the screen map with all four states.',
    '4. Run typecheck, tests and build. Take screenshots at 1440 and 375. Run the 3-pass delta review, report and stop.',
  ].join('\n');
}

function fixtureFor(category: Category): string {
  if (category === 'music') return '10 generated tone files with simple tags (Tone 01 to Tone 10, Artist Fixture, Album Fixture). They are labeled as fixtures, never real songs or real stats. One allowed link fixture points to a public-domain sample page and is labeled as a fixture.';
  if (category === 'booking') return '3 services (Cut 30 min, Beard 20 min, Cut and beard 45 min), weekday hours 09:00 to 17:00 in 30 minute slots, and one fixture day. All names are labeled fixtures, never real client data.';
  return '8 fixture records with plain labels (Item 01 to Item 08) and one settings row. They are labeled fixtures, never real-looking stats.';
}

export function compileV13(answers: V13Answers, options: CompileOptions = {}): CompileResult {
  const category = categoryOf(answers);
  const tool: ToolId = options.tool ?? 'chat';
  const recs = recommend(answers, { taste: options.taste ?? seedTasteProfile() });
  const paletteIndex = Math.max(0, Math.min(options.paletteIndex ?? 0, recs.color.length - 1));
  const palette = recs.color[paletteIndex];
  const refCard = cardByIdSafe(options.cardId ?? recs.references[0]?.card.id ?? 'raycast');
  const accentCard = options.accentCardId ? cardByIdSafe(options.accentCardId) : null;
  const lookText = `${answers.look} ${answers.specifics.look} ${answers.idea}`;
  const font = defaultFontFor(category, lookText);
  const chosenFont = options.fontId ? {
    ...font,
    display: options.fontId === 'archivo' ? 'Archivo' : options.fontId === 'instrument' ? 'Instrument Sans' : options.fontId === 'inter-explicit' ? 'Inter' : 'Space Grotesk',
    text: options.fontId === 'archivo' ? 'Archivo' : options.fontId === 'instrument' ? 'Instrument Sans' : options.fontId === 'inter-explicit' ? 'Inter' : 'Space Grotesk',
    label: options.fontId === 'instrument' ? 'JetBrains Mono' : 'IBM Plex Mono',
  } : font;
  const material = defaultMaterialFor(category, lookText);
  const chosenMaterialId = options.materialId ?? material.id;
  const chosenMaterial = chosenMaterialId === 'star-depth' ? 'Tactile star depth' : chosenMaterialId === 'paper-ledger' ? 'Paper ledger' : 'Solid muted panels';
  const design = tokensFor(category, answers, palette, refCard, chosenFont);
  if (accentCard) design.accent = accentCard.tokens.accent;
  const title = deriveTitle(answers.idea, answers, category);
  const rb = readbackFor(answers);
  const stack = stackFor(category);
  const screens = screensFor(category, answers);
  const acceptance = acceptanceFor(category, answers);
  const pick = (list: Rec[], ids?: string[]) => (ids && ids.length > 0 ? list.filter((entry) => ids.includes(entry.id)) : list);
  const chosenUpgrades = pick(recs.upgrades, options.picks?.upgrades);
  const chosenInspiration = pick(recs.inspiration, options.picks?.inspiration);
  const chosenScreens = options.picks?.screens?.length ? screens.filter((s) => options.picks?.screens?.includes(s.name)) : screens;
  const users = answers.who || defaultWhoFor(category, answers.idea);
  const goal = answers.success || defaultSuccessFor(category);
  const nonGoals = answers.not || defaultNotFor(category, answers.idea);
  const features = answers.features || defaultFeaturesFor(category, answers.idea);
  const look = answers.look || `Dark ${CATEGORY_LABELS[category].toLowerCase()} screen with the ${refCard.name} reference`;
  const time = answers.time || 'one day';
  const platform = answers.specifics.build || defaultPlatform(category);
  const scopeLine = chosenScreens.map((screen) => screen.name).join(', ');
  const primary = chosenScreens[0] ?? screens[0];
  const stackNote = answers.pro.stack ? ` User stack request: ${answers.pro.stack}. Keep the safeguards below.` : '';
  const contextNote = answers.pro.context ? ` User context: ${answers.pro.context}.` : '';
  const constraintNote = answers.pro.constraints ? ` User constraints: ${answers.pro.constraints}.` : '';

  const tokensLine = `Colour tokens: ground ${design.ground}, surface ${design.surface}, raised ${design.raised}, ink ${design.ink}, soft ${design.soft}, accent ${design.accent}, bright ${design.bright}, glow ${design.glow}, line ${design.line}.`;
  // Keep only the references that fit this category. No stray music sources on a booking build.
  const refsFinal =
    category === 'music'
      ? `References (named sources, adapt and never clone identity or logos): ${refCard.name} (${refCard.url}, screenshot ${design.referenceImage}) for ${refCard.closeTo} layout and density; Spotify for library density and player layout; Apple Music for album cover scale; Navidrome for owned-library organization; Cosmos for space mood; Refero for token discipline; Mobbin for music flows; 60fps for micro-interactions.`
      : `References (named sources, adapt and never clone identity or logos): ${refCard.name} (${refCard.url}, screenshot ${design.referenceImage}) for ${refCard.closeTo} layout and density; Refero for token discipline; Mobbin for flows; 60fps for micro-interactions; Cosmos for calm dark mood.${
          options.cardId && accentCard ? ` Accent mixed from ${accentCard.name} (${accentCard.url}).` : ''
        }`;

  const prd = [
    `# PRD: ${title}`,
    '',
    '## Problem',
    `${answers.idea || `People need a simple ${CATEGORY_LABELS[category].toLowerCase()} tool that does one job well`}. The build exists to solve that in one working path.`,
    '',
    '## Users',
    `${users}. Skill level: ${answers.skill}. Time budget: ${time}.`,
    '',
    '## Goals and success',
    `Goal: ${defaultGoalFor(category)} Success: ${goal}.`,
    `Look direction: ${look}.`,
    '',
    '## Journeys',
    ...chosenScreens.slice(0, 4).map((screen, index) => `${index + 1}. ${screen.name}: ${screen.primaryAction}.`),
    '',
    '## Requirements',
    `Screens in scope: ${scopeLine}.`,
    `Main features: ${features}.`,
    ...screens.map((screen) => `- ${screen.name}: ${screen.primaryAction}. States: ${screen.states}.`),
    '',
    '## Non-functional requirements',
    `- Works at 375, 768 and 1440 with no sideways scroll.`,
    `- Keyboard path for the main task, visible 2px focus ring, labels on every control, alt text on images.`,
    `- Contrast: ink on ground above 12:1, soft on ground above 7:1.`,
    `- Storage stays local to this machine unless the user asks for accounts. Performance budgets are numbered in the developer prompt.`,
    '',
    '## Constraints',
    `- Platform: ${platform}.`,
    `- Anti-vision: not ${nonGoals}.`,
    `- Time budget: ${time}. Skill: ${answers.skill}.`,
    ...(answers.pro.constraints ? [`- User constraint: ${answers.pro.constraints}.`] : []),
    '',
    '## Open questions',
    ...(rb.clarifying.length > 0
      ? rb.clarifying.map((q) => `- ${q.question} Chosen default: ${q.chosen || q.options[0].label}.`)
      : ['- None. Every gap got a labeled default.']),
    '',
    '## Out of scope',
    `- Not ${nonGoals}.`,
    '- No accounts, payments, social feed or public sharing unless named in Requirements.',
    '- No native mobile app in version one.',
    ...(category === 'music' ? ['- No public sharing, no social feed, no recommendation algorithm, no piracy.'] : []),
    '',
    '## Decision log',
    `- Category: ${CATEGORY_LABELS[category]}.`,
    `- Design reference: ${refCard.name} (${refCard.url}).`,
    `- Stack: ${stack.name}.`,
    `- Palette: ${palette.name}.`,
    `- Skill and time: ${answers.skill}, ${time}.`,
    ...(answers.pro.stack ? [`- User stack request: ${answers.pro.stack}.`] : []),
    '',
  ].join('\n');

  const prompt = [
    `# FULL VORTEX PROMPT: ${title}`,
    '',
    'Before coding, view every image in .vortex/references/ (base.png, accent.png when present, font-specimen.png, palette.png, material.png, and any user-attach-N.png). In the report, first state what you see in each image: focal point, type character, density, material, color, spacing. If you cannot view images, stop and report vision unavailable, and do not guess design from names.',
    '',
    'You are the coding agent for this build. Read this whole prompt first. Build exactly what it says. Do not summarize or compress it. If a part is unclear, pick the stricter rule here and write one line about it in the final report.',
    '',
    '## PRD',
    `Problem: ${defaultProblemFor(category)}`,
    `Users: ${users}. Skill: ${answers.skill}. Time: ${time}.`,
    `Goal: ${defaultGoalFor(category)}`,
    `Success: ${goal}.`,
    `Anti-vision: not ${nonGoals}.`,
    `Journeys: ${chosenScreens.map((screen) => screen.name).join(' to ')}; each journey ends in a visible success state.`,
    ...(category === 'music' ? ['Primary view: List Library. Galaxy Theme is an optional visual view, never the main view.'] : []),
    `Requirements: ${scopeLine}. Main features: ${features}.`,
    `Non-functional: works at 375, 768 and 1440, keyboard path, accessibility labels, reduced motion respected, contrast ink on ground above 12:1 and soft above 7:1.`,
    `Out: not ${nonGoals}; no accounts, payments, social feed or public sharing unless Requirements name them; no native mobile app in version one.`,
    '',
    '## Developer Prompt',
    '',
    '### Role and goal',
    `You are a careful senior builder. Build the working MVP of ${title} in one pass. Build for: ${users}. The user has ${time} and skill level ${answers.skill}.${stackNote}${contextNote}${constraintNote}`,
    '',
    '### Context',
    `${answers.idea || `A ${CATEGORY_LABELS[category].toLowerCase()} tool`}. Platform: ${platform}. Look: ${look}.`,
    '',
    '### Task',
    `Build every screen in this map: ${chosenScreens.map((screen) => screen.name).join(', ')}. Each screen has one primary action. Start with ${primary?.name ?? 'Home'}: ${primary?.primaryAction ?? 'complete the main task'}.`,
    '',
    '### Scope in',
    ...chosenScreens.map((screen) => `- ${screen.name}: ${screen.primaryAction}.`),
    ...chosenUpgrades.map((upgrade) => `- Accepted upgrade: ${upgrade.title}. ${upgrade.why}`),
    '',
    '### Scope out',
    `- Not ${nonGoals}.`,
    '- No accounts, payments, social feed or public sharing unless listed in Scope in.',
    '- No native mobile app in version one.',
    ...chosenScreens.length === screens.length ? [] : screens.filter((s) => !chosenScreens.includes(s)).map((s) => `- Not included: ${s.name}.`),
    '',
    '### Constraints and invariants',
    `- Tokens are law. Use only the colour, type, radius and spacing values below.`,
    `- One accent: ${design.accent}. Bright ${design.bright} is for active state only.`,
    `- One primary action per screen. Real data and fixtures only; never invent facts, stats, authors or testimonials.`,
    `- Keyboard and accessibility are required: every control reachable by Tab, visible 2px focus ring, Enter or Space activates, Escape closes dialogs, focus returns to the trigger.`,
    `- Motion respects prefers-reduced-motion.`,
    '',
    '### Data model and state',
    schemaFor(category),
    `- Metadata and confidence pattern: confidence above 90 auto-accepts, confidence below 90 is marked for review, and the user can fix any field by hand.`,
    `- State lives in the local store and survives restart. No silent data loss.`,
    '',
    '### Design references',
    refsFinal,
    `Reference card: ${refCard.name}. Source: ${refCard.url}. Local screenshot: ${design.referenceImage}. Measured layout: ${refCard.layout}. Components: ${refCard.components}.`,
    ...chosenInspiration.map((item) => `Mood reference: ${item.title}. ${item.why}`),
    '',
    '### Design tokens',
    tokensLine,
    `Contrast: ink on ground ${design.contrastInk}; soft on ground ${design.contrastSoft}.`,
    `Typography: display ${design.typeDisplay}px, title ${design.typeTitle}px, body ${design.typeBody}px, meta ${design.typeMeta}px in ${design.fontLabel}. Display and text use ${design.fontText}.`,
    `Font pairing: ${design.fontDisplay} for display, ${design.fontText} for text, ${design.fontLabel} mono for metadata labels. Font files: ${design.fontDisplay} display 700 with letter spacing -0.01em, ${design.fontText} text 400 with letter spacing 0, ${design.fontLabel} mono labels 500 with letter spacing 0.06em. Uppercase micro-label budget: at most one per section, minimum ${design.typeMeta}px. Generic Inter is banned unless the user picked it after seeing alternatives.`,
    `Spacing scale: ${design.spacing}. Radius: ${design.radius}px cards, ${design.radiusControl}px controls, pill shape for the player bar.`,
    `Lines: 1px solid ${design.line}. Background: ${design.ground}.`,
    '',
    '### Layout numbers',
    `Sidebar ${design.sidebar}px where a sidebar exists; header ${design.header}px; player bar ${design.player}px where a player exists; content max width ${design.contentMax}px; cards ${design.cardW}px with ${design.cardGap}px gap; list row height ${design.rowH}px.`,
    `Breakpoints: ${design.breakpoints}px. Below 768 the layout stacks into one column. At 375 no horizontal scroll. At 1440 the content is centered to ${design.contentMax}px.`,
    '',
    '### Component recipes',
    `- Primary button: ${design.accent} fill, ${design.ink} text, ${design.radiusControl}px radius, height 44px, hover ${design.bright} at 12 percent mix, active scale .99, focus ring 2px ${design.glow}.`,
    `- Secondary button: transparent fill, 1px ${design.line} border, ${design.ink} text, same height and radius.`,
    `- Input: ${design.surface} fill, 1px ${design.line} border, ${design.radiusControl}px radius, ${design.ink} text, placeholder ${design.soft}, focus ring 2px ${design.glow}.`,
    `- Card: ${design.surface} fill, 1px ${design.line} border, ${design.radius}px radius, 16px padding, hover raises to ${design.raised}.`,
    `- Row hover: ${design.surface}, 120ms ease-out. Focus ring: 2px solid ${design.glow}, 2px offset.`,
    `- Pill: ${design.raised} fill, ${design.soft} text, ${design.typeMeta}px mono label, full radius.`,
    `- Empty state: one plain line that names the next action. Skeleton: ${design.raised} block with a 1.4s opacity pulse between .5 and 1.`,
    `- Error copy: name what failed and the exact recovery action, for example "Could not read this file. Pick another file or check the folder in Settings."`,
    '',
    '### Material and light',
    `Material: ${chosenMaterial}. Background layer order: ground ${design.ground}, then the chosen material layer, then solid panels, then content. Panels stay solid enough to read: surface ${design.surface} at 96 percent over the layer, 1px line ${design.line}.`,
    `Material recipe: ${material.recipe.join(' ')}`,
    `Shadow recipe: 8px shadow on album covers and overlays only, no glow behind text. Radius ${design.radius}px cards, ${design.radiusControl}px controls.`,
    '',
    '### Composition and copy budget',
    `Focal point: ${primary?.name ?? 'Home'} leads with one focal point. Sidebar ${design.sidebar}px, content max ${design.contentMax}px, table column map keeps the title next to its album or detail column, never stranded across empty space.`,
    ...(category === 'music' ? ['Composition choice: List Library is primary and calm. Galaxy Theme is an optional canvas view behind a toggle, never a constellation overlay on the list content. Star depth sits behind solid panels; no constellation lines cross text.'] : []),
    'Copy budget: labels only where needed. No explanatory paragraphs in the app chrome, no repeated counts, no banner unless an action is required. Placeholder text must survive a no-overlap check at 375 and 1440.',
    'Real content rule: album covers or images come from the fixtures or clearly generated varied cover art, one distinct cover per item. Repeated generic icon covers and filler copy are banned.',
    '',
    '### Motion',
    `Easing ${design.easing} for all transitions. Hover 150ms. Screen transition 250ms. Active state 120ms. Reduced motion: all durations become 0ms and the starfield stops moving. Canvas or starfield caps at 120 stars, pauses when the tab is hidden, and never blocks input. Every animation has one intent: show change, confirm action or guide focus. Where a starfield exists, twinkle runs 3s to 6s per star with mouse parallax and constellation lines at opacity .18.`,
    '',
    '### Keyboard shortcuts and accessibility',
    '- / focuses search, Space toggles play or primary action, Escape closes dialogs, Tab moves in focus order, Enter activates the focused control.',
    '- Every screen has one logical focus order starting at the header. Alt text describes images by their content, not by file name. Labels are real label elements. Icon-only controls have screen-reader names.',
    '',
    '### Screens and states',
    ...chosenScreens.map((screen) => `- ${screen.name}. Primary action: ${screen.primaryAction}. States: empty ${screen.states.split(',')[0]}; loading ${screen.states.split(',')[1] ?? screen.states}; error ${screen.states.split(',')[2] ?? screen.states}; success ${screen.states.split(',')[3] ?? screen.states}. Notes: ${screen.notes}.`),
    `- Consent and refusal: any action with a legal, payment or privacy effect shows a confirm screen in plain words. Yes continues. No or Escape cancels with nothing changed and returns to the previous screen.`,
    '',
    '### Stack and libraries',
    `Stack: ${stack.name}. Why: fits ${answers.skill} skill and ${time}. ${stack.libs}${answers.pro.stack ? ` User stack request: ${answers.pro.stack}. Keep every safeguard and token in this prompt.` : ''}`,
    '',
    '### File structure',
    ...stack.structure.split('\n').map((line) => `- ${line}`),
    '',
    '### Commands',
    '- Install: `npm install`, expect exit code 0 and a node_modules folder.',
    '- Dev: `npm run dev`, expect a local URL in the output and the app loads in a browser.',
    '- Test: `npm test`, expect exit code 0 and the test summary line.',
    '- Typecheck: `npm run typecheck`, expect exit code 0 and no errors.',
    '- Build: `npm run build`, expect exit code 0 and a dist or bundle output folder.',
    'Run every command above and paste exit codes only in the final report.',
    '',
    '### Test fixtures',
    fixtureFor(category),
    '',
    '### Edge cases and error cases',
    edgeCasesFor(category),
    '',
    '### Performance budgets',
    '1. First paint under 1.5s on a 4G connection where a web build applies.',
    '2. Search results update in under 100ms over 1000 tracks or records.',
    '3. Long lists above 100 rows are virtualized and stay under 150 nodes in the DOM.',
    '4. Images are capped at 300KB each and load with width and height set to avoid layout shift.',
    '5. Every tap or click gives visible feedback in under 100ms.',
    '6. Animations stay under 300ms and stop under prefers-reduced-motion.',
    '',
    '### Visual acceptance rubric',
    VISUAL_RUBRIC,
    `Reference comparison: compare the 1440 and 375 screenshots against .vortex/references/base.png and .vortex/references/palette.png. A functional pass with a visual fail is not done.`,
    '',
    '### Anti-slop block (hardcoded, obey every line)',
    ANTI_SLOP,
    '',
    '### Acceptance tests',
    ...acceptance.map((check, index) => `${index + 1}. ${check}`),
    '',
    '### Plan',
    planFor(category),
    '',
    '### Verification',
    `Run npm run typecheck, npm test and npm run build. Take real screenshots at 1440 x 900 and 375 x 812 for every screen and save them to ./screenshots/ as 1440-<screen>.png and 375-<screen>.png. Open the reference screenshot ${design.referenceImage} (source ${design.referenceUrl}) and compare: ground ${design.ground}, surface ${design.surface}, ink ${design.ink}, accent ${design.accent}, line ${design.line}, ${design.radius}px corners. Write a delta list with one line per difference in the form "[element] built X, reference Y". Fix one delta per pass, take fresh screenshots, maximum 3 passes per screen. Stop when the delta list is empty or after 3 passes.`,
    '',
    '### Report format',
    'Report in this order: 1. Images seen in .vortex/references/ with what you see in each, or vision unavailable. 2. What you built, one short paragraph. 3. Files changed. 4. Acceptance checks with pass or fail and the command or click that proves each one. 5. Commands run with exit codes only. 6. Visual rubric scores 0 to 5 for each item with screenshot evidence. 7. Final screenshot delta list or "delta list empty". 8. Percentage complete against the acceptance checks. 9. Blocked items. 10. Decision needed from the user. Then stop and wait.',
    '',
    '### Loop-end checkpoint',
    'Stop at the checkpoint after the report. Do not start extra features, extra screens or new scope. Wait for the user to accept, send a delta or send back with rework. Do not report done before every acceptance test passes or is honestly marked failed. Report percentage, blocked and decision needed, then stop and wait.',
    '',
  ].join('\n');

  const lint = lintPrompt(prompt);
  const sections = prompt.split(/^### /m).length - 1;
  const wordCount = prompt.split(/\s+/).filter(Boolean).length;

  const referencesManifest = {
    title,
    generatedAt: new Date().toISOString(),
    visionRule: 'View every image in .vortex/references/ before coding and state what you see in the report. If you cannot view images, stop and report vision unavailable and do not guess design from names.',
    images: [
      { file: '.vortex/references/base.png', role: 'base reference screenshot', sourceName: refCard.name, sourceUrl: refCard.url, whyChosen: refCard.why, localSource: design.referenceImage },
      ...(accentCard ? [{ file: '.vortex/references/accent.png', role: 'mixed accent reference', sourceName: accentCard.name, sourceUrl: accentCard.url, whyChosen: 'Accent colour mixed from this card only.' }] : []),
      { file: '.vortex/references/font-specimen.png', role: 'font pairing specimen', sourceName: `${design.fontDisplay} + ${design.fontLabel}`, sourceUrl: 'Google Fonts, open licence', whyChosen: chosenFont.why },
      { file: '.vortex/references/palette.png', role: 'palette on a real UI surface', sourceName: palette.name, sourceUrl: 'Vortex local palette rules', whyChosen: palette.why },
      { file: '.vortex/references/material.png', role: 'material, light and depth reference', sourceName: chosenMaterial, sourceUrl: chosenMaterial === 'Tactile star depth' ? 'Vortex material recipe' : 'Vortex material recipe', whyChosen: chosenMaterial },
    ],
    tokens: { ground: design.ground, surface: design.surface, raised: design.raised, ink: design.ink, soft: design.soft, accent: design.accent, bright: design.bright, glow: design.glow, line: design.line, radius: design.radius, spacing: design.spacing, fontDisplay: design.fontDisplay, fontText: design.fontText, fontLabel: design.fontLabel, sizes: { display: design.typeDisplay, title: design.typeTitle, body: design.typeBody, meta: design.typeMeta }, shadow: '8px shadow on album covers and overlays only', motion: design.easing },
    layout: { sidebar: design.sidebar, header: design.header, player: design.player, contentMax: design.contentMax, cardW: design.cardW, cardGap: design.cardGap, rowH: design.rowH, breakpoints: design.breakpoints },
    do: ['Use the tokens as law.', 'Keep panels solid over the material layer.', 'Use the chosen font pairing at the stated sizes.', 'Generate one distinct cover per item.', 'Keep the chosen focal point clear.'],
    doNot: ['Do not clone a logo or identity.', 'Do not use generic Inter unless explicitly chosen.', 'Do not add filler copy, repeated counts or banners without an action.', 'Do not draw constellation lines across text.', 'Do not repeat one generic icon as every cover.'],
    adapt: 'Adapt layout density, spacing rhythm and material depth from the base reference. Keep your own product name and original marks.',
    neverClone: 'Never copy the reference logo, brand name, wording or exact page identity.',
    hostDelivery: {
      opencode: 'Pushed message names @.vortex/references/base.png and @.vortex/references/font-specimen.png; scripted route can use opencode run -f .vortex/references/base.png -f .vortex/references/font-specimen.png. Agent reads image files with its read tool.',
      claude: 'Pushed message names @.vortex/references/base.png and the manifest; Claude Read tool reads the image files.',
      codex: 'Launch with --image .vortex/references/base.png or use @.vortex/references/base.png inline and the view_image tool.',
      freebuff: 'Agent reads .vortex/references/*.png with its image tool when vision is on; otherwise token-only degraded mode is labeled honestly.',
      visionUnavailable: 'If the host cannot view images, stop and report vision unavailable. Do not guess design from names. Token manifest stays usable as degraded mode.',
    },
    library: { total: LIBRARY.length, screenshots: 'public/library/', rankedTop: recs.references.slice(0, 10).map((entry) => ({ name: entry.card.name, category: entry.card.category, url: entry.card.url, screenshot: `public${entry.card.image}`, why: entry.reasons.join('; ') || entry.card.why })) },
  };
  const referencesMd = [
    `# References for ${title}`,
    '',
    '## Reference pack (view every image before coding)',
    '- base.png: chosen base reference screenshot. Source: ' + refCard.name + ' (' + refCard.url + '). Local source: ' + design.referenceImage + '. Why: ' + refCard.why,
    ...(accentCard ? ['- accent.png: accent mixed from ' + accentCard.name + ' (' + accentCard.url + ').'] : []),
    `- font-specimen.png: font pairing ${design.fontDisplay} + ${design.fontLabel}. ${chosenFont.why}`,
    '- palette.png: palette ' + palette.name + ' on a real UI surface. ' + palette.why,
    '- material.png: material ' + chosenMaterial + '. ' + material.recipe.join(' '),
    '- user-attach-N.png: any screenshot or inspiration the user attached, numbered in order.',
    '',
    'Vision rule: ' + referencesManifest.visionRule,
    '',
    '## Extracted tokens',
    'ground ' + design.ground + ', surface ' + design.surface + ', raised ' + design.raised + ', ink ' + design.ink + ', soft ' + design.soft + ', accent ' + design.accent + ', bright ' + design.bright + ', glow ' + design.glow + ', line ' + design.line + '. Radius ' + design.radius + 'px. Spacing ' + design.spacing + '. Type: ' + design.fontDisplay + ' ' + design.typeDisplay + '/' + design.typeTitle + 'px, ' + design.fontLabel + ' ' + design.typeMeta + 'px. Shadow 8px. Easing ' + design.easing + '.',
    'Layout: sidebar ' + design.sidebar + 'px, header ' + design.header + 'px, player ' + design.player + 'px, content max ' + design.contentMax + 'px, cards ' + design.cardW + 'px gap ' + design.cardGap + 'px, row ' + design.rowH + 'px, breakpoints ' + design.breakpoints + '.',
    '',
    '## Do and do not',
    ...referencesManifest.do.map((line) => '- Do: ' + line),
    ...referencesManifest.doNot.map((line) => '- Do not: ' + line),
    '- Adapt: ' + referencesManifest.adapt,
    '- Never clone: ' + referencesManifest.neverClone,
    '',
    '## Host delivery (configured, verify in your host version)',
    ...Object.entries(referencesManifest.hostDelivery).map(([host, line]) => '- ' + host + ': ' + line),
    '',
    'Ranked library cards for this idea (intent outranks taste, wrong-category guard on):',
    ...recs.references.slice(0, 10).map((entry, index) => `${index + 1}. ${entry.card.name} (${entry.card.category}) - ${entry.card.url} - screenshot public${entry.card.image} - ${entry.reasons.join('; ') || entry.card.why}`),
    '',
    `Full library: ${LIBRARY.length} cards in src/v2/library.generated.ts with screenshots in public/library/.`,
    '',
    'Mood references:',
    ...chosenInspiration.map((item) => `- ${item.title}: ${item.why}`),
    '',
    'No live web search was run. Every card is a real public page from the local library.',
    '',
  ].join('\n');
  const referencesJson = JSON.stringify(referencesManifest, null, 2) + '\n';

  const loop: LensRow[] = [
    { agent: 'Interviewer', state: 'verified', closeness: 100, note: 'Nine questions answered. Readback accepted.' },
    { agent: 'Reference hunter', state: 'verified', closeness: 100, note: `${recs.references.length} library cards ranked. Top pick ${refCard.name}.` },
    { agent: 'Architect', state: 'verified', closeness: 100, note: `Stack chosen: ${stack.name}.` },
    { agent: 'Design', state: 'verified', closeness: 100, note: `Tokens set: ground ${design.ground}, accent ${design.accent}.` },
    { agent: 'Spec writer', state: 'verified', closeness: lint.pass ? 100 : Math.round((lint.passed / Math.max(1, lint.total)) * 100), note: `PRD and developer prompt written. ${wordCount} words.` },
    { agent: 'Critic', state: lint.pass ? 'verified' : 'failed', closeness: lint.pass ? 100 : Math.round((lint.passed / Math.max(1, lint.total)) * 100), note: lint.pass ? `Linter ${lint.passed}/${lint.total} pass.` : `Linter ${lint.passed}/${lint.total}. Failing: ${lint.failed.join(', ')}.` },
  ];

  const toolHeader: Record<ToolId, string> = {
    chat: '',
    claude: '# CLAUDE.md\n\nThis file is the finished Vortex prompt. Read it in full.\n\n',
    opencode: '# AGENTS.md\n\nThis file is the finished Vortex prompt. Read it in full.\n\n',
    codex: '# AGENTS.md\n\nThis file is the finished Vortex prompt. Read it in full.\n\n',
    freebuff: '# FREEBUFF-PROMPT.md\n\nThis file is the finished Vortex prompt. Read it in full.\n\n',
  };
  const toolFile: Record<ToolId, string> = {
    chat: 'VORTEX-PROMPT.md',
    claude: 'CLAUDE.md',
    opencode: 'AGENTS.md',
    codex: 'AGENTS.md',
    freebuff: 'FREEBUFF-PROMPT.md',
  };

  const files: Record<string, string> = {
    'VORTEX-SPEC.md': prd,
    'VORTEX-PROMPT.md': prompt,
    [toolFile[tool]]: `${toolHeader[tool]}${prompt}`,
    'REFERENCES.md': referencesMd,
    'references.json': referencesJson,
  };
  if (tool === 'chat') delete files['VORTEX-PROMPT.md'];
  if (tool === 'chat') files['VORTEX-PROMPT.md'] = prompt;

  return {
    title,
    category,
    answers,
    readback: rb,
    recommendations: recs,
    palette,
    paletteIndex,
    fontName: chosenFont.name,
    materialName: chosenMaterial,
    card: refCard,
    accentCard,
    design,
    prdMarkdown: prd,
    promptMarkdown: prompt,
    referencesMarkdown: referencesMd,
    lint,
    wordCount,
    sectionsComplete: sections,
    sectionsTotal: 30,
    acceptance,
    screens: chosenScreens,
    stackName: stack.name,
    loop,
    files,
  };
}

const HYPE = /\b(revolutionary|cutting-edge|best-in-class|world-class|game-changing|unlock the power|elevate your|seamlessly|state-of-the-art|next-generation|must-have|effortless(?:ly)?)\b/gi;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME|NEEDS OWNER|undefined|NaN)\b|lorem ipsum|\{\{|\}\}|\[insert[^\]]*\]|coming soon/gi;
const FAKE_METRIC = /\b(?:trusted|used|loved|joined)\s+by\s+\d[\d,.]*\s*(?:k|m|million|\+)?\s*(?:users?|customers?|teams?|companies|artists?|creators?|businesses|people)?|\b\d[\d,.]*\s*(?:k|m|million)?\+?\s+(?:happy\s+|active\s+)?(?:users?|customers?|teams?|companies|downloads?|installs?|reviews?)\b|\b\d(?:\.\d+)?\s*%\s*(?:uptime|faster|increase|growth|conversion|satisfaction)\b|\b\d(?:\.\d+)?\s*\/\s*5\b|\b10x\b/gi;
const EMOJI = /\p{Extended_Pictographic}/u;

/** Honest deterministic linter for the V13 prompt. Fails on missing sections, tokens, states, commands, anti-slop and banned copy. */
function designFontOk(prompt: string): boolean {
  const line = prompt.split('\n').find((entry) => entry.startsWith('Font pairing:')) ?? '';
  if (!line) return false;
  const interChosen = /Font pairing: Inter /.test(line) && prompt.includes('picked it on purpose');
  return !/Font pairing: Inter \+/.test(line) || interChosen;
}

export function lintPrompt(prompt: string): LintReport {
  const lines = prompt.split('\n');
  const lower = prompt.toLowerCase();
  const checks: LintCheck[] = [];
  const check = (id: string, label: string, pass: boolean, detail: string) => checks.push({ id, label, pass, detail });

  check('title', 'Prompt title and PRD present', /^# FULL VORTEX PROMPT: \S/.test(lines[0] ?? '') && prompt.includes('## PRD') && prompt.includes('## Developer Prompt'), /^# FULL VORTEX PROMPT:/.test(lines[0] ?? '') ? 'Title, PRD and developer prompt present' : 'Missing title or PRD or developer prompt');
  const nounOk = /\bApps?|App\b|screen|track|book|playlist|album/.test(lower);
  check('nouns', 'Nouns defined', nounOk, nounOk ? 'Core nouns are named in the prompt' : 'Core nouns missing');

  const commands = ['npm install', 'npm run dev', 'npm test', 'npm run typecheck', 'npm run build'];
  const missingCommands = commands.filter((command) => !prompt.includes(command));
  const expectedOutput = prompt.includes('expect exit code 0');
  check('commands', 'Commands with expected output', missingCommands.length === 0 && expectedOutput, missingCommands.length === 0 && expectedOutput ? `${commands.length} commands with expected output` : `Missing: ${missingCommands.join(', ') || 'expected output line'}`);

  const screenLines = lines.filter((line) => /^- .+\. Primary action: .+\. States: empty .+ loading .+ error .+ success .+/.test(line));
  check('screens', 'Every screen has a primary action and four states', screenLines.length >= 4, `${screenLines.length} screen lines with action and empty, loading, error, success states`);

  const consent = /Consent and refusal:/.test(prompt) && /cancels with nothing changed/.test(prompt);
  check('consent', 'Consent and refusal path', consent, consent ? 'Confirm screen with yes and no path present' : 'No consent and refusal path');

  const perf = lines.filter((line) => /^\d+\. /.test(line) && /under \d|above \d/.test(line));
  check('performance', 'Performance numbered', perf.length >= 4 && prompt.includes('### Performance budgets'), perf.length >= 4 ? `${perf.length} numbered performance budgets` : 'Performance budgets missing or unnumbered');

  const acceptanceBlock = prompt.split('### Acceptance tests')[1]?.split('### Plan')[0] ?? '';
  const doneChecks = acceptanceBlock.split('\n').filter((line) => /^\d+\. /.test(line.trim())).length;
  check('done-checks', 'At least 6 done checks', doneChecks >= 6, `${doneChecks} numbered acceptance checks`);

  const nonGoalsOk = prompt.includes('### Scope out') && prompt.includes('### Non-functional') === false ? prompt.includes('### Scope out') : prompt.includes('### Scope out');
  check('non-goals', 'Non-goals present', nonGoalsOk && /Not /.test(prompt.split('### Scope out')[1] ?? ''), nonGoalsOk ? 'Scope out section names what is not included' : 'Non-goals missing');

  const refOk = /References \(named sources/.test(prompt) && /https?:\/\//.test(prompt) && /Local screenshot: public\/library\//.test(prompt);
  check('references', 'References named with source', refOk, refOk ? 'Named reference with source URL and local screenshot' : 'Named reference or source URL missing');

  const hexes = (prompt.match(/#[0-9a-fA-F]{6}\b/g) ?? []);
  const tokensOk = hexes.length >= 8 && prompt.includes('ground #') && prompt.includes('accent #') && prompt.includes('Contrast: ink on ground');
  check('tokens', 'Design tokens with exact hex', tokensOk, tokensOk ? `${hexes.length} hex values with ground, accent and contrast` : 'Tokens or contrast ratio missing');

  const layoutOk = /Sidebar \d+px/.test(prompt) && /Breakpoints: 375, 768, 1440px/.test(prompt) && /Spacing scale:/.test(prompt);
  check('layout', 'Layout numbers and breakpoints', layoutOk, layoutOk ? 'Layout numbers, spacing scale and 375/768/1440 breakpoints present' : 'Layout numbers or breakpoints missing');

  const inferenceOk = ['Typography:', 'Component recipes', 'Motion', 'Keyboard shortcuts and accessibility', 'Data model and state', 'Test fixtures', 'Metadata and confidence pattern', 'File structure', 'Stack and libraries'].every((part) => prompt.includes(part));
  check('inference', 'Backend inference written into the prompt', inferenceOk, inferenceOk ? 'Type, recipes, motion, schema, fixtures, stack and file structure present' : 'One or more inferred backend parts missing');

  const antiOk = prompt.includes(ANTI_SLOP) && prompt.includes('### Anti-slop block');
  check('anti-slop', 'Anti-slop block verbatim', antiOk, antiOk ? 'Section 9 anti-slop block is verbatim in the prompt' : 'Anti-slop block missing or changed');

  const emDash = lines.filter((line) => line.includes('\u2014'));
  check('no-em-dash', 'No em dashes', emDash.length === 0, emDash.length === 0 ? '0 em dashes' : `${emDash.length} lines contain an em dash`);

  const emojiLines = lines.filter((line) => EMOJI.test(line));
  check('no-emoji', 'No emoji', emojiLines.length === 0, emojiLines.length === 0 ? '0 emoji' : `${emojiLines.length} lines contain emoji`);

  const placeholder = lines.filter((line) => {
    const trimmed = line.trim();
    if (/^[-]? ?(No |Never|Not )/.test(trimmed)) return false;
    return PLACEHOLDER.test(line);
  });
  check('no-placeholder', 'No placeholder left', placeholder.length === 0, placeholder.length === 0 ? '0 placeholder markers' : `${placeholder.length} placeholder markers`);

  const metrics = lines.filter((line) => !/never invent|no fake|no invented|never real-looking/.test(line.toLowerCase())).filter((line) => FAKE_METRIC.test(line));
  check('no-fake-metrics', 'No invented metrics', metrics.length === 0, metrics.length === 0 ? '0 invented metrics' : `${metrics.length} invented metric lines`);

  const hype = prompt.match(HYPE) ?? [];
  check('no-hype', 'No hype words', hype.length === 0, hype.length === 0 ? '0 hype words' : `hype words: ${[...new Set(hype)].join(', ')}`);

  const contradiction = /\bfree forever\b/.test(lower) && /\bpayments? (?:are )?required\b/.test(lower) && !/skip payments/.test(lower);
  const privacyClash = /\bprivate only\b/.test(lower) && /\bpublic sharing (?:is )?(?:allowed|required)\b/.test(lower) && !/not public/.test(lower);
  const pronouns = lines.filter((line) => /\bit should\b/i.test(line) && !/\b(screen|app|backup|file|reference|book)\b/i.test(line));
  const ambiguous = pronouns.length > 0;
  check('no-contradiction', 'No contradictions and no undefined pronouns', !contradiction && !privacyClash && !ambiguous, contradiction || privacyClash || ambiguous ? 'Found a contradiction or undefined pronoun' : 'No contradictions found');

  const reportOk = prompt.includes('### Report format') && prompt.includes('### Loop-end checkpoint') && /percentage/i.test(prompt) && /stop and wait/i.test(prompt);
  check('loop-end', 'Report format and loop-end checkpoint', reportOk, reportOk ? 'Report format, percentage, blocked, decision and stop-and-wait present' : 'Report or loop-end checkpoint missing');

  const packOk = prompt.includes('Before coding, view every image in .vortex/references/') && prompt.includes('vision unavailable');
  check('reference-pack', 'Reference pack first instruction and vision stop rule', packOk, packOk ? 'First instruction names .vortex/references images and the vision unavailable stop rule' : 'Reference pack instruction missing');
  const rubricOk = prompt.includes('### Visual acceptance rubric') && prompt.includes('visual fail is not done');
  check('visual-rubric', 'Visual acceptance rubric in the prompt', rubricOk, rubricOk ? 'Rubric items and visual fail rule present' : 'Visual rubric missing');
  const fontOk = designFontOk(prompt);
  check('font-character', 'Font pairing is not the banned generic default', fontOk, fontOk ? 'Prompt names a chosen font pairing and bans generic Inter unless picked' : 'Prompt still defaults to Inter');
  const copyOk = prompt.includes('Copy budget:') && prompt.includes('Real content rule:');
  check('copy-budget', 'Copy budget and real content rule', copyOk, copyOk ? 'Copy budget and real content rule present' : 'Copy budget or real content rule missing');
  const failed = checks.filter((checkItem) => !checkItem.pass).map((checkItem) => checkItem.label);
  return { checks, passed: checks.length - failed.length, total: checks.length, pass: failed.length === 0, failed };
}

export const LOOP_AGENTS = ['Interviewer', 'Reference hunter', 'Architect', 'Design', 'Spec writer', 'Critic'] as const;

export interface LoopState {
  auto: boolean;
  step: number;
  paused: boolean;
  rows: LensRow[];
  log: Array<{ turn: number; agent: string; text: string; next: string; needs: string }>;
  specWords: number;
  specSections: number;
  specTotal: number;
  mode: 'local' | 'model';
}

export function buildLoopState(compiled: CompileResult, auto = false): LoopState {
  const log = computedLoopLog(compiled);
  return {
    auto,
    step: 0,
    paused: false,
    rows: compiled.loop.map((row) => ({ ...row })),
    log,
    specWords: compiled.wordCount,
    specSections: compiled.sectionsComplete,
    specTotal: compiled.sectionsTotal,
    mode: 'local',
  };
}

export function computedLoopLog(compiled: CompileResult): LoopState['log'] {
  const pass = `${compiled.lint.passed}/${compiled.lint.total}`;
  const blocked = compiled.lint.pass ? 'Nothing blocked.' : `Blocked: ${compiled.lint.failed.join(', ')}.`;
  return [
    { turn: 1, agent: 'Interviewer', text: 'Nine questions captured. Readback accepted.', next: 'Rank references for this idea.', needs: 'None', },
    { turn: 2, agent: 'Reference hunter', text: `Ranked ${compiled.recommendations.references.length} library cards. Top pick ${compiled.card.name}.`, next: 'Choose stack and file plan.', needs: 'None' },
    { turn: 3, agent: 'Architect', text: `Stack set: ${compiled.stackName}.`, next: 'Set tokens and layout numbers.', needs: 'None' },
    { turn: 4, agent: 'Design', text: `Tokens set: ground ${compiled.design.ground}, surface ${compiled.design.surface}, accent ${compiled.design.accent}.`, next: 'Write PRD and developer prompt.', needs: 'None' },
    { turn: 5, agent: 'Spec writer', text: `Prompt written: ${compiled.wordCount} words, ${compiled.acceptance.length} acceptance checks.`, next: 'Run the prompt linter.', needs: 'None' },
    { turn: 6, agent: 'Critic', text: `Linter ${pass} pass. ${blocked}`, next: compiled.lint.pass ? 'Hand the prompt to the coding tool at the checkpoint.' : 'Fix failing checks before build.', needs: 'None' },
  ];
}

export const DEFINITION_OF_DONE = [
  'Nine questions answered or defaulted',
  'Readback accepted with at most 3 clarifying questions',
  'Six recommendation rows reviewed',
  'Prompt linter passes',
  'Prompt written to .vortex/VORTEX-PROMPT.md',
  'References written to .vortex/REFERENCES.md',
];

export function loopPercent(compiled: CompileResult, state: LoopState): number {
  const checks = [
    Boolean(compiled.answers.idea.trim()),
    compiled.readback.assumptions.length > 0,
    compiled.recommendations.references.length > 0,
    compiled.lint.pass,
    true,
    true,
  ];
  const base = checks.filter(Boolean).length;
  const extra = state.rows.filter((row) => row.state === 'verified').length / 6;
  return Math.min(100, Math.round(((base + extra) / 7) * 100));
}

export interface SessionSummary {
  version: string;
  title: string;
  category: Category;
  tool: ToolId;
  words: number;
  lintPass: boolean;
  lintPassed: number;
  lintTotal: number;
  lintFailed: string[];
  acceptance: number;
  reference: string;
  palette: string;
  stack: string;
  answers: V13Answers;
  assumptions: Assumption[];
  clarifying: Clarifying[];
  picks: { palette: number; cardId: string; accentCardId: string | null; screens: string[]; upgrades: string[]; inspiration: string[] };
  createdAt: string;
}

export function sessionSummary(compiled: CompileResult, tool: ToolId, picks: SessionSummary['picks']): SessionSummary {
  return {
    version: V13_VERSION,
    title: compiled.title,
    category: compiled.category,
    tool,
    words: compiled.wordCount,
    lintPass: compiled.lint.pass,
    lintPassed: compiled.lint.passed,
    lintTotal: compiled.lint.total,
    lintFailed: compiled.lint.failed,
    acceptance: compiled.acceptance.length,
    reference: compiled.card.id,
    palette: compiled.palette.id,
    stack: compiled.stackName,
    answers: compiled.answers,
    assumptions: compiled.readback.assumptions,
    clarifying: compiled.readback.clarifying,
    picks,
    createdAt: new Date().toISOString(),
  };
}

export function parseSessionSummary(text: string): SessionSummary | null {
  try {
    const data = JSON.parse(text) as SessionSummary;
    if (data && data.version === V13_VERSION && data.answers) return data;
  } catch {
    // fall through
  }
  return null;
}

/** Plain wordmark, no emoji. */
export const LOGO = ['V  O  R  T  E  X'].join('');
