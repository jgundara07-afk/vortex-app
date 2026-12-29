// Slice 5 / D2-03, D2-04, D2-05: Safe, Bold and Wild visual directions on named product
// archetypes, the direction-control state machine, beginner Accept-all path and section 16
// custom composition helpers. Deterministic rules only; no model lane.
import { compileFlow } from '../compiler/index.ts';
import { buildDirections } from '../compiler/directions.ts';
import type { CompileInput } from '../compiler/types.ts';
import { STYLE_SPECS, buildStylePack } from '../compiler/packs/style/index.ts';
import { buildPixel16Bit } from '../compiler/packs/style/pixel16bit.ts';
import { buildAllCurrentOptions } from './current.ts';
import { buildReferenceRecords } from './slice3References.ts';
import type { DesignOption } from './schema.ts';
import { contrastRatio } from './slice4Palettes.ts';

export type DirectionTier = 'Safe' | 'Bold' | 'Wild';
export const NOVEL_COMPOSITION_ID = 'novel-composition';
export type PreviewArchetype = 'game-quest-map' | 'music-library-player' | 'booking-flow' | 'finance-dashboard' | 'children-learning' | 'analog-synth-tool';
export type DirectionCategory = 'aesthetic' | 'typography' | 'layout' | 'palette' | 'material' | 'motion' | 'effects' | 'sound' | 'copyVoice' | 'accessibility' | 'imagery' | 'components' | 'libraries' | 'references';
export type FeedbackKind = 'too-much' | 'too-plain' | 'wrong-era' | 'wrong-colors' | 'wrong-type' | 'wrong-layout' | 'wrong-motion';

export const DIRECTION_CATEGORIES: DirectionCategory[] = ['aesthetic', 'typography', 'layout', 'palette', 'material', 'motion', 'effects', 'sound', 'copyVoice', 'accessibility', 'imagery', 'components', 'libraries', 'references'];

const CATEGORY_TO_OPTION: Record<DirectionCategory, string> = {
  aesthetic: 'aesthetics',
  typography: 'typography',
  layout: 'layouts',
  palette: 'palettes',
  material: 'materials',
  motion: 'motion',
  effects: 'effects',
  sound: 'sound',
  copyVoice: 'copyVoices',
  accessibility: 'accessibility',
  imagery: 'imagery',
  components: 'components',
  libraries: 'libraries',
  references: 'references',
};

export interface PreviewContent {
  productTitle: string;
  screenTitle: string;
  eyebrow: string;
  prompt: string;
  items: string[];
  cta: string;
  meta: string;
}

export interface VisualPreviewModel {
  kind: 'archetype-render';
  archetype: PreviewArchetype;
  tier: DirectionTier;
  packId: string;
  name: string;
  blocks: string[];
  content: PreviewContent;
  tokens: Array<{ name: string; hex: string }>;
  swatchHexes: string[];
  geometry: 'hard' | 'soft' | 'pixel' | 'brutal';
  fontFamily: string;
  borderWidth: number;
  radius: number;
  texture: string;
  motion: string;
  summary: string;
  contrast: { inkOnGround: number; inkOnSurface: number; softOnSurface: number; ctaTextOnAccent: number };
  ctaText?: string;
}

export interface DirectionModel {
  id: string;
  tier: DirectionTier;
  packId: string;
  name: string;
  recommended: boolean;
  summary: string;
  reason: string;
  tradeoff: string;
  score: number;
  baseScore: number;
  content: PreviewContent;
  archetype: PreviewArchetype;
  tokens: Array<{ name: string; hex: string }>;
  typography: Array<{ role: string; font: string }>;
  layout: string[];
  material: string[];
  motion: string[];
  effects: string[];
  preview: VisualPreviewModel;
}

export interface AxisChoice {
  optionId: string;
  category: DirectionCategory;
  name: string;
  plainEffect: string;
  sourcePackId?: string;
  tokens: string[];
  previewAsset: string;
  previewArchetype: string;
  locked: boolean;
  rejected: boolean;
  compatibleWith: string;
}

export interface AxisOverride {
  optionId: string;
  category: DirectionCategory;
  name: string;
  plainEffect: string;
  sourcePackId?: string;
  tokens: string[];
  provenance: 'library' | 'mixed-from-direction' | 'custom';
}

export interface DirectionGrounding {
  origin: 'preset' | 'reference-led' | 'description-led' | 'category-led' | 'hybrid' | 'custom-aesthetic' | 'mixed';
  influences: Array<{ name: string; weight: number }>;
  referenceRoles: Array<{ referenceId: string; role: string }>;
  closestStartingPoint: string;
  customValues: Array<{ axis: string; value: string; provenance: string }>;
  savedCustomAestheticId?: string;
  creationPath?: 'preset-start' | 'reference-led' | 'description-led' | 'category-led' | 'hybrid' | 'custom-aesthetic';
  referenceTraitAssignments?: Array<{ referenceId: string; role: string; fields: string[] }>;
  novelComposition?: boolean;
}

interface Snapshot {
  selectedPackId: string;
  locks: DirectionCategory[];
  overrides: Partial<Record<DirectionCategory, AxisOverride>>;
  rejectedPacks: string[];
  bannedTraits: string[];
  hardBans: string[];
  weights: Record<string, number>;
  feedback: Array<{ packId: string; kind: FeedbackKind }>;
  accepted: boolean;
  compare: boolean;
  autoFilled: Array<{ label: string; value: string }>;
  stepsTaken: number;
  directions: DirectionModel[];
  startingPackId: string;
  grounding: DirectionGrounding;
}

export interface DirectionStudioState {
  baseInput: DirectionStudioInput;
  archetype: PreviewArchetype;
  directions: DirectionModel[];
  /** Canonical pack when preset, or NOVEL_COMPOSITION_ID when the composition has no canonical identity. */
  selectedPackId: string;
  /** Labelled closest starting direction used only as a suggestion/seed; never the selected identity for novel work. */
  startingPackId: string;
  locks: DirectionCategory[];
  overrides: Partial<Record<DirectionCategory, AxisOverride>>;
  rejectedPacks: string[];
  bannedTraits: string[];
  hardBans: string[];
  weights: Record<string, number>;
  feedback: Array<{ packId: string; kind: FeedbackKind }>;
  accepted: boolean;
  compare: boolean;
  autoFilled: Array<{ label: string; value: string }>;
  stepsTaken: number;
  history: Snapshot[];
  lastNote: string;
  grounding: DirectionGrounding;
}

export interface DirectionFixture {
  id: string;
  label: string;
  idea: string;
  look: string;
  bans: string[];
  archetype: PreviewArchetype;
  preferredPackId?: string;
  mustIncludePackId?: string;
  name?: string;
}

export interface DirectionStudioInput extends CompileInput {
  preferredPackId?: string;
  archetypeHint?: PreviewArchetype;
  /** Section 16 six creation paths: weighted hybrid, saved custom aesthetic, category start. */
  hybridInfluences?: Array<{ id?: string; name: string; weight: number }>;
  customAestheticId?: string;
  categoryStart?: string;
}

export const DIRECTION_FIXTURES: DirectionFixture[] = [
  {
    id: 'pixel-learning-game',
    label: 'Pixel learning game',
    idea: 'a pixel learning game for children practicing spelling with a quest map',
    look: '16-bit pixel SNES learning game, bright sprites, no modern dashboard, no PlayStation storefront, no Galaxy Night',
    bans: ['modern dashboard', 'playstation', 'galaxy night'],
    archetype: 'game-quest-map',
    preferredPackId: 'pixel-16bit',
    mustIncludePackId: 'pixel-16bit',
    name: 'Spell Quest',
  },
  {
    id: 'mario-description',
    label: 'Mario description',
    idea: 'a platformer learning game based on a Super Mario World seventh world description',
    look: 'Super Mario World seventh world, pixel SNES, red and gold, no PlayStation storefront, no Galaxy Night',
    bans: ['playstation', 'galaxy night', 'modern dashboard'],
    archetype: 'game-quest-map',
    preferredPackId: 'pixel-16bit',
    mustIncludePackId: 'pixel-16bit',
    name: 'Star Hill Quest',
  },
  {
    id: 'red-black-beige-music-app',
    label: 'Red black beige music app',
    idea: 'a music library and player app for album collectors',
    look: 'red, black and beige, record sleeve liner notes, no purple, no neon, no Galaxy Night',
    bans: ['purple', 'neon', 'galaxy'],
    archetype: 'music-library-player',
    preferredPackId: 'red-black-beige',
    mustIncludePackId: 'red-black-beige',
    name: 'Sleeve & Needle',
  },
  {
    id: 'analog-synth-tool',
    label: 'Analog synth tool',
    idea: 'an analog synth tool with oscillators, knobs and patch cables',
    look: 'analog synth panel, hardware controls, amber and charcoal, no glassmorphism',
    bans: ['glassmorphism'],
    archetype: 'analog-synth-tool',
    preferredPackId: 'analog-hardware',
    mustIncludePackId: 'analog-hardware',
    name: 'Oscillator Lab',
  },
  {
    id: 'calm-booking',
    label: 'Calm booking',
    idea: 'a calm booking app for a barber shop with open times',
    look: 'calm, warm paper, no neon, no clutter',
    bans: ['neon', 'clutter'],
    archetype: 'booking-flow',
    preferredPackId: 'minimal-utility',
    mustIncludePackId: 'minimal-utility',
    name: 'Chair & Comb',
  },
  {
    id: 'finance-terminal',
    label: 'Finance terminal',
    idea: 'a finance terminal and dense market dashboard for analysts',
    look: 'dense finance terminal, dark data tables, monospace figures, no playful',
    bans: ['playful'],
    archetype: 'finance-dashboard',
    preferredPackId: 'brutalist',
    mustIncludePackId: 'brutalist',
    name: 'Market Desk',
  },
  {
    id: 'children-learning',
    label: "Children's learning",
    idea: "a children's learning app with picture book stories and big tap buttons",
    look: "children's picture book, playful shapes, big buttons, no corporate, no brutalist",
    bans: ['corporate', 'brutalist'],
    archetype: 'children-learning',
    preferredPackId: 'bright-playful',
    mustIncludePackId: 'bright-playful',
    name: 'Little Learners',
  },
];

