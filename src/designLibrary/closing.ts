// Closing questions: visible order, grounded name suggestions, specifics transformation,
// conflict diffs and revert. Pure data only. No model lane runs here.
export const NAME_QUESTION = 'What would you like the name to be?';
export const SPECIFICS_QUESTION = 'Anything else specific to add?';

export const CLOSING_QUESTION_IDS = ['name', 'specifics'] as const;
export const INTERVIEW_QUESTION_IDS = [
  'idea',
  'who',
  'features',
  'look',
  'success',
  'not',
  'skill',
  'time',
  'name',
  'specifics',
] as const;

export type ClosingQuestionId = (typeof CLOSING_QUESTION_IDS)[number];

export function questionsAfter(id: string): string[] {
  const index = (INTERVIEW_QUESTION_IDS as readonly string[]).indexOf(id);
  if (index < 0) return [];
  return INTERVIEW_QUESTION_IDS.slice(index + 1);
}

export function nextInterviewStep(id: string): string {
  const index = (INTERVIEW_QUESTION_IDS as readonly string[]).indexOf(id);
  if (index < 0) return 'readback';
  return INTERVIEW_QUESTION_IDS[index + 1] ?? 'readback';
}

const NAME_SMALL = new Set(['and', 'or', 'for', 'of', 'the', 'a', 'an', 'to', 'with', 'in', 'on', 'my', 'our']);
const NAME_STOP = new Set(['and', 'or', 'for', 'of', 'the', 'a', 'an', 'to', 'with', 'in', 'on', 'my', 'our', 'that', 'this', 'is', 'it', 'be', 'can', 'will', 'i', 'we', 'you']);
const GENERIC_NAME = /^(?:app|site|website|page|tool|thing|project|build|product|platform|service|idea)$/i;

function titleWords(words: string[]): string {
  return words
    .map((word, index) => (index > 0 && NAME_SMALL.has(word.toLowerCase()) ? word.toLowerCase() : `${word.charAt(0).toUpperCase()}${word.slice(1)}`))
    .join(' ');
}

/**
 * Three deterministic name suggestions from the user's own words.
 * The recommended working title comes first. No invented brand words.
 */
export function groundedNameSuggestions(idea: string, workingTitle = ''): string[] {
  const rawWords = idea.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const words = rawWords.filter((word) => !NAME_STOP.has(word));
  const meaningful = words.length > 0 ? words : rawWords;
  const candidates: string[] = [];
  const push = (value: string) => {
    const clean = value.replace(/\s+/g, ' ').trim();
    if (!clean || candidates.includes(clean)) return;
    candidates.push(clean);
  };
  const recommended = workingTitle.trim() || titleWords(meaningful.slice(0, 4));
  push(recommended);
  if (meaningful.length >= 3) push(titleWords(meaningful.slice(0, 3)));
  if (meaningful.length >= 3) push(titleWords(meaningful.slice(-3)));
  if (meaningful.length >= 2) push(titleWords(meaningful.slice(0, 2)));
  if (meaningful.length >= 4) push(titleWords(meaningful.slice(1, 4)));
  if (candidates.length < 3) {
    const base = candidates[0] || titleWords(meaningful.slice(0, 4)) || 'New Project';
    if (!GENERIC_NAME.test(base)) {
      push(`${base} App`);
      push(`${base} Project`);
    } else {
      push('New Project');
      push('New App');
    }
  }
  return candidates.slice(0, 3);
}

export type SpecificKind = 'requirement' | 'constraint' | 'screen' | 'entity' | 'edge-case' | 'test' | 'non-goal' | 'parked';
export type SpecificAffectedStage = 'signals' | 'nodes' | 'bans' | 'assumptions' | 'conflicts' | 'architecture' | 'prompt' | 'tests' | 'lint';

export interface SpecificItem {
  id: string;
  kind: SpecificKind;
  value: string;
  /** Exact substring of the specifics dump. */
  quote: string;
  reason: string;
  provenance: 'specifics-dump';
  affectedStages: SpecificAffectedStage[];
}

