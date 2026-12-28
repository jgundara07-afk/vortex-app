// Gate 3 blind held-out eval harness. Two outputs per brief (deterministic and candidate) are
// stripped of fidelity/model labels, presented in an order shuffled by a fixed seed, scored over
// the compiler gates plus the delta quality axes, then unblinded for a written scorecard.
// This harness is neutral: it only reports what the scores say. A fixture candidate is not a model.
import { PROMPT_HEADINGS } from './render.ts';

export interface BlindEntry {
  id: string;
  deterministic: string;
  candidate: string;
}

export interface OutputScore {
  gates: Record<string, boolean>;
  gatesPassed: number;
  axes: Record<string, number>;
  total: number;
}

export interface BlindEntryResult {
  id: string;
  /** Shuffled presentation order: 0 is first shown, 1 is second shown. */
  shownOrder: ['deterministic' | 'candidate', 'deterministic' | 'candidate'];
  scores: { deterministic: OutputScore; candidate: OutputScore };
  winner: 'deterministic' | 'candidate' | 'tie';
}

export interface BlindEvalResult {
  seed: number;
  labelsStripped: true;
  entries: BlindEntryResult[];
  totals: { deterministic: number; candidate: number };
  wins: { deterministic: number; candidate: number; tie: number };
  gatesPassed: { deterministic: number; candidate: number };
  verdict: 'deterministic' | 'candidate' | 'tie';
  verdictRule: string;
}

const QUALITY_AXES = ['structure', 'domainDepth', 'edgeCases', 'specificity', 'honesty', 'designCoherence', 'actionability'] as const;

/** Simple deterministic PRNG so the same seed always produces the same shuffled order. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Strip every fidelity/model/candidate label so the score cannot see which output came from where. */
export function stripLabels(text: string): string {
  return text
    .split('\n')
    .filter((line) => !/Built from Vortex rules|fixture provider|model lane|No model lane ran|^Fidelity:/i.test(line))
    .join('\n');
}

function countMatches(text: string, re: RegExp): number {
  return (text.match(re) ?? []).length;
}

function clamp10(n: number): number {
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
}

