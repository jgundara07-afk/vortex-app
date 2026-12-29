// Three coherent design directions (Gate 2, delta 15.1 / 20.8). Exactly three directions
// that differ in concept (style pack, screen archetype, type stance, layout stance), obey
// the explicit colour bans and the one-day scope, and mark one recommended pick with a reason.
// Deterministic rules only; no model lane.
import type { ArchitectureGraph, Signal, VortexGraph } from './types.ts';
import { STYLE_SPECS, styleSpecById, buildStylePack } from './packs/style/index.ts';
import { buildPixel16Bit } from './packs/style/pixel16bit.ts';

export interface DirectionBanExclusion {
  stylePackId: string;
  name: string;
  term: string;
}

export interface DirectionRunnerUp {
  stylePackId: string;
  name: string;
  score: number;
  margin: number;
  difference: string;
}

export interface DirectionRankingReason {
  signals: string[];
  traitsMatched: string[];
  banFiltering: {
    terms: string[];
    applied: boolean;
    excluded: DirectionBanExclusion[];
    leaked: string[];
  };
  weightChanges: Array<{ trait: string; delta: number }>;
  weightSummary?: string;
  score: number;
  runnerUp: DirectionRunnerUp | null;
  summary: string;
}

export interface DesignDirection {
  id: string;
  name: string;
  stylePackId: string;
  summary: string;
  screenArchetype: string;
  typeStance: string;
  layoutStance: string;
  tradeoff: string;
  recommended: boolean;
  reason: string;
  ranking: DirectionRankingReason;
  priority: number;
}

const PACK_ORDER = ['pixel-16bit', ...STYLE_SPECS.map((s) => s.id)];

/** Domain defaults: the first choice is the recommended pack when the look is not explicit. */
const DOMAIN_DEFAULTS: Record<string, string[]> = {
  'learning-game': ['pixel-16bit', 'bright-playful', 'editorial-paper'],
  'music-library': ['dark-calm', 'red-black-beige', 'minimal-utility'],
  'booking-service': ['minimal-utility', 'warm-editorial', 'bright-playful'],
  'campaign-outreach': ['avalanche-ink', 'minimal-utility', 'editorial-paper'],
  'generic-web-app': ['minimal-utility', 'editorial-paper', 'bright-playful'],
};

const ARCHETYPES: Record<string, string[]> = {
  game: ['world map plus single quest scene', 'one quest column with side progress', 'chapter cards with a stage strip'],
  player: ['persistent mini-player with library shelf', 'library-first list with a full-width player', 'album object pages with a queue rail'],
  workflow: ['agenda list with a right-side booking drawer', 'calendar-first desk with day columns', 'single-step booking wizard with a summary card'],
  storefront: ['product grid with a persistent cart row', 'editorial product list with detail sheets', 'one-page catalogue with pick-up slots'],
  tracker: ['single list with a quick-add bar', 'two-pane lists with a detail sheet', 'week board with check-off rows'],
  'non-software': [],
};

const TYPE_STANCES: Record<string, string> = {
  'pixel-16bit': 'Press Start 2P display, Nunito body, IBM Plex Mono numbers',
  'red-black-beige': 'Fraunces serif display, Inter body, IBM Plex Mono catalogue labels',
  'analog-hardware': 'Archivo headings, JetBrains Mono legends, Inter help text',
  'editorial-paper': 'Fraunces headlines, Source Serif 4 body, IBM Plex Mono metadata',
  'dark-calm': 'Space Grotesk headings, system-ui body, IBM Plex Mono labels',
  'bright-playful': 'Nunito display and body, Archivo labels',
  brutalist: 'Archivo Black headlines, Archivo body, JetBrains Mono indices',
  'minimal-utility': 'Instrument Sans headings, Inter body, IBM Plex Mono meta',
  cinematic: 'Instrument Sans titles, Inter body, IBM Plex Mono credits',
  handmade: 'Fraunces display, Nunito body, IBM Plex Mono tags',
  'retro-computer': 'Archivo window titles, Inter body, IBM Plex Mono menus',
  'swiss-editorial': 'Archivo headlines, Inter body, IBM Plex Mono grid indices',
  'avalanche-ink': 'Archivo display and body, IBM Plex Mono labels and numerals',
};