function fixtureAnswers(fixture: DirectionFixture) {
  return {
    idea: fixture.idea,
    build: fixture.idea,
    who: 'A small first-time user group for this brief',
    features: 'Start, choose an item and finish one core task.',
    look: fixture.look,
    success: 'The first task takes under a minute.',
    antiVision: `No ${fixture.bans.join(', no ')}.`,
    skill: 'Beginner',
    time: 'one day',
    name: fixture.name ?? fixture.label,
    anythingElseSpecific: 'Nothing else.',
  };
}

export function fixtureInput(id: string): DirectionStudioInput {
  const fixture = DIRECTION_FIXTURES.find((item) => item.id === id);
  if (!fixture) throw new Error(`Unknown direction fixture: ${id}`);
  return {
    idea: fixture.idea,
    answers: fixtureAnswers(fixture),
    preferredPackId: fixture.preferredPackId,
    archetypeHint: fixture.archetype,
  };
}

/* ---------- pack and preview helpers ---------- */

function designForPack(packId: string) {
  return packId === 'pixel-16bit' ? buildPixel16Bit() : buildStylePack(packId);
}

function packHaystack(packId: string): string {
  const design = designForPack(packId);
  return `${design.aestheticName} ${design.aestheticSummary} ${design.paletteName} ${(design.traits ?? []).join(' ')} ${design.tokens.map((token) => `${token.name} ${token.role} ${token.hex}`).join(' ')} ${design.typography.map((role) => role.font).join(' ')} ${design.layout.join(' ')}`.toLowerCase();
}

function packLeaks(packId: string, bans: string[]): string[] {
  const haystack = packHaystack(packId);
  return bans.filter((ban) => ban.trim() && haystack.includes(ban.trim().toLowerCase()));
}

function pickToken(design: ReturnType<typeof designForPack>, candidates: string[], fallbackIndex: number): string {
  for (const key of candidates) {
    const found = design.tokens.find((token) => token.name.toLowerCase() === key);
    if (found) return found.hex;
  }
  return design.tokens[fallbackIndex % design.tokens.length]?.hex ?? '#000000';
}

function contrastSafeText(candidates: string[], backgrounds: string[]): string {
  let best = candidates.find((hex) => backgrounds.every((bg) => contrastRatio(hex, bg) >= 4.5));
  if (best) return best;
  let bestScore = -1;
  for (const hex of candidates) {
    const score = Math.min(...backgrounds.map((bg) => contrastRatio(hex, bg)));
    if (score > bestScore) { bestScore = score; best = hex; }
  }
  return best ?? '#111111';
}

function tokensForPack(packId: string) {
  const design = designForPack(packId);
  const ground = pickToken(design, ['ground', 'beige-ground', 'paper'], 0);
  const surface = pickToken(design, ['surface', 'beige-surface', 'raised'], 1);
  const rawInk = pickToken(design, ['ink'], 2);
  const rawSoft = pickToken(design, ['soft'], 3);
  const accent = pickToken(design, ['accent', 'red-deep', 'amber', 'signal', 'coral', 'clay', 'red'], 4);
  const line = pickToken(design, ['line'], 5);
  const candidates = [rawInk, rawSoft, '#111111', '#FFFFFF', ...design.tokens.map((token) => token.hex)];
  const ink = contrastSafeText([rawInk, ...candidates], [ground, surface]);
  const soft = contrastSafeText([rawSoft, ink, ...candidates], [ground, surface]);
  return { ground, surface, ink, soft, accent, line, swatches: [ground, surface, ink, soft, accent, line] };
}

function geometryFor(packId: string): VisualPreviewModel['geometry'] {
  if (packId === 'pixel-16bit') return 'pixel';
  if (packId === 'brutalist') return 'brutal';
  if (/pixel|retro|brutal|swiss|avalanche|analog/.test(packId)) return 'hard';
  return 'soft';
}

function borderFor(packId: string): { borderWidth: number; radius: number } {
  if (packId === 'pixel-16bit') return { borderWidth: 4, radius: 0 };
  if (packId === 'brutalist') return { borderWidth: 3, radius: 0 };
  if (packId === 'red-black-beige') return { borderWidth: 1, radius: 0 };
  if (packId === 'analog-hardware') return { borderWidth: 2, radius: 6 };
  if (packId === 'bright-playful') return { borderWidth: 2, radius: 18 };
  if (packId === 'handmade') return { borderWidth: 2, radius: 8 };
  return { borderWidth: 1, radius: 10 };
}

function archetypeFromText(text: string): PreviewArchetype | null {
  if (/child|kid|toddler|picture book|preschool|learning game/.test(text)) return 'children-learning';
  if (/synth|oscillator|patch cable|analog tool/.test(text)) return 'analog-synth-tool';
  if (/finance|market|trading|terminal|ledger|stock/.test(text)) return 'finance-dashboard';
  if (/game|quest|pixel|snes|mario|platformer|spell/.test(text)) return 'game-quest-map';
  if (/music|album|song|playlist|player|record label/.test(text)) return 'music-library-player';
  if (/barber|booking|appointment|tattoo|studio|salon|open times|slot/.test(text)) return 'booking-flow';
  return null;
}

function inferArchetype(input: DirectionStudioInput, fixtureArchetype?: PreviewArchetype): PreviewArchetype {
  if (input.archetypeHint) return input.archetypeHint;
  const ideaText = (input.idea ?? '').toLowerCase();
  const answerText = JSON.stringify(input.answers ?? {}).toLowerCase();
  return archetypeFromText(ideaText) ?? archetypeFromText(answerText) ?? fixtureArchetype ?? 'booking-flow';
}

function contentFor(archetype: PreviewArchetype, productTitle: string): PreviewContent {
  switch (archetype) {
    case 'game-quest-map':
      return { productTitle, screenTitle: 'Quest map', eyebrow: 'World 7 · Learning quest', prompt: 'Which letters finish the word "harvest"?', items: ['Map node 1: village', 'Map node 2: river', 'Map node 3: star hill'], cta: 'Start quest', meta: '3 of 5 stars · 120 XP' };
    case 'music-library-player':
      return { productTitle, screenTitle: 'Listening room', eyebrow: 'Side A · 33⅓ RPM', prompt: 'Now playing: Side A, track 3', items: ['Sleeve notes: 1968 reissue', 'Track 1 — 3:42', 'Track 2 — 4:08', 'Track 3 — 2:55'], cta: 'Play side A', meta: '4 tracks · 14 min' };
    case 'finance-dashboard':
      return { productTitle, screenTitle: 'Morning ledger', eyebrow: 'Market desk · 09:30', prompt: 'Watchlist and open positions', items: ['ACME +2.4%', 'Northwind -0.8%', 'Index futures +0.6%', 'Cash 42%'], cta: 'Review positions', meta: 'Dense table · updated 30s ago' };
    case 'children-learning':
      return { productTitle, screenTitle: "Today's story", eyebrow: 'Little Learners · Level 2', prompt: 'Tap the picture that starts with B', items: ['Bear', 'Apple', 'Star'], cta: 'Tap to begin', meta: '5 stars · 3 minutes' };
    case 'analog-synth-tool':
      return { productTitle, screenTitle: 'Patch 03', eyebrow: 'Oscillator lab · 44.1 kHz', prompt: 'Shape the wave and record a phrase', items: ['Oscillator A: saw', 'Oscillator B: square', 'Cutoff 62%', 'Resonance 28%'], cta: 'Save patch', meta: '4 knobs · 2 printed labels' };
    default:
      return { productTitle, screenTitle: 'Book a chair', eyebrow: 'Barber booking · Open today', prompt: 'Beard trim · 30 min · $28', items: ['10:00', '10:30', '11:00'], cta: 'Book a slot', meta: 'One artist · two chairs' };
  }
}

function productTitleFor(input: DirectionStudioInput, archetype: PreviewArchetype): string {
  const name = input.answers?.name?.trim();
  if (name) return name;
  return { 'game-quest-map': 'Spell Quest', 'music-library-player': 'Sleeve & Needle', 'finance-dashboard': 'Market Desk', 'children-learning': 'Little Learners', 'analog-synth-tool': 'Oscillator Lab', 'booking-flow': 'Chair & Comb' }[archetype];
}

function makePreview(archetype: PreviewArchetype, tier: DirectionTier, packId: string, name: string, content: PreviewContent, summary: string): VisualPreviewModel {
  const design = designForPack(packId);
  const tokens = tokensForPack(packId);
  const ctaText = contrastSafeText([tokens.ground, '#FFFFFF', tokens.ink, '#111111'], [tokens.accent]);
  const contrast = {
    inkOnGround: Number(contrastRatio(tokens.ink, tokens.ground).toFixed(2)),
    inkOnSurface: Number(contrastRatio(tokens.ink, tokens.surface).toFixed(2)),
    softOnSurface: Number(contrastRatio(tokens.soft, tokens.surface).toFixed(2)),
    ctaTextOnAccent: Number(contrastRatio(ctaText, tokens.accent).toFixed(2)),
  };
  const { borderWidth, radius } = borderFor(packId);
  const geometry = geometryFor(packId);
  const display = design.typography.find((role) => /display|heading/i.test(role.role)) ?? design.typography[0];
  return {
    kind: 'archetype-render',
    archetype,
    tier,
    packId,
    name,
    blocks: ['header', 'main', 'side', 'cta', 'meta'],
    content,
    tokens: [
      { name: 'ground', hex: tokens.ground }, { name: 'surface', hex: tokens.surface }, { name: 'ink', hex: tokens.ink },
      { name: 'soft', hex: tokens.soft }, { name: 'accent', hex: tokens.accent }, { name: 'line', hex: tokens.line },
    ],
    swatchHexes: tokens.swatches,
    geometry,
    fontFamily: display?.font ?? 'system-ui',
    borderWidth,
    radius,
    texture: geometry === 'pixel' ? 'dither pixels' : geometry === 'brutal' ? 'heavy rule' : /paper|handmade|editorial/.test(packId) ? 'paper grain' : 'flat surface',
    motion: design.motion[0] ?? 'quiet state transition',
    summary,
    contrast,
    ctaText,
  };
}