/** Fixed scorecard: six gates plus seven delta quality axes. */
export function scoreOutput(raw: string): OutputScore {
  const text = stripLabels(raw);
  const headings = PROMPT_HEADINGS.filter((h) => text.includes(h));
  const words = text.split(/\s+/).filter(Boolean).length;
  const placeholder = /\b(lorem ipsum|TODO:|TBD|coming soon|placeholder text|replace this with)\b/i.test(text);
  const scalingTerms = ['Scaling label:', 'Cache', 'queue', 'Index', 'Pagination', 'Rate limit', 'Connection pooling', 'Stateless API', 'Object storage', 'Observability', 'Load test', 'Cost cap'];
  const scalingFound = scalingTerms.filter((t) => text.toLowerCase().includes(t.toLowerCase())).length;
  const edgeSection = /Edge cases[\s\S]{80,}/i.test(text);
  const commands = countMatches(text, /`(?:npm|node|npx) [^`]+`/g);
  const assumptions = countMatches(text, /\b(?:assumption|assumed|editable|low-confidence|provenance)\b/gi);
  const gates: Record<string, boolean> = {
    canonicalSections: headings.length === PROMPT_HEADINGS.length,
    noPlaceholder: !placeholder,
    scalingSpecs: scalingFound >= 10,
    edgeCasesWithTests: edgeSection && /\bTest:/i.test(text),
    exactCommands: commands >= 3,
    provenanceOrAssumptionLabels: assumptions >= 4,
  };
  const gatesPassed = Object.values(gates).filter(Boolean).length;
  const screens = countMatches(text, /\b(?:screen|Screen)\b/g);
  const entities = countMatches(text, /^[-*] [A-Z][A-Za-z]+ \{ .+: .+ \}/gm);
  const systems = countMatches(text, /\b(?:system|System)\b/g);
  const edgeCount = countMatches(text, /\bTest:/g);
  const hexes = countMatches(text, /#[0-9A-Fa-f]{6}\b/g);
  const ratios = countMatches(text, /\b\d+(?:\.\d+)?:1\b/g);
  const typeFamilies = new Set((text.match(/\b(?:Space Grotesk|Archivo|Instrument Sans|Fraunces|Inter|IBM Plex Mono|Press Start 2P|Nunito|JetBrains Mono|system-ui)\b/g) ?? [])).size;
  const checkpoints = countMatches(text, /\bCheckpoint \d/gi);
  const acceptance = countMatches(text, /\bacceptance\b/gi);
  const axes: Record<string, number> = {
    structure: clamp10((headings.length / PROMPT_HEADINGS.length) * 6 + Math.min(words / 2500, 1) * 4),
    domainDepth: clamp10(Math.min(screens / 10, 1) * 3 + Math.min(entities / 4, 1) * 4 + Math.min(systems / 8, 1) * 3),
    edgeCases: clamp10(Math.min(edgeCount / 8, 1) * 10),
    specificity: clamp10(Math.min(hexes / 6, 1) * 3 + Math.min(ratios / 3, 1) * 3 + Math.min(commands / 5, 1) * 4),
    honesty: clamp10(Math.min(assumptions / 10, 1) * 10),
    designCoherence: clamp10(Math.min(typeFamilies / 3, 1) * 5 + (/\b(?:palette|tokens|Palette tokens)\b/i.test(text) ? 2.5 : 0) + (/\b(?:Layout|layout)\b/.test(text) ? 2.5 : 0)),
    actionability: clamp10(Math.min(checkpoints / 3, 1) * 4 + Math.min(acceptance / 5, 1) * 3 + Math.min(commands / 6, 1) * 3),
  };
  const total = Math.round((gatesPassed * 10 + QUALITY_AXES.reduce((sum, k) => sum + axes[k], 0)) * 10) / 10;
  return { gates, gatesPassed, axes, total };
}

/**
 * Run the blind comparison. Labels are stripped before scoring. The presentation order is
 * shuffled by the fixed seed. Candidate only wins when its total is strictly higher and no
 * gate regresses; anything else leaves the lane optional and small, or cuts it.
 */
export function runBlindEval(entries: BlindEntry[], seed = 20261228): BlindEvalResult {
  const rand = seededRandom(seed);
  const results: BlindEntryResult[] = entries.map((entry) => {
    const flip = rand() >= 0.5;
    const shownOrder: BlindEntryResult['shownOrder'] = flip ? ['candidate', 'deterministic'] : ['deterministic', 'candidate'];
    // Score in presentation order. Each output is already label-stripped inside scoreOutput.
    const outputs = flip ? [entry.candidate, entry.deterministic] : [entry.deterministic, entry.candidate];
    const scored = outputs.map((text) => scoreOutput(text));
    const deterministic = flip ? scored[1] : scored[0];
    const candidate = flip ? scored[0] : scored[1];
    const gateRegression = candidate.gatesPassed < deterministic.gatesPassed;
    const winner: BlindEntryResult['winner'] = gateRegression || candidate.total <= deterministic.total ? (candidate.total < deterministic.total || gateRegression ? 'deterministic' : 'tie') : 'candidate';
    return { id: entry.id, shownOrder, scores: { deterministic, candidate }, winner };
  });
  const totals = {
    deterministic: Math.round(results.reduce((s, r) => s + r.scores.deterministic.total, 0) * 10) / 10,
    candidate: Math.round(results.reduce((s, r) => s + r.scores.candidate.total, 0) * 10) / 10,
  };
  const gatesPassed = {
    deterministic: results.reduce((s, r) => s + r.scores.deterministic.gatesPassed, 0),
    candidate: results.reduce((s, r) => s + r.scores.candidate.gatesPassed, 0),
  };
  const wins = {
    deterministic: results.filter((r) => r.winner === 'deterministic').length,
    candidate: results.filter((r) => r.winner === 'candidate').length,
    tie: results.filter((r) => r.winner === 'tie').length,
  };
  const verdict: BlindEvalResult['verdict'] = totals.candidate > totals.deterministic && gatesPassed.candidate >= gatesPassed.deterministic && wins.candidate > wins.deterministic
    ? 'candidate'
    : totals.candidate === totals.deterministic && gatesPassed.candidate === gatesPassed.deterministic ? 'tie' : 'deterministic';
  return {
    seed,
    labelsStripped: true,
    entries: results,
    totals,
    wins,
    gatesPassed,
    verdict,
    verdictRule: 'The model lane is kept only if candidate strictly beats deterministic on total score over the blind held-out set, with no gate regression and more per-brief wins. Otherwise the lane stays optional, small and off by default, or is cut.',
  };
}