const LAYOUT_STANCES: Record<string, string> = {
  'pixel-16bit': '480 by 270 pixel stage scaled to fit, HUD at edges, answer panel below',
  'red-black-beige': 'One centred object per view with wide margins and hairline rules',
  'analog-hardware': 'Dense module grid with amber value wells and keyboard controls',
  'editorial-paper': 'Single reading column with a ruled index and mono metadata',
  'dark-calm': 'One calm surface, sparse panels, one accent action',
  'bright-playful': 'Rounded cards in a single column with one big coral action',
  brutalist: 'Exposed 12-column grid with heavy rules and square buttons',
  'minimal-utility': 'White sheets on an off-white canvas with airy rows',
  cinematic: 'Letterboxed media stage with credits below and no floating controls',
  handmade: 'Cut-paper cards with hard offset shadows and typed tags',
  'retro-computer': 'Window panels with blue title bars and beveled borders',
  'swiss-editorial': 'Flush-left 12-column grid with one red signal block',
  'avalanche-ink': 'Campaign rail beside a next-action queue, solid blocks with hard borders and a goggles hero',
};

const TRADEOFFS: Record<string, string> = {
  'pixel-16bit': 'Most distinctive and game-like, but pixel type needs careful sizing and the procedural assets take the longest to build.',
  'red-black-beige': 'Strongest object-first mood, but it reads quiet for high-energy or high-density screens.',
  'analog-hardware': 'Feels precise and physical, but dark panels and many controls cost more effort on phone widths.',
  'editorial-paper': 'Best for reading and long content, but weaker for dense controls and live media.',
  'dark-calm': 'Calm and focused, but low-contrast risk grows if extra accent colours creep in.',
  'bright-playful': 'Fastest to understand and friendliest, but can feel too light for serious or dense tools.',
  brutalist: 'Most opinionated and fast to lay out, but harsh for beginners, long text and calm domains.',
  'minimal-utility': 'Safest and quickest to build, but the least memorable and weakest for playful brands.',
  cinematic: 'Memorable for stories and media, but dark and poor for dense forms or bright daytime tasks.',
  handmade: 'Warm and human, but rotated tags and texture must stay restrained to keep readability.',
  'retro-computer': 'Fun and clear for desktop tools, but beige windows feel dated for modern consumer apps.',
  'swiss-editorial': 'Sharp and credible for data and content, but cold for playful or handmade briefs.',
  'avalanche-ink': 'Memorable print-and-ink character with a hard three-colour limit, but texture must stay light so campaign queues stay readable.',
};

/** Explicit ban terms from ban signals and anti-vision answers, for inspectable ban filtering. */
export function rankingBanTerms(graph: VortexGraph): string[] {
  const raw: string[] = [];
  for (const signal of graph.bans) raw.push(signal.value);
  for (const answer of graph.answers) {
    if (answer.id === 'antiVision' && answer.text.toLowerCase() !== 'none' && answer.text.trim()) raw.push(answer.text);
  }
  const terms: string[] = [];
  for (const chunk of raw.join(',').split(/[,;.]|\band\b/i)) {
    const cleaned = chunk.trim().replace(/^(?:no|not|never|avoid|without|ban)\s+/i, '').trim().toLowerCase();
    if (cleaned.length >= 2 && !terms.includes(cleaned)) terms.push(cleaned);
  }
  return terms.slice(0, 12);
}

function packHaystack(packId: string): string {
  const design = packId === 'pixel-16bit' ? buildPixel16Bit() : buildStylePack(packId);
  return `${design.aestheticName} ${design.aestheticSummary} ${design.paletteName} ${(design.traits ?? []).join(' ')} ${design.tokens.map((t) => `${t.name} ${t.role}`).join(' ')}`;
}