export interface SpecificsAssumption {
  id: string;
  label: string;
  value: string;
  reason: string;
  provenance: 'specifics-dump';
}

export type SpecificConflictKind = 'ban-conflict' | 'locked-pick-conflict';

export interface SpecificConflict {
  id: string;
  kind: SpecificConflictKind;
  term: string;
  earlier: string;
  incoming: string;
  /** Full clause to remove when the user reverts this incoming specific. */
  clause: string;
  resolution: string;
  revertLabel: string;
}

export interface LockedChoice {
  id: string;
  label: string;
  value: string;
  incompatible: string[];
}

export interface SpecificsTransformation {
  raw: string;
  items: SpecificItem[];
  assumptions: SpecificsAssumption[];
  conflicts: SpecificConflict[];
  rawEchoed: false;
  affectedStages: SpecificAffectedStage[];
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36) || 'item';
}

function clausesOf(text: string): Array<{ quote: string; value: string }> {
  const pieces = text.match(/[^.!?\n;]+[.!?]?/g) ?? [];
  const out: Array<{ quote: string; value: string }> = [];
  for (const raw of pieces) {
    const quote = raw.trim();
    const value = quote.replace(/[.!?;]+$/g, '').trim();
    if (value.length > 1) out.push({ quote, value });
  }
  return out;
}

const NEGATION = /\b(?:no|not|never|without|avoid|do not|don't|ban|banned)\b/i;

const REASON: Record<SpecificKind, string> = {
  requirement: 'Maps to a requirement; the raw dump is not pasted into the prompt.',
  constraint: 'Maps to a hard constraint and acceptance check.',
  screen: 'Maps to a screen or UI requirement.',
  entity: 'Maps to a stored entity, field or data rule.',
  'edge-case': 'Maps to an edge case and its test.',
  test: 'Maps to an acceptance test.',
  'non-goal': 'Maps to a hard non-goal; earlier bans stay in force.',
  parked: 'Not needed for the first build; parked with reason and recorded as an assumption.',
};

const STAGES: Record<SpecificKind, SpecificAffectedStage[]> = {
  requirement: ['signals', 'nodes', 'architecture', 'prompt'],
  constraint: ['signals', 'nodes', 'prompt', 'tests'],
  screen: ['signals', 'nodes', 'architecture', 'prompt'],
  entity: ['signals', 'nodes', 'architecture'],
  'edge-case': ['signals', 'nodes', 'architecture', 'tests'],
  test: ['signals', 'nodes', 'tests'],
  'non-goal': ['signals', 'bans', 'prompt', 'lint'],
  parked: ['signals', 'assumptions'],
};

function classifySpecific(value: string): SpecificKind {
  const lower = value.toLowerCase();
  if (/\b(maybe|later|someday|some day|nice to have|optional|eventually|not now|parked)\b/.test(lower)) return 'parked';
  if (NEGATION.test(value) && !/\b(if|when)\b/i.test(lower)) return 'non-goal';
  if (/\b(test|verify|check that|acceptance|assert)\b/.test(lower)) return 'test';
  if (/\b(must|needs? to|required|only|always|at least|under|no more than|within)\b/.test(lower)) return 'constraint';
  if (/\b(screen|page|view|dashboard|form|settings|dialog|modal|panel|header|footer)\b/.test(lower)) return 'screen';
  if (/\b(if|when|unless|error|fails?|failure|empty|loading|timeout|duplicate|offline|retry)\b/.test(lower)) return 'edge-case';
  if (/\b(save|store|table|record|data|list|folder|file|account|database|playlist|profile|order)\b/.test(lower)) return 'entity';
  return 'requirement';
}

function positiveMention(clause: string, term: string): boolean {
  if (!new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(clause)) return false;
  const lower = clause.toLowerCase();
  const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`\\b(no|not|never|without|avoid|ban|banned)\\b[^.;,]*\\b${escaped}\\b`, 'i').test(lower)) return false;
  if (new RegExp(`\\b${escaped}\\b\\s*(?:is|are)?\\s*(?:banned|forbidden|out|off)`, 'i').test(lower)) return false;
  return true;
}