/* ---------- direction construction ---------- */

function fallbackPacksFor(archetype: PreviewArchetype): string[] {
  const base = archetype === 'children-learning' ? ['bright-playful', 'handmade', 'minimal-utility'] : archetype === 'finance-dashboard' ? ['brutalist', 'swiss-editorial', 'retro-computer'] : archetype === 'analog-synth-tool' ? ['analog-hardware', 'retro-computer', 'dark-calm'] : archetype === 'music-library-player' ? ['red-black-beige', 'editorial-paper', 'dark-calm'] : archetype === 'game-quest-map' ? ['pixel-16bit', 'bright-playful', 'retro-computer'] : ['minimal-utility', 'handmade', 'editorial-paper'];
  const all = ['pixel-16bit', ...STYLE_SPECS.map((spec) => spec.id)];
  return [...new Set([...base, ...all])];
}

function buildDirectionsForInput(input: DirectionStudioInput): { directions: DirectionModel[]; archetype: PreviewArchetype; isNonSoftware: boolean; bans: string[] } {
  const compiled = compileFlow(input);
  const graph = compiled.graph;
  const guessArchetype = inferArchetype(input, undefined);
  const ideaText = (input.idea ?? '').toLowerCase();
  const nameText = (input.answers?.name ?? '').toLowerCase();
  const fixture = DIRECTION_FIXTURES.find((item) => {
    if (input.archetypeHint && input.archetypeHint !== item.archetype) return false;
    if (nameText === (item.name ?? '').toLowerCase()) return true;
    if (item.id === 'pixel-learning-game') return /pixel/.test(ideaText) && /learning|spell|quest/.test(ideaText);
    if (item.id === 'mario-description') return /mario|platformer/.test(ideaText);
    if (item.id === 'red-black-beige-music-app') return /red[, ]+black.*beige|record sleeve|album collector/.test(ideaText);
    if (item.id === 'analog-synth-tool') return /synth|oscillator/.test(ideaText);
    if (item.id === 'finance-terminal') return /finance|market dashboard|trading terminal|ledger/.test(ideaText);
    if (item.id === 'children-learning') return /child|kid|picture book|preschool/.test(ideaText);
    if (item.id === 'calm-booking') return /barber|calm booking|open times|booking app/.test(ideaText);
    return false;
  }) ?? null;
  const archetype = input.archetypeHint ?? fixture?.archetype ?? guessArchetype;
  if (graph.classification.shape === 'non-software' || graph.architecture.redirect?.length) return { directions: [], archetype, isNonSoftware: true, bans: [] };
  const bans = fixture ? fixture.bans : (graph.bans.map((ban) => ban.value.replace(/^(?:no|not|never|avoid|without|ban)\s+/i, '')).filter((value) => value.trim().length > 1));
  const built = buildDirections(graph).directions;
  const safe = (packId: string) => packLeaks(packId, bans).length === 0;
  const orderedPool = fallbackPacksFor(archetype).filter(safe);
  const hybridTop = normalizeInfluences(input.hybridInfluences ?? [])[0]?.name;
  const hybridPack = hybridTop ? STYLE_SPECS.find((spec) => spec.id === hybridTop || spec.name === hybridTop)?.id : undefined;
  const hybridCandidate = input.preferredPackId || hybridPack;
  const preferred = hybridCandidate && safe(hybridCandidate) ? hybridCandidate : null;
  const selectedPacks: string[] = [];
  if (preferred) selectedPacks.push(preferred);
  for (const direction of built) {
    if (selectedPacks.length >= 3) break;
    if (safe(direction.stylePackId) && !selectedPacks.includes(direction.stylePackId)) selectedPacks.push(direction.stylePackId);
  }
  for (const packId of orderedPool) {
    if (selectedPacks.length >= 3) break;
    if (!selectedPacks.includes(packId)) selectedPacks.push(packId);
  }
  if (selectedPacks.length < 3) {
    for (const packId of ['minimal-utility', 'editorial-paper', 'bright-playful']) if (!selectedPacks.includes(packId)) selectedPacks.push(packId);
  }
  const chosen = selectedPacks.slice(0, 3);
  const tiers: DirectionTier[] = ['Safe', 'Bold', 'Wild'];
  const content = contentFor(archetype, productTitleFor(input, archetype));
  const directions: DirectionModel[] = chosen.map((packId, index) => {
    const design = designForPack(packId);
    const builtDir = built.find((item) => item.stylePackId === packId);
    const tier = tiers[index];
    const tokens = design.tokens.map((token) => ({ name: token.name, hex: token.hex }));
    const name = design.aestheticName;
    const genericReason = index === 0
      ? `Closest faithful fit: ${tier} keeps the explicit brief signals and ${bans.length ? 'obeys all hard bans' : 'allows the strongest identity'} inside one-day scope.`
      : index === 1
        ? `Bolder identity inside the same signals: ${name} pushes the layout and material contrast without breaking a ban.`
        : `One surprising accent influence: ${name} adds a distinct visual voice while staying constraint-valid and buildable.`;
    const genericTradeoff = index === 0 ? 'Safest and quickest to build; least surprising visually.' : index === 1 ? 'More distinctive and stronger contrast, but needs a quick readability pass at 375px.' : 'Most distinctive, but takes the longest to stabilise across screens and needs the boldest review pass.';
    const wrongTierTradeoff = (tierName: DirectionTier, text: string) => tierName === 'Bold'
      ? /safest|quickest|least surprising|least memorable/i.test(text)
      : tierName === 'Safe'
        ? /most distinctive|surprising accent/i.test(text)
        : /safest|quickest|least surprising/i.test(text);
    const leaksBan = (text: string) => bans.some((ban) => ban.trim() && text.toLowerCase().includes(ban.trim().toLowerCase()));
    const rawSummary = builtDir?.summary ?? design.aestheticSummary;
    const rawReason = genericReason;
    const rawTradeoff = builtDir?.tradeoff ?? genericTradeoff;
    const summary = leaksBan(rawSummary) ? `A coherent ${tier} direction for this brief.` : rawSummary;
    const reason = leaksBan(rawReason) ? genericReason : rawReason;
    const cleanTradeoff = wrongTierTradeoff(tier, rawTradeoff) ? genericTradeoff : rawTradeoff;
    const tradeoff = `${tier} tier — ${leaksBan(cleanTradeoff) ? genericTradeoff : cleanTradeoff}`;
    return {
      id: `${packId}-${tier.toLowerCase()}`,
      tier,
      packId,
      name,
      recommended: index === 0,
      summary,
      reason,
      tradeoff,
      score: Number((builtDir?.ranking.score ?? (5 - index)).toFixed(2)),
      baseScore: Number((builtDir?.ranking.score ?? (5 - index)).toFixed(2)),
      content,
      archetype,
      tokens,
      typography: design.typography.map((role) => ({ role: role.role, font: role.font })),
      layout: design.layout,
      material: design.material,
      motion: design.motion,
      effects: design.effects,
      preview: makePreview(archetype, tier, packId, name, content, summary),
    };
  });
  return { directions, archetype, isNonSoftware: false, bans };
}

export function previewContrastFailures(direction: DirectionModel): string[] {
  const c = direction.preview.contrast;
  const failures: string[] = [];
  if (c.inkOnGround < 4.5) failures.push(`ink/ground ${c.inkOnGround}`);
  if (c.inkOnSurface < 4.5) failures.push(`ink/surface ${c.inkOnSurface}`);
  if (c.softOnSurface < 4.5) failures.push(`soft/surface ${c.softOnSurface}`);
  if (c.ctaTextOnAccent < 4.5) failures.push(`cta/accent ${c.ctaTextOnAccent}`);
  return failures;
}

export function visualPreviewModel(direction: DirectionModel): VisualPreviewModel {
  return direction.preview;
}

/* ---------- section 16 grounding and state ---------- */

function roleFields(role: string): string[] {
  const r = role.trim().toLowerCase();
  if (r === 'base' || r === 'accent') return ['colour', 'type', 'layout', 'material', 'motion', 'mood', 'mechanics'];
  if (r === 'reject' || r === 'avoid') return [];
  const fields: string[] = [];
  if (/colou?r|palette/.test(r)) fields.push('colour');
  if (/layout|grid|structure/.test(r)) fields.push('layout');
  if (/type|font|typograph/.test(r)) fields.push('type');
  if (/material|texture|surface/.test(r)) fields.push('material');
  if (/motion|animation|timing/.test(r)) fields.push('motion');
  if (/mood|tone|atmosphere/.test(r)) fields.push('mood');
  if (/mechanic|interaction|behavio/.test(r)) fields.push('mechanics');
  return fields.length ? fields : ['mood'];
}

export function normalizeInfluences(influences: Array<{ id?: string; name: string; weight: number }>): Array<{ name: string; weight: number }> {
  const positive = influences.filter((item) => item.weight > 0 && item.name.trim());
  const total = positive.reduce((sum, item) => sum + item.weight, 0);
  if (!total) return [];
  return positive.map((item) => ({ name: item.id || item.name, weight: Number((item.weight / total).toFixed(4)) }));
}