function packCarriesTerm(packId: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(packHaystack(packId));
}

function wordsOf(text: string): string[] {
  return [...new Set(text.toLowerCase().match(/[a-z]{3,}/g) ?? [])];
}

function packFacts(packId: string, briefWords: Set<string>, cueWords: string[], recommended: boolean) {
  const design = packId === 'pixel-16bit' ? buildPixel16Bit() : buildStylePack(packId);
  const matchedTraits = (design.traits ?? []).filter((trait) => wordsOf(trait).some((word) => briefWords.has(word)));
  const haystack = packHaystack(packId).toLowerCase();
  const cueHits = cueWords.filter((word) => haystack.includes(word));
  const score = Number((1 + matchedTraits.length * 0.5 + cueHits.length * 0.25 + (recommended ? 0.75 : 0)).toFixed(2));
  return { design, matchedTraits, cueHits, score, traitsMatched: [...new Set([design.aestheticName, ...matchedTraits.slice(0, 4)])] };
}

function bannedColours(signals: Signal[]): string[] {
  const banned: string[] = [];
  const colours = ['purple', 'magenta', 'violet', 'pink', 'red', 'crimson', 'green', 'blue', 'yellow', 'orange', 'beige', 'cream', 'white', 'black'];
  for (const s of signals) {
    if (s.kind !== 'ban') continue;
    for (const c of colours) {
      if (new RegExp(`\\b(?:no|not|never|avoid|without|ban)\\b[^.;,]*\\b${c}\\b|\\b${c}\\b\\s*(?:is|are)?\\s*(?:banned|forbidden|out)`, 'i').test(s.value)) banned.push(c);
    }
  }
  return [...new Set(banned)];
}

/** True when a style pack has no token, role, palette name or summary that carries a banned colour. */
export function packObeysColourBans(packId: string, bans: string[]): boolean {
  if (bans.length === 0) return true;
  const design = packId === 'pixel-16bit' ? buildPixel16Bit() : buildStylePack(packId);
  const haystack = `${design.aestheticName} ${design.aestheticSummary} ${design.paletteName} ${design.tokens.map((t) => `${t.name} ${t.role}`).join(' ')}`.toLowerCase();
  return !bans.some((b) => new RegExp(`\\b${b}\\b`).test(haystack));
}

function oneDaySafe(packId: string, architecture: ArchitectureGraph, timebox: string): boolean {
  const short = /one hour|1 hour|one day|1 day/i.test(timebox);
  if (!short) return true;
  const design = packId === 'pixel-16bit' ? buildPixel16Bit() : buildStylePack(packId);
  // A direction must not add screens beyond the domain's one-day screen count.
  return design.layout.length > 0 && architecture.screens.length <= 12;
}

function candidatesFor(graph: VortexGraph): string[] {
  const lookPack = graph.design.packId && graph.design.packId !== 'default-clean' ? graph.design.packId : null;
  const shape = graph.classification.shape;
  const domainPack = graph.domainPackIds[0];
  const defaults = domainPack === 'generic-web-app'
    ? (DOMAIN_DEFAULTS[shape] ?? DOMAIN_DEFAULTS['generic-web-app'])
    : (DOMAIN_DEFAULTS[domainPack] ?? DOMAIN_DEFAULTS['generic-web-app']);
  const cleanDefaults = defaults.map((id) => (id === 'warm-editorial' ? 'handmade' : id));
  const ordered: string[] = [];
  if (lookPack) ordered.push(lookPack);
  if (shape === 'game' && !ordered.includes('pixel-16bit')) ordered.unshift('pixel-16bit');
  for (const id of cleanDefaults) if (!ordered.includes(id)) ordered.push(id);
  for (const id of PACK_ORDER) if (!ordered.includes(id)) ordered.push(id);
  return ordered;
}