const COLOR_TERMS = ['purple', 'violet', 'magenta', 'pink', 'red', 'crimson', 'green', 'blue', 'yellow', 'orange', 'beige', 'cream', 'white', 'black', 'neon', 'glassmorphism'];
const COLOR_ALIASES: Record<string, string[]> = {
  red: ['red', 'crimson'],
  orange: ['orange'],
  yellow: ['yellow', 'beige', 'cream'],
  green: ['green'],
  blue: ['blue'],
  purple: ['purple', 'violet', 'magenta'],
  pink: ['pink', 'magenta'],
  black: ['black'],
  white: ['white', 'cream', 'beige'],
};

function hexColorFamily(hex: string): string | null {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l < 0.12) return 'black';
  if (l > 0.9) return 'white';
  // Muted near-grey ink and line colors do not claim a hue family.
  if (s < 0.18) return null;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  if (h < 15 || h >= 345) return 'red';
  if (h < 40) return 'orange';
  if (h < 70) return 'yellow';
  if (h < 170) return 'green';
  if (h < 195) return 'green';
  if (h < 260) return 'blue';
  if (h < 300) return 'purple';
  return 'pink';
}

/** Derive the locked palette choice and its incompatible color words from actual palette values. */
export function lockedPaletteChoice(input: { id: string; name: string; mood?: string; hexes: string[] }): LockedChoice {
  const supported = new Set<string>();
  const text = `${input.name} ${input.mood ?? ''}`.toLowerCase();
  for (const word of COLOR_TERMS) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(text)) supported.add(word);
  }
  for (const hex of input.hexes) {
    const family = hexColorFamily(hex);
    if (family) for (const alias of COLOR_ALIASES[family] ?? [family]) supported.add(alias);
  }
  return {
    id: `palette:${input.id}`,
    label: 'Palette',
    value: input.name,
    incompatible: COLOR_TERMS.filter((word) => !supported.has(word)),
  };
}

function bannedTerms(antiVision: string): Array<{ term: string; earlier: string }> {
  const out: Array<{ term: string; earlier: string }> = [];
  const sentences = (antiVision.match(/[^.!?\n;]+[.!?]?/g) ?? []).map((piece) => piece.trim()).filter(Boolean);
  for (const sentence of sentences) {
    if (!NEGATION.test(sentence)) continue;
    for (const term of COLOR_TERMS) {
      if (positiveMention(sentence, term) && new RegExp(`\\b(no|not|never|without|avoid|ban|banned)\\b[^.;,]*\\b${term}\\b`, 'i').test(sentence)) {
        if (!out.some((entry) => entry.term === term)) out.push({ term, earlier: sentence.replace(/[.!?;]+$/g, '') });
      }
    }
    for (const match of sentence.matchAll(/\b(?:no|not|never|without|avoid|ban)\s+([a-z][a-z-]{2,24})\b/gi)) {
      const term = match[1].toLowerCase();
      if (['anywhere', 'more', 'extra', 'one', 'the', 'any', 'too'].includes(term)) continue;
      if (!out.some((entry) => entry.term === term)) out.push({ term, earlier: sentence.replace(/[.!?;]+$/g, '') });
    }
  }
  return out;
}