export function groundingFor(input: DirectionStudioInput, directions: DirectionModel[]): DirectionGrounding {
  const referenced = input.referenceSelections ?? [];
  const hybrid = normalizeInfluences(input.hybridInfluences ?? []);
  const influences = hybrid.length >= 2
    ? hybrid
    : directions.length
      ? [{ name: directions[0].packId, weight: 0.6 }, { name: directions[1].packId, weight: 0.25 }, { name: directions[2].packId, weight: 0.15 }]
      : [];
  let origin: DirectionGrounding['origin'];
  let creationPath: NonNullable<DirectionGrounding['creationPath']>;
  if (input.customAestheticId) {
    origin = 'custom-aesthetic'; creationPath = 'custom-aesthetic';
  } else if (hybrid.length >= 2) {
    origin = 'hybrid'; creationPath = 'hybrid';
  } else if (referenced.length >= 1) {
    origin = (input.stylePackId || input.palettePresetId || input.paletteColors) ? 'mixed' : 'reference-led';
    creationPath = 'reference-led';
  } else if (input.stylePackId) {
    origin = 'preset'; creationPath = 'preset-start';
  } else if (input.palettePresetId || input.paletteColors || input.categoryStart) {
    origin = 'category-led'; creationPath = 'category-led';
  } else {
    origin = 'description-led'; creationPath = 'description-led';
  }
  return {
    origin,
    creationPath,
    influences,
    referenceRoles: referenced.map((item) => ({ referenceId: item.id, role: item.role })),
    referenceTraitAssignments: referenced.map((item) => ({ referenceId: item.id, role: item.role, fields: roleFields(item.role) })),
    closestStartingPoint: directions[0] ? `Closest starting point: ${directions[0].name} — a suggestion, not a forced preset.` : 'No preset selected; the brief stays a custom composition.',
    customValues: input.paletteStudioLabel ? [{ axis: 'palette', value: input.paletteStudioLabel, provenance: 'user-edit' }] : [],
    novelComposition: origin !== 'preset',
    ...(input.customAestheticId ? { savedCustomAestheticId: input.customAestheticId } : {}),
  };
}

function emptySnapshot(state: DirectionStudioState): Snapshot {
  return {
    selectedPackId: state.selectedPackId,
    startingPackId: state.startingPackId ?? state.selectedPackId,
    locks: [...state.locks],
    overrides: JSON.parse(JSON.stringify(state.overrides)),
    rejectedPacks: [...state.rejectedPacks],
    bannedTraits: [...state.bannedTraits],
    hardBans: [...state.hardBans],
    weights: { ...state.weights },
    feedback: [...state.feedback],
    accepted: state.accepted,
    compare: state.compare,
    autoFilled: [...state.autoFilled],
    stepsTaken: state.stepsTaken,
    directions: JSON.parse(JSON.stringify(state.directions)),
    grounding: JSON.parse(JSON.stringify(state.grounding)),
  };
}

function pushHistory(state: DirectionStudioState): Snapshot[] {
  return [...state.history, emptySnapshot(state)].slice(-30);
}

export function createDirectionStudio(input: DirectionStudioInput): DirectionStudioState {
  const { directions, archetype, bans } = buildDirectionsForInput(input);
  const recommendedPack = directions.find((direction) => direction.recommended)?.packId ?? directions[0]?.packId ?? '';
  const grounding = groundingFor(input, directions);
  const selected = grounding.novelComposition ? NOVEL_COMPOSITION_ID : recommendedPack;
  return {
    baseInput: input,
    archetype,
    directions,
    selectedPackId: selected,
    startingPackId: recommendedPack,
    locks: [],
    overrides: {},
    rejectedPacks: [],
    bannedTraits: [],
    hardBans: [...bans],
    weights: { ...(input.rankingWeights ?? {}) },
    feedback: [],
    accepted: false,
    compare: false,
    autoFilled: [],
    stepsTaken: 0,
    history: [],
    lastNote: directions.length ? 'Three visual directions ready on the named archetype.' : 'This is not a software idea; no design direction screen is shown.',
    grounding,
  };
}

export function buildDirectionStudio(input: DirectionStudioInput): DirectionStudioState {
  return createDirectionStudio(input);
}

function optionChoice(option: DesignOption, category: DirectionCategory, locked: boolean, rejected: boolean): AxisChoice {
  return {
    optionId: option.id,
    category,
    name: option.name,
    plainEffect: option.plainEffect,
    tokens: option.tokens.slice(0, 6),
    previewAsset: option.preview.asset,
    previewArchetype: option.preview.archetype,
    locked,
    rejected,
    compatibleWith: option.compatibility.aesthetics.slice(0, 3).join(', ') || 'general',
  };
}

function activePackId(state: DirectionStudioState): string {
  return state.selectedPackId === NOVEL_COMPOSITION_ID ? (state.startingPackId || state.directions[0]?.packId || '') : state.selectedPackId;
}

export function selectedStartingPackId(state: DirectionStudioState): string {
  return activePackId(state);
}

function baseAxisValue(state: DirectionStudioState, category: DirectionCategory): AxisOverride {
  const active = activePackId(state);
  const direction = state.directions.find((item) => item.packId === active) ?? state.directions[0];
  const design = direction ? designForPack(direction.packId) : null;
  if (!direction || !design) {
    return { optionId: `pack:${category}:none`, category, name: `${category} (not set)`, plainEffect: 'No direction selected.', sourcePackId: '', tokens: [], provenance: 'library' };
  }
  let tokens: string[] = [];
  let plainEffect = direction.summary;
  if (category === 'aesthetic') { tokens = direction.tokens.slice(0, 4).map((token) => `${token.name}: ${token.hex}`); plainEffect = direction.summary; }
  else if (category === 'typography') { tokens = direction.typography.map((role) => `${role.role}: ${role.font}`); plainEffect = direction.typography.map((role) => `${role.role} ${role.font}`).join(', '); }
  else if (category === 'layout') { tokens = direction.layout; plainEffect = direction.layout[0] ?? direction.summary; }
  else if (category === 'palette') { tokens = direction.tokens.map((token) => `${token.name}: ${token.hex}`); plainEffect = design.paletteName; }
  else if (category === 'material') { tokens = direction.material; plainEffect = direction.material[0] ?? direction.summary; }
  else if (category === 'motion') { tokens = direction.motion; plainEffect = direction.motion[0] ?? direction.summary; }
  else if (category === 'effects') { tokens = direction.effects; plainEffect = direction.effects[0] ?? direction.summary; }
  else if (category === 'sound') { tokens = design.sound; plainEffect = design.sound[0] ?? 'No audio by default.'; }
  else if (category === 'copyVoice') { tokens = design.accessibility.slice(0, 2); plainEffect = 'Plain, direct labels from the selected direction.'; }
  else if (category === 'accessibility') { tokens = design.accessibility; plainEffect = design.accessibility[0] ?? 'Check contrast and focus.'; }
  else if (category === 'imagery') { tokens = design.traits.slice(0, 4); plainEffect = 'Procedural imagery inside the selected direction.'; }
  else if (category === 'components') { tokens = design.layout.slice(0, 3); plainEffect = 'Component shapes follow the selected direction.'; }
  else if (category === 'libraries') { tokens = ['system-ui stack', 'no extra package']; plainEffect = 'No external library required.'; }
  else { tokens = direction.tokens.slice(0, 3).map((token) => token.name); plainEffect = 'Reference traits follow the selected direction.'; }
  return {
    optionId: `pack:${category}:${direction.packId}`,
    category,
    name: `${direction.name} ${category}`,
    plainEffect,
    sourcePackId: direction.packId,
    tokens,
    provenance: 'library',
  };
}

export function resolveAxis(state: DirectionStudioState, category: DirectionCategory): AxisOverride {
  return state.overrides[category] ?? baseAxisValue(state, category);
}

export function axisOptions(state: DirectionStudioState, category: DirectionCategory): AxisChoice[] {
  const optionCategory = CATEGORY_TO_OPTION[category];
  const locked = state.locks.includes(category);
  const rejectedTerms = [...state.bannedTraits, ...state.rejectedPacks].map((term) => term.toLowerCase());
  return buildAllCurrentOptions()
    .filter((option) => option.category === optionCategory)
    .filter((option) => {
      const haystack = `${option.id} ${option.name} ${option.distinctTrait} ${option.tokens.join(' ')}`.toLowerCase();
      return !rejectedTerms.some((term) => term.length > 1 && haystack.includes(term));
    })
    .map((option) => optionChoice(option, category, locked, false));
}

export function searchAxis(state: DirectionStudioState, category: DirectionCategory, query: string): AxisChoice[] {
  const needle = query.trim().toLowerCase();
  const options = axisOptions(state, category);
  if (!needle) return options.slice(0, 80);
  return options.filter((option) => `${option.optionId} ${option.name} ${option.plainEffect} ${option.tokens.join(' ')}`.toLowerCase().includes(needle)).slice(0, 80);
}

export function toggleLock(state: DirectionStudioState, category: DirectionCategory): DirectionStudioState {
  const locked = state.locks.includes(category);
  const overrides = { ...state.overrides };
  if (!locked && !overrides[category]) overrides[category] = resolveAxis(state, category);
  return {
    ...state,
    locks: locked ? state.locks.filter((item) => item !== category) : [...state.locks, category],
    overrides,
    history: pushHistory(state),
    lastNote: locked ? `${category} unlocked.` : `${category} locked; regenerate, mix and direction changes keep it exact.`,
  };
}

export function changeOneCategory(state: DirectionStudioState, category: DirectionCategory, optionId: string): DirectionStudioState {
  if (state.locks.includes(category)) return { ...state, lastNote: `${category} is locked; unlock it before changing it.` };
  const option = axisOptions(state, category).find((item) => item.optionId === optionId);
  if (!option) return { ...state, lastNote: `No allowed option ${optionId} for ${category}.` };
  return {
    ...state,
    overrides: { ...state.overrides, [category]: { optionId: option.optionId, category, name: option.name, plainEffect: option.plainEffect, tokens: option.tokens, provenance: 'library' } },
    history: pushHistory(state),
    lastNote: `Changed only ${category} to ${option.name}.`,
  };
}

export function useDirection(state: DirectionStudioState, packId: string): DirectionStudioState {
  const direction = state.directions.find((item) => item.packId === packId);
  if (!direction) return { ...state, lastNote: `Direction ${packId} is not available.` };
  if (state.rejectedPacks.includes(packId)) return { ...state, lastNote: `Direction ${direction.name} is rejected and cannot be selected.` };
  const overrides: Partial<Record<DirectionCategory, AxisOverride>> = {};
  for (const category of state.locks) if (state.overrides[category]) overrides[category] = state.overrides[category];
  return {
    ...state,
    selectedPackId: packId,
    overrides,
    history: pushHistory(state),
    lastNote: `Using ${direction.tier} direction: ${direction.name}.`,
  };
}