/** Build exactly three coherent directions from the compiled graph. Non-software gets none. */
export function buildDirections(graph: VortexGraph): { directions: DesignDirection[]; hiddenReason?: string } {
  if (graph.classification.shape === 'non-software' || graph.architecture.redirect?.length) {
    return { directions: [], hiddenReason: 'This is not a software idea. No design directions are shown; the redirect block stays unchanged.' };
  }
  const timebox = graph.answers.find((a) => a.id === 'time')?.text ?? '';
  const shape = graph.classification.shape;
  const archetypes = ARCHETYPES[shape] ?? ARCHETYPES.tracker;
  const banTerms = rankingBanTerms(graph);
  const colourBans = bannedColours(graph.signals);
  const allBans = [...new Set([...banTerms, ...colourBans])];
  const leaksFor = (packId: string) => allBans.filter((term) => packCarriesTerm(packId, term));
  const pool = candidatesFor(graph).filter((id) => leaksFor(id).length === 0 && oneDaySafe(id, graph.architecture, timebox));
  const chosen: string[] = [];
  for (const id of pool) {
    if (chosen.length >= 3) break;
    // Prefer a different archetype family: domain default packs are distinct enough; skip packs whose layout stance equals an earlier one.
    if (chosen.some((c) => LAYOUT_STANCES[c] === LAYOUT_STANCES[id])) continue;
    chosen.push(id);
  }
  // If bans removed too many packs, relax the archetype-difference rule but never the ban rule.
  for (const id of pool) {
    if (chosen.length >= 3) break;
    if (!chosen.includes(id)) chosen.push(id);
  }
  const blocked: DirectionBanExclusion[] = [];
  for (const id of candidatesFor(graph)) {
    if (chosen.includes(id)) continue;
    const term = leaksFor(id)[0];
    if (term) blocked.push({ stylePackId: id, name: buildStylePack(id).aestheticName, term });
  }
  const lookText = graph.answers.find((a) => a.id === 'look')?.text?.trim() ?? '';
  const buildText = graph.answers.find((a) => a.id === 'build')?.text?.trim() ?? '';
  const cueWords = wordsOf(lookText || buildText).filter((word) => !allBans.some((term) => term.includes(word) || word.includes(term))).slice(0, 6);
  const signals = [...graph.bans.map((ban) => `ban: ${ban.value}`), ...cueWords.map((word) => `cue: ${word}`)];
  if (signals.length === 0) signals.push(lookText || buildText || 'brief intent');
  const briefText = [lookText, buildText, ...graph.domainPackIds, shape].join(' ');
  const briefWords = new Set(wordsOf(briefText));
  const directions: DesignDirection[] = chosen.map((id, index) => {
    const design = buildStylePack(id);
    const name = design.aestheticName;
    const archetype = archetypes[index % Math.max(1, archetypes.length)] ?? 'single-column task flow';
    const matchedTraits = (design.traits ?? []).filter((trait) => wordsOf(trait).some((word) => briefWords.has(word)));
    const traitsMatched = [...new Set([name, ...matchedTraits.slice(0, 4)])];
    return {
      id: `${id}-${index + 1}`,
      name,
      stylePackId: id,
      summary: design.aestheticSummary,
      screenArchetype: archetype,
      typeStance: TYPE_STANCES[id] ?? design.typography.map((t) => `${t.role} ${t.font}`).join(', '),
      layoutStance: LAYOUT_STANCES[id] ?? design.layout[0],
      tradeoff: TRADEOFFS[id] ?? design.compatConflicts?.[0] ?? 'No trade-off recorded.',
      recommended: false,
      reason: '',
      ranking: { signals, traitsMatched, banFiltering: { terms: allBans, applied: allBans.length > 0, excluded: blocked, leaked: leaksFor(id) }, weightChanges: [], score: 0, runnerUp: null, summary: '' },
      priority: index + 1,
    };
  });
  // Mark exactly one recommended pick.
  const preferred = directions.find((d) => d.stylePackId === graph.design.packId && graph.design.packId !== 'default-clean') ?? directions[0];
  if (preferred) {
    preferred.recommended = true;
    const explicitLook = lookText;
    preferred.reason = graph.design.packId === preferred.stylePackId && explicitLook
      ? `Matches the look you asked for ("${explicitLook.slice(0, 90)}") and keeps the one-day scope.`
      : `Default fit for ${graph.domainPackIds[0]} in ${shape} shape: ${preferred.tradeoff.split(',')[0]}.`;
  }
  const weightMap = graph.sourceInput.rankingWeights ?? {};
  const weightFor = (stylePackId: string) => {
    const value = Number(weightMap[stylePackId] ?? 0);
    return Number.isFinite(value) ? value : 0;
  };
  const facts = new Map(directions.map((direction) => {
    const base = packFacts(direction.stylePackId, briefWords, cueWords, direction.recommended);
    const delta = weightFor(direction.stylePackId);
    return [direction.id, { ...base, score: Number((base.score + delta).toFixed(2)), weightChanges: delta ? [{ trait: direction.stylePackId, delta }] : [] }];
  }));
  directions.forEach((direction) => {
    const own = facts.get(direction.id)!;
    const otherEntry = directions
      .filter((candidate) => candidate.id !== direction.id)
      .map((candidate) => ({ direction: candidate, facts: facts.get(candidate.id)! }))
      .sort((a, b) => b.facts.score - a.facts.score || a.direction.priority - b.direction.priority)[0];
    const runnerUp: DirectionRunnerUp | null = otherEntry
      ? {
          stylePackId: otherEntry.direction.stylePackId,
          name: otherEntry.direction.name,
          score: otherEntry.facts.score,
          margin: Number((own.score - otherEntry.facts.score).toFixed(2)),
          difference: own.score > otherEntry.facts.score
            ? `${direction.name} leads ${otherEntry.direction.name} by ${Number((own.score - otherEntry.facts.score).toFixed(2))} because it matches ${own.traitsMatched.slice(0, 3).join(', ')} and ${own.cueHits.length} brief cue(s), while ${otherEntry.direction.name} matches ${otherEntry.facts.cueHits.length} cue(s).`
            : own.score < otherEntry.facts.score
              ? `${direction.name} trails ${otherEntry.direction.name} by ${Math.abs(Number((own.score - otherEntry.facts.score).toFixed(2)))} because ${otherEntry.direction.name} matches more brief signals and traits.`
              : `${direction.name} ties ${otherEntry.direction.name} at ${own.score} on matched traits and cues; tie broken by pack order for the brief.`,
        }
      : null;
    const leaked = leaksFor(direction.stylePackId);
    const weightsText = own.weightChanges.length
      ? own.weightChanges.map((change) => `${change.delta > 0 ? '+' : ''}${change.delta} ${change.trait}`).join(', ')
      : 'none (More/Less weights are passed to Gate 2 INFERENCE.json when set)';
    direction.ranking = {
      signals,
      traitsMatched: own.traitsMatched,
      banFiltering: { terms: allBans, applied: allBans.length > 0, excluded: blocked, leaked },
      weightChanges: own.weightChanges,
      weightSummary: own.weightChanges.length ? own.weightChanges.map((change) => `${change.delta > 0 ? '+' : ''}${change.delta} ${change.trait}`).join(', ') : 'none (More/Less weights are passed to Gate 2 INFERENCE.json when set)',
      score: own.score,
      runnerUp,
      summary: `${direction.name} matches traits ${own.traitsMatched.slice(0, 4).join(', ')}. Signals: ${signals.slice(0, 3).join('; ')}. Ban filtering: [${allBans.join(', ') || 'none'}] removed ${blocked.length} pack(s) · leaked ${leaked.length}. More / Less weights: ${weightsText}. Score: ${own.score}. Runner-up: ${runnerUp ? runnerUp.difference : 'none'}`,
    };
  });
  return { directions };
}

/** True when the direction written into a compiled graph is the style pack the user picked. */
export function directionIsCoherent(stylePackId: string, graph: VortexGraph): boolean {
  if (styleSpecById(stylePackId) || stylePackId === 'pixel-16bit') return graph.design.packId === stylePackId;
  return false;
}