export function detectSpecificsConflicts(
  specifics: string,
  options: { antiVision?: string; locked?: LockedChoice[] } = {},
): SpecificConflict[] {
  const conflicts: SpecificConflict[] = [];
  const incomingClauses = clausesOf(specifics);
  const bans = bannedTerms(options.antiVision ?? '');
  for (const clause of incomingClauses) {
    for (const ban of bans) {
      if (!positiveMention(clause.value, ban.term)) continue;
      conflicts.push({
        id: `specifics-conflict:ban:${ban.term}:${slug(clause.value)}`,
        kind: 'ban-conflict',
        term: ban.term,
        earlier: ban.earlier,
        incoming: clause.value,
        clause: clause.quote,
        resolution: `Earlier ban stays ("${ban.earlier}"). The incoming specific item is parked, not added.`,
        revertLabel: 'Revert this specific line',
      });
    }
    for (const locked of options.locked ?? []) {
      for (const term of locked.incompatible) {
        if (!positiveMention(clause.value, term)) continue;
        conflicts.push({
          id: `specifics-conflict:locked:${locked.id}:${term}:${slug(clause.value)}`,
          kind: 'locked-pick-conflict',
          term,
          earlier: `Locked ${locked.label}: ${locked.value}`,
          incoming: clause.value,
          clause: clause.quote,
          resolution: `Locked ${locked.label} (${locked.value}) stays. The incoming specific item is parked, not added.`,
          revertLabel: 'Revert this specific line',
        });
      }
    }
  }
  const seen = new Set<string>();
  return conflicts.filter((conflict) => {
    // One row per incoming clause and earlier constraint; a clause matching two terms in the same ban is one conflict.
    const key = `${conflict.kind}|${conflict.clause}|${conflict.earlier}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function revertSpecificsConflict(specifics: string, conflict: SpecificConflict): string {
  const pieces = clausesOf(specifics);
  const kept = pieces.filter((piece) => piece.quote !== conflict.clause && piece.value !== conflict.incoming).map((piece) => piece.quote);
  return kept.join(' ').trim();
}

/** Turn the final specifics dump into typed items, assumptions and conflict diffs. Never raw prompt copy. */
export function transformSpecifics(
  specifics: string,
  options: { antiVision?: string; locked?: LockedChoice[] } = {},
): SpecificsTransformation {
  const raw = specifics ?? '';
  const conflicts = detectSpecificsConflicts(raw, options);
  const items: SpecificItem[] = [];
  const assumptions: SpecificsAssumption[] = [];
  const stageSet = new Set<SpecificAffectedStage>();
  const clauses = clausesOf(raw);
  for (const clause of clauses) {
    let kind = classifySpecific(clause.value);
    const conflict = conflicts.find((entry) => entry.clause === clause.quote || clause.quote.includes(entry.clause));
    let reason = REASON[kind];
    let stages = STAGES[kind];
    if (conflict) {
      kind = 'parked';
      reason = `${conflict.resolution} Recorded as a parked assumption; no silent override.`;
      stages = ['signals', 'assumptions', 'conflicts'];
    }
    const id = `specific:${slug(clause.value)}`;
    items.push({
      id,
      kind,
      value: clause.value,
      quote: clause.quote,
      reason,
      provenance: 'specifics-dump',
      affectedStages: stages,
    });
    stages.forEach((stage) => stageSet.add(stage));
    if (kind === 'parked') {
      assumptions.push({
        id: `assumption.${id}`,
        label: conflict ? 'Conflict parked from specifics' : 'Parked specifics item',
        value: clause.value,
        reason,
        provenance: 'specifics-dump',
      });
    }
  }
  conflicts.forEach(() => stageSet.add('conflicts'));
  return { raw, items, assumptions, conflicts, rawEchoed: false, affectedStages: [...stageSet] };
}

/** True when the compiled prompt repeats the raw specifics dump. Used as an oracle and mutation check. */
export function specificsRawEchoed(prompt: string, specifics: string): boolean {
  const raw = specifics.trim();
  if (raw.length < 8) return false;
  const normal = (text: string) => text.replace(/\s+/g, ' ').trim();
  const normalized = normal(raw);
  // A typed specifics line carries provenance and may contain one clause. A raw echo is a line with no typed provenance.
  const rawLines = prompt.split(/\r?\n/).filter((line) => line.includes(raw) || normal(line).includes(normalized));
  if (rawLines.some((line) => !/specifics-dump|Specifics transformed|Parked specifics item|Specifics from the final dump/i.test(line))) return true;
  const clauseCount = (raw.match(/[.!?;]+(?:\s|$)/g) ?? []).length;
  if (clauseCount < 2) return false;
  if (prompt.includes(raw)) return true;
  return prompt.includes(normalized);
}