export function mixCategory(state: DirectionStudioState, category: DirectionCategory, sourcePackId: string): DirectionStudioState {
  if (state.locks.includes(category)) return { ...state, lastNote: `${category} is locked; mix keeps its value.` };
  const source = state.directions.find((item) => item.packId === sourcePackId);
  if (!source) return { ...state, lastNote: `Source direction ${sourcePackId} not found.` };
  const base = baseAxisValue({ ...state, selectedPackId: source.packId, overrides: {} }, category);
  return {
    ...state,
    overrides: { ...state.overrides, [category]: { ...base, optionId: `mix:${category}:${source.packId}`, name: `${source.name} ${category}`, sourcePackId: source.packId, provenance: 'mixed-from-direction' } },
    history: pushHistory(state),
    lastNote: `Mixed only ${category} from ${source.name}; every other category stayed the same.`,
  };
}

export function regenerateAxis(state: DirectionStudioState, category: DirectionCategory): DirectionStudioState {
  if (state.locks.includes(category)) return { ...state, lastNote: `${category} is locked; regenerate keeps its value.` };
  const current = resolveAxis(state, category);
  const options = axisOptions(state, category);
  const currentIndex = options.findIndex((option) => option.optionId === current.optionId);
  const next = options[(currentIndex + 1) % Math.max(1, options.length)];
  if (!next) return { ...state, lastNote: `No alternative for ${category}.` };
  return {
    ...state,
    overrides: { ...state.overrides, [category]: { optionId: next.optionId, category, name: next.name, plainEffect: next.plainEffect, tokens: next.tokens, provenance: 'library' } },
    history: pushHistory(state),
    lastNote: `Regenerated only ${category}.`,
  };
}

function replacementDirection(state: DirectionStudioState, current: DirectionModel): DirectionModel | null {
  const used = new Set(state.directions.map((direction) => direction.packId));
  const fixture = DIRECTION_FIXTURES.find((item) => state.archetype === item.archetype && state.directions[0]?.content.productTitle === item.name);
  const bans = fixture ? fixture.bans : [];
  const pool = fallbackPacksFor(state.archetype).filter((packId) => !used.has(packId) && !state.rejectedPacks.includes(packId) && !state.bannedTraits.some((trait) => packHaystack(packId).includes(trait.toLowerCase())) && packLeaks(packId, bans).length === 0);
  const packId = pool[0];
  if (!packId) return null;
  const design = designForPack(packId);
  const content = current.content;
  const tier = current.tier;
  const name = design.aestheticName;
  const summary = design.aestheticSummary;
  const tokens = design.tokens.map((token) => ({ name: token.name, hex: token.hex }));
  return {
    ...current,
    id: `${packId}-${tier.toLowerCase()}`,
    packId,
    name,
    summary,
    tokens,
    typography: design.typography.map((role) => ({ role: role.role, font: role.font })),
    layout: design.layout,
    material: design.material,
    motion: design.motion,
    effects: design.effects,
    preview: makePreview(state.archetype, tier, packId, name, content, summary),
    reason: `Replacement ${tier} direction after a rejected trait: ${name} obeys the current bans.`,
  };
}

export function regenerateUnlocked(state: DirectionStudioState): DirectionStudioState {
  const overrides = { ...state.overrides };
  let directions = state.directions;
  // Replace rejected direction packs first, so a reject stays out of later recommendations.
  directions = directions.map((direction) => {
    if (!state.rejectedPacks.includes(direction.packId)) return direction;
    return replacementDirection({ ...state, directions }, direction) ?? direction;
  });
  if (directions.some((direction) => state.rejectedPacks.includes(direction.packId))) {
    // If no replacement exists, drop rejected packs and rebuild from the safe fallback pool.
    const safePacks = fallbackPacksFor(state.archetype).filter((packId) => !state.rejectedPacks.includes(packId) && !state.bannedTraits.some((trait) => packHaystack(packId).includes(trait.toLowerCase())));
    directions = directions.map((direction, index) => {
      if (!state.rejectedPacks.includes(direction.packId)) return direction;
      const packId = safePacks.find((candidate) => !directions.some((item) => item.packId === candidate)) ?? safePacks[index % safePacks.length];
      const design = designForPack(packId);
      return { ...direction, id: `${packId}-${direction.tier.toLowerCase()}`, packId, name: design.aestheticName, summary: design.aestheticSummary, tokens: design.tokens.map((token) => ({ name: token.name, hex: token.hex })), preview: makePreview(state.archetype, direction.tier, packId, design.aestheticName, direction.content, design.aestheticSummary) };
    });
  }
  for (const category of DIRECTION_CATEGORIES) {
    if (state.locks.includes(category) || category === 'references') continue;
    const current = overrides[category] ?? baseAxisValue({ ...state, directions, overrides }, category);
    const options = axisOptions({ ...state, directions, overrides }, category);
    const currentIndex = options.findIndex((option) => option.optionId === current.optionId);
    const next = options[(currentIndex + 1) % Math.max(1, options.length)];
    if (next) overrides[category] = { optionId: next.optionId, category, name: next.name, plainEffect: next.plainEffect, tokens: next.tokens, provenance: 'library' };
  }
  return {
    ...state,
    directions,
    overrides,
    history: pushHistory(state),
    lastNote: `Regenerated ${DIRECTION_CATEGORIES.length - state.locks.length - 1} unlocked categories; ${state.locks.length} lock(s) stayed exact.`,
  };
}

export function rejectDirection(state: DirectionStudioState, packId: string): DirectionStudioState {
  if (!state.directions.some((direction) => direction.packId === packId)) return { ...state, lastNote: `Direction ${packId} not found.` };
  const rejectedPacks = [...new Set([...state.rejectedPacks, packId])];
  const stateWithRejects = { ...state, rejectedPacks };
  const directions = state.directions.map((direction) => {
    if (direction.packId !== packId) return direction;
    return replacementDirection(stateWithRejects, direction) ?? direction;
  });
  const selectedRejected = activePackId(state) === packId;
  const nextSelected = selectedRejected ? (directions.find((direction) => direction.recommended && !rejectedPacks.includes(direction.packId)) ?? directions.find((direction) => !rejectedPacks.includes(direction.packId)))?.packId ?? state.selectedPackId : state.selectedPackId;
  return {
    ...state,
    rejectedPacks,
    directions,
    selectedPackId: nextSelected,
    history: pushHistory(state),
    lastNote: `Rejected ${packId}; its trait stays out of later recommendations.`,
  };
}

export function banTrait(state: DirectionStudioState, trait: string): DirectionStudioState {
  const value = trait.trim();
  if (!value) return state;
  const bannedTraits = [...new Set([...state.bannedTraits, value])];
  const leaks = (direction: DirectionModel) => `${direction.name} ${direction.summary} ${direction.reason} ${direction.tradeoff} ${direction.tokens.map((token) => `${token.name} ${token.hex}`).join(' ')}`.toLowerCase().includes(value.toLowerCase());
  const directions = state.directions.map((direction) => leaks(direction) && !state.rejectedPacks.includes(direction.packId) ? replacementDirection({ ...state, bannedTraits }, direction) ?? direction : direction);
  const selected = directions.find((direction) => direction.packId === activePackId(state));
  const selectedNext = selected && leaks(selected) ? (directions.find((direction) => !leaks(direction) && !state.rejectedPacks.includes(direction.packId))?.packId ?? state.selectedPackId) : state.selectedPackId;
  return {
    ...state,
    bannedTraits,
    directions,
    selectedPackId: selectedNext,
    history: pushHistory(state),
    lastNote: `Banned trait "${value}"; later searches and recommendations exclude it.`,
  };
}

export function moreLikeThis(state: DirectionStudioState, packId: string): DirectionStudioState {
  const weights = { ...state.weights, [packId]: Number((state.weights[packId] ?? 0) + 1) };
  return { ...state, weights, directions: state.directions.map((direction) => ({ ...direction, score: Number((direction.baseScore + (weights[direction.packId] ?? 0)).toFixed(2)) })), history: pushHistory(state), lastNote: `More like ${packId}: weight +1; locks and chosen categories stayed exact.` };
}

export function lessLikeThis(state: DirectionStudioState, packId: string): DirectionStudioState {
  const weights = { ...state.weights, [packId]: Number((state.weights[packId] ?? 0) - 1) };
  return { ...state, weights, directions: state.directions.map((direction) => ({ ...direction, score: Number((direction.baseScore + (weights[direction.packId] ?? 0)).toFixed(2)) })), history: pushHistory(state), lastNote: `Less like ${packId}: weight -1; locks and chosen categories stayed exact.` };
}

export function feedbackDirection(state: DirectionStudioState, packId: string, kind: FeedbackKind): DirectionStudioState {
  const feedback = [...state.feedback, { packId, kind }];
  const penalty = ['wrong-era', 'wrong-colors', 'wrong-type', 'wrong-layout', 'wrong-motion', 'too-much'].includes(kind) ? -1 : 1;
  const weights = { ...state.weights, [packId]: Number((state.weights[packId] ?? 0) + penalty) };
  return {
    ...state,
    feedback,
    weights,
    directions: state.directions.map((direction) => ({ ...direction, score: Number((direction.baseScore + (weights[direction.packId] ?? 0)).toFixed(2)) })),
    history: pushHistory(state),
    lastNote: `Feedback recorded: ${kind} for ${packId}; locks stayed exact.`,
  };
}

export function acceptAll(state: DirectionStudioState): DirectionStudioState {
  const recommended = state.directions.find((direction) => direction.recommended) ?? state.directions[0];
  if (!recommended) return { ...state, lastNote: 'No direction available to accept.' };
  const autoFilled = DIRECTION_CATEGORIES.map((category) => ({ label: category, value: resolveAxis({ ...state, selectedPackId: recommended.packId }, category).name }));
  return { ...state, selectedPackId: recommended.packId, accepted: true, autoFilled, stepsTaken: 1, history: pushHistory(state), lastNote: `Accepted all for ${recommended.name}; every category is auto-filled.` };
}

export function undoDirection(state: DirectionStudioState): DirectionStudioState {
  const previous = state.history[state.history.length - 1];
  if (!previous) return { ...state, lastNote: 'Nothing to undo.' };
  return { ...state, ...previous, history: state.history.slice(0, -1), lastNote: 'Undid the last design change and restored the prior DesignGraph.' };
}

export function resetToRecommended(state: DirectionStudioState): DirectionStudioState {
  const recommended = state.directions.find((direction) => direction.recommended) ?? state.directions[0];
  return {
    ...state,
    selectedPackId: state.grounding.novelComposition ? NOVEL_COMPOSITION_ID : (recommended?.packId ?? state.selectedPackId),
    startingPackId: recommended?.packId ?? state.startingPackId,
    locks: [],
    overrides: {},
    rejectedPacks: [],
    bannedTraits: [],
    hardBans: [...state.hardBans],
    weights: {},
    feedback: [],
    accepted: false,
    compare: false,
    autoFilled: [],
    stepsTaken: 0,
    history: [],
    lastNote: `Reset to the recommended ${recommended?.tier ?? ''} direction.`,
  };
}

export function compareView(state: DirectionStudioState): DirectionModel[] {
  return state.directions;
}

export function stateHash(state: DirectionStudioState): string {
  const core = {
    selectedPackId: state.selectedPackId,
    locks: [...state.locks].sort(),
    overrides: state.overrides,
    rejectedPacks: [...state.rejectedPacks].sort(),
    bannedTraits: [...state.bannedTraits].sort(),
    weights: state.weights,
    feedback: state.feedback,
    accepted: state.accepted,
    autoFilled: state.autoFilled,
    directions: state.directions,
  };
  const text = JSON.stringify(core);
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

/** Section 16: save the current composition as a versioned custom aesthetic without counting toward 50. */
export interface CustomAestheticRecord {
  id: string;
  name: string;
  version: number;
  countedInCanonical50: false;
  snapshot: Snapshot;
  description: string;
  origin: DirectionGrounding['origin'];
  creationPath?: DirectionGrounding['creationPath'];
  influences: DirectionGrounding['influences'];
  referenceRoles: DirectionGrounding['referenceRoles'];
  referenceTraitAssignments?: DirectionGrounding['referenceTraitAssignments'];
  previewArchetype: PreviewArchetype;
  provenance: string[];
  label: 'custom';
  quality: {
    description: string;
    previewArchetype: PreviewArchetype;
    paletteTokens: Array<{ name: string; hex: string }>;
    typography: Array<{ role: string; font: string }>;
    layout: string[];
    material: string[];
    motion: string[];
    effects: string[];
    sound: string[];
    copyVoice: string;
    accessibility: string[];
    imagery: string[];
    components: string[];
    bans: string[];
    suitableProductTypes: string[];
    unsuitableProductTypes: string[];
    performanceCost: string;
    implementation: string;
    provenance: Array<{ field: string; source: string }>;
  };
}

/** Section 16: save the composed direction as a versioned custom aesthetic with full quality fields; never counts toward canonical 50. */
export function saveCustomAesthetic(state: DirectionStudioState, name: string, version = 1): CustomAestheticRecord {
  const chosen = state.directions.find((direction) => direction.packId === activePackId(state)) ?? state.directions[0];
  const design = chosen ? designForPack(chosen.packId) : null;
  const roles = state.grounding.referenceRoles;
  const explicitFields = new Set(state.grounding.customValues.map((item) => item.axis));
  const fieldSources: Array<{ field: string; source: string }> = [
    ...(design ? [{ field: 'palette', source: explicitFields.has('palette') ? 'explicit/custom' : 'extracted' }] : []),
    ...(state.locks.length ? state.locks.map((axis) => ({ field: axis, source: 'edited-by-user' })) : []),
    ...(roles.length ? roles.map((role) => ({ field: `reference:${role.referenceId}`, source: `extracted (${role.role})` })) : []),
    ...(state.grounding.origin === 'description-led' ? [{ field: 'composition', source: 'inferred' }] : []),
    { field: 'missing-axes', source: 'assumed' },
    ...state.grounding.customValues.map((item) => ({ field: item.axis, source: `user-edit (${item.provenance})` })),
  ];
  return {
    id: `custom-aesthetic:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'untitled'}`,
    name: name.trim() || 'Untitled custom aesthetic',
    version,
    countedInCanonical50: false,
    label: 'custom',
    snapshot: emptySnapshot(state),
    description: chosen ? `${chosen.summary} Composed from ${state.grounding.origin} with ${state.locks.length} locked axes.` : 'Custom composition.',
    origin: state.grounding.origin,
    creationPath: state.grounding.creationPath,
    influences: state.grounding.influences,
    referenceRoles: state.grounding.referenceRoles,
    referenceTraitAssignments: state.grounding.referenceTraitAssignments,
    previewArchetype: state.archetype,
    provenance: ['user-edited composition', ...state.grounding.customValues.map((item) => `${item.axis}: ${item.provenance}`)],
    quality: {
      description: chosen ? `${chosen.summary} ${chosen.reason}` : 'Custom composition.',
      previewArchetype: state.archetype,
      paletteTokens: chosen?.tokens ?? [],
      typography: chosen?.typography ?? [],
      layout: chosen?.layout ?? [],
      material: chosen?.material ?? [],
      motion: chosen?.motion ?? [],
      effects: chosen?.effects ?? [],
      sound: design?.sound ?? [],
      copyVoice: 'Plain, direct labels from the composed direction.',
      accessibility: design?.accessibility ?? [],
      imagery: design?.traits?.slice(0, 6) ?? [],
      components: (chosen?.layout ?? []).slice(0, 4),
      bans: [...state.hardBans, ...state.bannedTraits],
      suitableProductTypes: [state.archetype],
      unsuitableProductTypes: ['regulated clinical interfaces without an explicit accessibility audit'],
      performanceCost: 'low; one-day build budget',
      implementation: 'Compile with customComposition origin, weighted influences, custom values and provenance.',
      provenance: fieldSources,
    },
  };
}

/** Section 16: apply a saved custom aesthetic snapshot to a new project without mutating the saved record. */
export function applyCustomAesthetic(saved: CustomAestheticRecord, base: DirectionStudioState): DirectionStudioState {
  const snapshot = JSON.parse(JSON.stringify(saved.snapshot));
  return {
    ...base,
    ...snapshot,
    baseInput: { ...base.baseInput, customAestheticId: saved.id },
    selectedPackId: NOVEL_COMPOSITION_ID,
    startingPackId: snapshot.startingPackId ?? (snapshot.selectedPackId !== NOVEL_COMPOSITION_ID ? snapshot.selectedPackId : base.startingPackId),
    grounding: {
      ...snapshot.grounding,
      origin: 'custom-aesthetic',
      creationPath: 'custom-aesthetic',
      savedCustomAestheticId: saved.id,
      novelComposition: true,
      closestStartingPoint: `${saved.name} (custom aesthetic v${saved.version}) — applied from your saved library.`,
    },
    history: pushHistory(base),
    lastNote: `Applied saved custom aesthetic ${saved.name} v${saved.version}; canonical 50 count unchanged.`,
  };
}

export function searchCustomAesthetics(records: CustomAestheticRecord[], query: string): CustomAestheticRecord[] {
  const needle = query.trim().toLowerCase();
  return records.map((record) => ({ ...record, label: 'custom' as const })).filter((record) => !needle || `${record.name} ${record.description} ${record.quality.description} ${record.origin}`.toLowerCase().includes(needle));
}

export function duplicateCustomAesthetic(saved: CustomAestheticRecord, name?: string): CustomAestheticRecord {
  const newName = (name?.trim() || `${saved.name} copy`).trim();
  return {
    ...JSON.parse(JSON.stringify(saved)),
    id: `custom-aesthetic:${newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32)}`,
    name: newName,
    version: 1,
    label: 'custom',
    provenance: [...saved.provenance, `duplicated from ${saved.id} v${saved.version}`],
  };
}

export function renameCustomAesthetic(saved: CustomAestheticRecord, name: string): CustomAestheticRecord {
  const newName = name.trim() || saved.name;
  return {
    ...JSON.parse(JSON.stringify(saved)),
    id: `custom-aesthetic:${newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32)}`,
    name: newName,
  };
}

export function exportCustomAesthetic(saved: CustomAestheticRecord): string {
  return JSON.stringify({ format: 'vortex-custom-aesthetic', version: 1, record: saved }, null, 2);
}

export function deleteCustomAesthetic(saved: CustomAestheticRecord): { deleted: true; id: string; snapshotKeptByProjects: true } {
  return { deleted: true, id: saved.id, snapshotKeptByProjects: true };
}

/** Section 16: mix a saved custom aesthetic's palette marks into another composition without losing the custom origin. */
export function mixCustomAesthetic(base: DirectionStudioState, saved: CustomAestheticRecord): DirectionStudioState {
  const tokens = saved.quality.paletteTokens;
  if (!tokens.length || base.locks.includes('palette')) return { ...base, lastNote: `Saved custom ${saved.name} kept as influence; palette locked or empty.` };
  const overrides = {
    ...base.overrides,
    palette: {
      optionId: `custom:mix:${saved.id}`,
      category: 'palette' as DirectionCategory,
      name: `${saved.name} palette influence`,
      plainEffect: `Mixed with saved custom aesthetic ${saved.name} v${saved.version}; custom provenance kept.`,
      sourcePackId: base.selectedPackId,
      tokens: tokens.map((token) => `${token.name}: ${token.hex}`),
      provenance: 'custom' as const,
    },
  };
  return {
    ...base,
    overrides,
    selectedPackId: NOVEL_COMPOSITION_ID,
    startingPackId: base.startingPackId ?? activePackId(base),
    grounding: {
      ...base.grounding,
      origin: 'mixed',
      creationPath: 'custom-aesthetic',
      customValues: [...base.grounding.customValues.filter((item) => item.axis !== 'palette'), { axis: 'palette', value: `${saved.name} v${saved.version}`, provenance: 'custom' }],
      savedCustomAestheticId: saved.id,
      novelComposition: true,
      influences: [...base.grounding.influences, { name: saved.id, weight: 0.25 }].slice(0, 4),
    },
    history: pushHistory(base),
    lastNote: `Mixed saved custom ${saved.name} v${saved.version} into palette; provenance custom.`,
  };
}

/** Section 16: user enters a novel axis value not in the library; it stays custom and is never replaced by a preset. */
export function setCustomAxis(state: DirectionStudioState, category: DirectionCategory, value: string, tokens: string[]): DirectionStudioState {
  const clean = value.trim();
  if (!clean) return { ...state, lastNote: 'Enter a custom value name first.' };
  if (state.locks.includes(category)) return { ...state, lastNote: `${category} is locked; custom value not applied.` };
  const override: AxisOverride = {
    optionId: `custom:${category}:${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`,
    category,
    name: clean,
    plainEffect: `Custom ${category} value: ${clean}. Kept as custom, not replaced by the nearest preset.`,
    sourcePackId: state.selectedPackId,
    tokens: tokens.length ? tokens : [clean],
    provenance: 'custom',
  };
  const customValues = [...state.grounding.customValues.filter((item) => item.axis !== category), { axis: category, value: clean, provenance: 'custom' }];
  const nextOrigin = state.grounding.origin === 'preset' ? 'mixed' : state.grounding.origin;
  return {
    ...state,
    overrides: { ...state.overrides, [category]: override },
    selectedPackId: NOVEL_COMPOSITION_ID,
    startingPackId: state.startingPackId ?? activePackId(state),
    grounding: { ...state.grounding, customValues, origin: nextOrigin, novelComposition: true },
    history: pushHistory(state),
    lastNote: `Custom ${category} value "${clean}" kept as custom; provenance custom.`,
  };
}

/** Section 16: weighted hybrid recomposes direction order, axis choices and previews from three weighted influences while preserving locks and bans. */
export function composeHybrid(state: DirectionStudioState, influences: Array<{ id?: string; name: string; weight: number }>): DirectionStudioState {
  const normalized = normalizeInfluences(influences);
  if (normalized.length < 2) return { ...state, lastNote: 'Add at least two weighted influences for a hybrid.' };
  const packFor = (name: string) => name === 'pixel-16bit' ? { id: 'pixel-16bit', name: 'Pixel Arcade' } : name === 'analog-synth-panel' ? { id: 'analog-hardware', name: 'Analog hardware panel' } : STYLE_SPECS.find((spec) => spec.id === name || spec.name === name);
  const ranked = normalized
    .map((item) => ({ ...item, spec: packFor(item.name) }))
    .filter((item): item is typeof item & { spec: NonNullable<ReturnType<typeof packFor>> } => Boolean(item.spec))
    .sort((a, b) => b.weight - a.weight);
  const repairs: string[] = [];
  const chosen: typeof ranked = [];
  for (const item of ranked) {
    if (state.hardBans.some((ban) => item.spec.id.toLowerCase().includes(ban.toLowerCase()) || String(item.spec.name ?? '').toLowerCase().includes(ban.toLowerCase()) || packLeaks(item.spec.id, [ban]).length)) {
      repairs.push(`${item.spec.name} leaks a hard ban; weight moved to the next influence.`);
      continue;
    }
    if (!chosen.some((c) => c.spec.id === item.spec.id)) chosen.push(item);
  }
  if (chosen.length < 2) return { ...state, lastNote: 'No valid hybrid influences remain after ban repair.' };
  const tiers: DirectionTier[] = ['Safe', 'Bold', 'Wild'];
  const existing = new Map(state.directions.map((direction) => [direction.packId, direction]));
  const orderedIds: string[] = [];
  for (const item of chosen) {
    if (orderedIds.length >= 3) break;
    if (!orderedIds.includes(item.spec.id)) orderedIds.push(item.spec.id);
  }
  for (const direction of state.directions) {
    if (orderedIds.length >= 3) break;
    if (!orderedIds.includes(direction.packId) && !state.rejectedPacks.includes(direction.packId)) orderedIds.push(direction.packId);
  }
  const directions = orderedIds.slice(0, 3).map((packId, index) => {
    const tier = tiers[index];
    const old = existing.get(packId);
    const design = designForPack(packId);
    const weight = chosen.find((item) => item.spec.id === packId)?.weight ?? 0;
    const mixLine = normalized.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ');
    const base: DirectionModel = old ?? {
      ...state.directions[index],
      id: `${packId}-${tier.toLowerCase()}`,
      packId,
      tier,
      name: design.aestheticName,
      tokens: design.tokens.map((token) => ({ name: token.name, hex: token.hex })),
      typography: design.typography.map((role) => ({ role: role.role, font: role.font })),
      layout: design.layout,
      material: design.material,
      motion: design.motion,
      effects: design.effects,
      preview: makePreview(state.archetype, tier, packId, design.aestheticName, contentFor(state.archetype, state.directions[0]?.content.productTitle ?? 'Project'), design.aestheticSummary),
    };
    return {
      ...base,
      id: `${packId}-${tier.toLowerCase()}`,
      tier,
      recommended: index === 0,
      summary: `Weighted hybrid ${mixLine}: ${base.summary}`,
      reason: `${design.aestheticName} carries ${Math.round(weight * 100)}% of the hybrid weight.${repairs.length ? ` Repairs: ${repairs.join(' ')}` : ''}`,
      score: Number(((base.baseScore ?? base.score) + weight * 3).toFixed(2)),
      preview: makePreview(state.archetype, tier, packId, design.aestheticName, base.content, `Weighted hybrid ${mixLine}. ${base.summary}`),
    };
  });
  const top = designForPack(directions[0].packId);
  const overrides = { ...state.overrides };
  if (!state.locks.includes('aesthetic')) {
    overrides.aesthetic = {
      optionId: `hybrid:aesthetic:${normalized.map((item) => item.name).join('+')}`,
      category: 'aesthetic',
      name: `Weighted hybrid: ${normalized.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(' + ')}`,
      plainEffect: `Weighted hybrid influences: ${normalized.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ')}. Top influence sets the starting traits; the composition is not one canonical aesthetic.`,
      sourcePackId: directions[0].packId,
      tokens: [...normalized.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`), ...top.tokens.slice(0, 3).map((token) => `${token.name}: ${token.hex}`)],
      provenance: 'custom',
    };
  }
  if (!state.locks.includes('palette')) {
    overrides.palette = {
      ...baseAxisValue({ ...state, selectedPackId: directions[0].packId }, 'palette'),
      plainEffect: `Palette from top-weighted influence ${normalized[0].name} (${Math.round(normalized[0].weight * 100)}%); weighted hybrid, not a preset snap.`,
      provenance: 'custom',
    };
  }
  return {
    ...state,
    directions,
    selectedPackId: NOVEL_COMPOSITION_ID,
    startingPackId: directions[0].packId,
    overrides,
    grounding: {
      ...state.grounding,
      origin: 'hybrid',
      creationPath: 'hybrid',
      influences: normalized,
      novelComposition: true,
      closestStartingPoint: `Closest starting point: ${top.aestheticName} — a suggestion; the hybrid stays the selected composition.`,
    },
    history: pushHistory(state),
    lastNote: `Weighted hybrid composed: ${normalized.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ')}.${repairs.length ? ` Repairs: ${repairs.join(' ')}` : ''}`,
  };
}

/** Section 16 mutation checks: validate composition invariants; return failures so mutated objects fail tests. */
export function validateCustomComposition(cc: { origin: string; influences: Array<{ name: string; weight: number }>; referenceTraitAssignments?: Array<{ referenceId: string; role: string; fields: string[] }>; customValues: Array<{ axis: string; value: string; provenance: string }>; customAestheticId?: string; novelComposition?: boolean; provenance?: string[]; closestStartingPoint?: string }): string[] {
  const failures: string[] = [];
  const origins = ['preset', 'reference-led', 'description-led', 'category-led', 'hybrid', 'custom-aesthetic', 'mixed'];
  if (!origins.includes(cc.origin)) failures.push(`unknown origin ${cc.origin}`);
  if ((cc.origin === 'hybrid' || cc.origin === 'mixed') && cc.influences.length < 2) failures.push('weighted influences dropped');
  const total = cc.influences.reduce((sum, item) => sum + item.weight, 0);
  if (cc.influences.length && Math.abs(total - 1) > 0.02) failures.push(`influence weights not normalised (${total})`);
  if (cc.influences.some((item) => !(item.weight > 0))) failures.push('non-positive influence weight');
  if (cc.origin === 'hybrid' && !/hybrid/i.test(cc.closestStartingPoint ?? cc.origin)) failures.push('hybrid not identified');
  for (const role of cc.referenceTraitAssignments ?? []) {
    const allowed = roleFields(role.role);
    if (role.fields.some((field) => !allowed.includes(field))) failures.push(`reference ${role.referenceId} leaks traits outside role ${role.role}`);
  }
  if (cc.customValues.length && !cc.customValues.every((item) => item.provenance && item.provenance !== 'library')) failures.push('custom provenance lost');
  if (cc.customValues.length && (cc.origin === 'preset' || cc.origin === 'description-led' || cc.origin === 'category-led') && !cc.novelComposition) failures.push('custom composition marked as preset');
  if ((cc.origin === 'preset' || cc.origin === 'description-led' || cc.origin === 'category-led') && cc.novelComposition === false && cc.customValues.length) failures.push('novel composition forced to nearest preset');
  if ((cc.origin === 'hybrid' || cc.origin === 'custom-aesthetic' || cc.origin === 'mixed') && cc.novelComposition === false) failures.push('novel composition forced to nearest preset');
  if (cc.novelComposition && !(cc as { composedBase?: unknown }).composedBase) failures.push('novel composition has no composed base');
  return failures;
}

function colourTokensFromStrings(tokens: string[], baseTokens: ReturnType<typeof designForPack>['tokens']) {
  const byName = new Map(baseTokens.map((token) => [token.name.toLowerCase(), { ...token }]));
  const hexes: string[] = [];
  for (const raw of tokens) {
    const trimmed = raw.trim();
    const hexMatch = trimmed.match(/#[0-9a-fA-F]{6}/);
    if (!hexMatch) continue;
    const nameMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9_-]*)\s*:/);
    if (nameMatch) {
      const key = nameMatch[1].toLowerCase();
      if (byName.has(key)) byName.get(key)!.hex = hexMatch[0].toUpperCase();
      else hexes.push(hexMatch[0].toUpperCase());
    } else {
      hexes.push(hexMatch[0].toUpperCase());
    }
  }
  const order = ['ground', 'surface', 'ink', 'soft', 'accent', 'line'];
  for (const hex of hexes) {
    const next = order.find((name) => !tokens.some((raw) => raw.toLowerCase().includes(`${name}:`) && raw.toLowerCase().includes(hex.toLowerCase())) && byName.has(name) && !byName.get(name)!.hex.toUpperCase().includes(hex));
    if (next) byName.get(next)!.hex = hex;
  }
  return [...byName.values()];
}

function composedBaseFor(state: DirectionStudioState, novel: boolean) {
  if (!novel) return undefined;
  const selectedId = activePackId(state) || 'minimal-utility';
  const baseDesign = designForPack(selectedId);
  const assignmentList = state.grounding.referenceTraitAssignments ?? [];
  const records = buildReferenceRecords();
  // Weighted influences are the source for each novel axis, not a silent copy of the
  // selected starting direction. For non-hybrid briefs the labelled directions provide
  // the weights; for hybrids the user weights decide which pack contributes each axis.
  const weightedPacks = state.grounding.influences
    .map((item) => ({ ...item, design: designForPack(item.name) }))
    .filter((item) => item.design)
    .sort((a, b) => b.weight - a.weight);
  const influenceSource = state.grounding.origin === 'hybrid'
    ? `weighted hybrid: ${state.grounding.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ')}`
    : `composed from ${state.grounding.origin} signals; weighted sources: ${state.grounding.influences.map((item) => `${item.name} ${Math.round(item.weight * 100)}%`).join(', ') || selectedId}`;
  const axisPack = (index: number) => weightedPacks.length ? weightedPacks[Math.min(index, weightedPacks.length - 1)] : null;
  const axisDesign = (index: number) => axisPack(index)?.design ?? baseDesign;
  const axisSource = (index: number, label: string) => axisPack(index) ? `${label} from weighted influence ${axisPack(index)!.name} ${Math.round(axisPack(index)!.weight * 100)}%` : `${label} from brief signals and starting suggestion ${selectedId}`;
  const axisSources: Record<string, string> = {};
  let paletteSource = influenceSource;
  let paletteName = axisDesign(0).paletteName;
  let tokens = axisDesign(0).tokens.map((token) => ({ ...token }));
  const paletteOverride = state.overrides.palette;
  if (paletteOverride && paletteOverride.provenance !== 'library') {
    if (paletteOverride.tokens.some((token) => /#[0-9a-fA-F]{6}/.test(token))) {
      tokens = colourTokensFromStrings(paletteOverride.tokens, tokens);
      const prefix = paletteOverride.provenance === 'custom' ? `custom axis palette: ${paletteOverride.name}` : `palette override: ${paletteOverride.name}`;
      paletteSource = state.grounding.origin === 'hybrid' ? `${paletteSource}; ${prefix}` : prefix;
      paletteName = paletteOverride.name;
    }
  }
  const colourAssignments = assignmentList.filter((item) => item.fields.includes('colour') && !/reject|avoid/i.test(item.role));
  const colourSources: string[] = [];
  for (const assignment of colourAssignments) {
    const record = records.find((item) => item.id === assignment.referenceId);
    if (!record) continue;
    tokens = colourTokensFromStrings(record.tokens, tokens);
    paletteName = `${record.name} (${assignment.role})`;
    colourSources.push(`reference ${record.id} role ${assignment.role} (${assignment.fields.includes('colour') && assignment.fields.length === 1 ? 'colour only' : 'colour traits'}): ${record.name}`);
  }
  if (colourSources.length) paletteSource = colourSources.join('; ');
  axisSources.palette = paletteSource;

  const roleTraits = (field: string) => assignmentList
    .filter((item) => item.fields.includes(field) && !/reject|avoid/i.test(item.role))
    .map((item) => {
      const record = records.find((row) => row.id === item.referenceId);
      return record ? `Reference ${record.id} (${item.role}) ${field}: ${field === 'type' ? record.traits.typeFeel : field === 'layout' ? record.traits.layoutShape : field === 'material' ? record.traits.material : field === 'motion' ? record.traits.componentShape : record.traits.effects}` : null;
    })
    .filter(Boolean) as string[];

  const typography = axisDesign(0).typography.map((role) => ({ ...role }));
  const typographySource = [axisSource(0, 'typography')];
  const typeRoles = roleTraits('type');
  if (typeRoles.length) {
    const display = typography.find((role) => /display/i.test(role.role));
    if (display) display.usage = `${display.usage} ${typeRoles.join('; ')}`;
    typographySource.push(typeRoles.join('; '));
  }
  const typographyOverride = state.overrides.typography;
  if (typographyOverride && typographyOverride.provenance === 'custom') {
    const display = typography.find((role) => /display/i.test(role.role));
    if (display) display.font = typographyOverride.name;
    typographySource.push(`custom axis typography: ${typographyOverride.name}`);
  }
  axisSources.typography = typographySource.join('; ');

  const layoutSource = [axisSource(1, 'layout')];
  const layout = [...axisDesign(1).layout];
  const layoutRoles = roleTraits('layout');
  if (layoutRoles.length) { layout.push(...layoutRoles); layoutSource.push(layoutRoles.join('; ')); }
  const layoutOverride = state.overrides.layout;
  if (layoutOverride && layoutOverride.provenance === 'custom') { layout.unshift(layoutOverride.name, ...layoutOverride.tokens); layoutSource.push(`custom axis layout: ${layoutOverride.name}`); }
  axisSources.layout = layoutSource.join('; ');

  const materialSource = [axisSource(1, 'material')];
  const material = [...axisDesign(1).material];
  const materialRoles = roleTraits('material');
  if (materialRoles.length) { material.push(...materialRoles); materialSource.push(materialRoles.join('; ')); }
  const materialOverride = state.overrides.material;
  if (materialOverride && materialOverride.provenance === 'custom') { material.unshift(materialOverride.name); materialSource.push(`custom axis material: ${materialOverride.name}`); }
  axisSources.material = materialSource.join('; ');

  const motionSource = [axisSource(2, 'motion')];
  const motion = [...axisDesign(2).motion];
  const motionRoles = roleTraits('motion');
  if (motionRoles.length) { motion.push(...motionRoles); motionSource.push(motionRoles.join('; ')); }
  const motionOverride = state.overrides.motion;
  if (motionOverride && motionOverride.provenance === 'custom') { motion.unshift(motionOverride.name); motionSource.push(`custom axis motion: ${motionOverride.name}`); }
  axisSources.motion = motionSource.join('; ');

  const effectsSource = [axisSource(0, 'effects')];
  const effects = [...axisDesign(0).effects];
  const mechanicRoles = roleTraits('mechanics');
  if (mechanicRoles.length) { effects.push(...mechanicRoles); effectsSource.push(mechanicRoles.join('; ')); }
  const effectsOverride = state.overrides.effects;
  if (effectsOverride && effectsOverride.provenance === 'custom') { effects.unshift(effectsOverride.name, ...effectsOverride.tokens); effectsSource.push(`custom axis effects: ${effectsOverride.name}`); }
  axisSources.effects = effectsSource.join('; ');

  return {
    aestheticName: `Custom composition (${state.grounding.origin})`,
    paletteName,
    paletteSource,
    startingSuggestion: state.directions[0]?.name ?? baseDesign.aestheticName,
    tokens,
    typography,
    layout,
    material,
    motion,
    effects,
    axisSources,
  };
}

/** Build a compile input patch from the resolved studio state for direction-aware compilation. */
export function directionCompilePatch(state: DirectionStudioState): {
  stylePackId?: string;
  librarySelections: Array<{ id: string; name: string; category: string; trait: string; locked: boolean }>;
  customComposition: {
    origin: string;
    creationPath?: string;
    influences: Array<{ name: string; weight: number }>;
    referenceTraitAssignments: Array<{ referenceId: string; role: string; fields: string[] }>;
    customValues: Array<{ axis: string; value: string; provenance: string }>;
    closestStartingPoint: string;
    customAestheticId?: string;
    novelComposition: boolean;
    composedBase?: ReturnType<typeof composedBaseFor>;
    provenance: string[];
  };
} {
  const librarySelections: Array<{ id: string; name: string; category: string; trait: string; locked: boolean }> = [];
  const customValues = [...state.grounding.customValues];
  for (const category of DIRECTION_CATEGORIES) {
    const override = state.overrides[category];
    if (!override) continue;
    if (override.provenance === 'custom') {
      const entry = { axis: category, value: override.name, provenance: 'custom' };
      const at = customValues.findIndex((item) => item.axis === category);
      if (at >= 0) customValues[at] = entry; else customValues.push(entry);
      continue;
    }
    if (String(override.optionId).startsWith('pack:') || String(override.optionId).startsWith('mix:') || String(override.optionId).startsWith('hybrid:')) continue;
    const option = buildAllCurrentOptions().find((item) => item.id === override.optionId);
    if (option) librarySelections.push({ id: option.id, name: option.name, category: option.category, trait: option.distinctTrait, locked: state.locks.includes(category) });
  }
  const refs = state.baseInput.referenceSelections ?? [];
  const assignments = state.grounding.referenceTraitAssignments?.length
    ? state.grounding.referenceTraitAssignments
    : refs.map((item) => ({ referenceId: item.id, role: item.role, fields: roleFields(item.role) }));
  const novel = state.grounding.novelComposition ?? state.grounding.origin !== 'preset';
  const composedBase = composedBaseFor(state, novel);
  return {
    ...(state.selectedPackId && !novel ? { stylePackId: state.selectedPackId } : {}),
    librarySelections,
    customComposition: {
      origin: state.grounding.origin,
      creationPath: state.grounding.creationPath,
      influences: state.grounding.influences,
      referenceTraitAssignments: assignments,
      customValues,
      closestStartingPoint: state.grounding.closestStartingPoint,
      ...(state.grounding.savedCustomAestheticId ? { customAestheticId: state.grounding.savedCustomAestheticId } : {}),
      novelComposition: novel,
      ...(composedBase ? { composedBase } : {}),
      provenance: ['composition-origin', ...customValues.map((item) => `${item.axis}:${item.provenance}`), ...assignments.map((item) => `reference:${item.referenceId}:${item.role}`)],
    },
  };
}
