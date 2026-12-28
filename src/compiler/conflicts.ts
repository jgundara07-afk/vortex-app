// Conflict detection and resolution (delta 13.2, 19.3, 20.2.19).
// Fixed precedence order: safety and legal, explicit bans, explicit wants, timebox,
// domain pack, style pack, model, taste. A higher side always beats a lower side.
// Unresolved high-impact conflicts become at most three clarifying questions.
import type { ConflictRecord, DecisionNode, DesignGraph, RawAnswer, Signal } from './types.ts';
import { node } from './packs/domain/common.ts';
import { ratioText } from './packs/style/pixel16bit.ts';

export const PRECEDENCE_ORDER = [
  'safety-legal',
  'explicit-ban',
  'explicit-want',
  'timebox',
  'domain-pack',
  'style-pack',
  'model',
  'taste',
] as const;

export const MAX_CLARIFYING_QUESTIONS = 3;

export function precedenceRank(side: string): number {
  const index = (PRECEDENCE_ORDER as readonly string[]).indexOf(side);
  return index < 0 ? PRECEDENCE_ORDER.length : index;
}

/** True when side a beats side b in the fixed order. */
export function beats(a: string, b: string): boolean {
  return precedenceRank(a) < precedenceRank(b);
}

const COLOR_WORDS = ['purple', 'magenta', 'violet', 'pink', 'red', 'crimson', 'green', 'blue', 'yellow', 'orange', 'beige', 'cream', 'white', 'black', 'dark'];

function replaceWord(text: string, word: string, replacement: string): string {
  return text.replace(new RegExp(`\\b${word}\\b`, 'gi'), replacement);
}

export interface StyleBanResult {
  design: DesignGraph;
  conflicts: ConflictRecord[];
}

/** Explicit colour bans outrank the style pack. A banned colour token is swapped for a safe token, with a conflict record. */
export function applyStyleBans(design: DesignGraph, signals: Signal[]): StyleBanResult {
  const bans = signals.filter((s) => s.kind === 'ban');
  const banned = new Set<string>();
  for (const ban of bans) {
    for (const word of COLOR_WORDS) {
      const stripped = ban.value.trim().toLowerCase() === word;
      if (stripped || new RegExp(`\\b(no|not|never|without|avoid|ban)\\b[^.;,]*\\b${word}\\b|\\b${word}\\b\\s*(?:is|are)?\\s*(?:banned|forbidden|out)`, 'i').test(ban.value)) banned.add(word);
    }
  }
  if (banned.size === 0) return { design, conflicts: [] };
  const safeHex = design.tokens.find((t) => t.name === 'dark-stone' || t.name === 'ink' || t.name === 'ground')?.hex ?? design.tokens[0]?.hex ?? '#222222';
  const conflicts: ConflictRecord[] = [];
  const tokens = design.tokens.map((token) => {
    const hit = [...banned].find((word) => token.name.toLowerCase().includes(word) || token.role.toLowerCase().includes(word));
    if (!hit) return token;
    conflicts.push({
      id: `ban-color-${hit}`,
      topic: `Explicit ban on ${hit} versus style pack token ${token.name}`,
      winner: 'explicit-ban',
      loser: 'style-pack',
      resolution: `Explicit ban wins: token ${token.name} now uses the safe token ${safeHex}, and ${hit} wording is removed from the design rules.`,
      resolved: true,
      evidence: bans.find((ban) => new RegExp(`\\b${hit}\\b`, 'i').test(ban.value))?.evidence[0]?.quote,
    });
    return { ...token, hex: safeHex, role: replaceWord(token.role, hit, 'neutral') };
  });
  if (conflicts.length === 0) return { design, conflicts: [] };
  const scrub = (line: string): string => [...banned].reduce((acc, word) => replaceWord(replaceWord(acc, word, word === 'dark' ? 'light' : 'neutral'), `${word}ish`, 'neutral'), line);
  const byName = new Map(tokens.map((t) => [t.name, t.hex]));
  const contrastPairs = design.contrastPairs.map((pair) => {
    const match = /^(.+) on (.+)$/.exec(pair.pair);
    const a = match ? byName.get(match[1]) : undefined;
    const b = match ? byName.get(match[2]) : undefined;
    return { ...pair, pair: scrub(pair.pair), ...(a && b ? { ratio: ratioText(a, b) } : {}), use: scrub(pair.use) };
  });
  const next: DesignGraph = {
    ...design,
    tokens,
    contrastPairs,
    paletteName: scrub(design.paletteName),
    aestheticSummary: scrub(design.aestheticSummary),
    layout: design.layout.map(scrub),
    material: design.material.map(scrub),
    effects: design.effects.map(scrub),
    traits: design.traits.map(scrub),
    screenshotChecks: design.screenshotChecks.map(scrub),
    bans: [...design.bans.map(scrub), `Explicit user ban on ${[...banned].join(', ')} overrides style pack tokens.`],
  };
  return { design: next, conflicts };
}

export interface ConflictInput {
  signals: Signal[];
  answers: RawAnswer[];
  domainPackId: string;
  stylePackId: string;
  shape: string;
  timebox: string;
  design: DesignGraph;
  subjectCount: number;
}

/** Detect and resolve conflicts with the fixed precedence order. */
export function detectConflicts(input: ConflictInput): { conflicts: ConflictRecord[]; design: DesignGraph } {
  const conflicts: ConflictRecord[] = [];
  const text = input.answers.map((a) => a.text).join('. ').toLowerCase();
  const bans = input.signals.filter((s) => s.kind === 'ban');
  const look = input.answers.find((a) => a.id === 'look')?.text ?? '';
  const add = (record: ConflictRecord) => {
    if (record.resolved ? beats(record.winner, record.loser) : true) conflicts.push(record);
  };

  // 1. Explicit colour bans versus the style pack.
  const styleApplied = applyStyleBans(input.design, input.signals);
  let design = styleApplied.design;
  for (const c of styleApplied.conflicts) add(c);

  // 2. Explicit ban on payments versus the booking domain pack.
  const paymentBan = bans.find((b) => /\b(payments?|cards?|checkout|stripe|deposits?)\b/i.test(b.value));
  if (paymentBan && input.domainPackId === 'booking-service') {
    add({
      id: 'ban-payments-vs-booking-pack',
      topic: 'Explicit ban on payments versus booking-service deposit handoff',
      winner: 'explicit-ban',
      loser: 'domain-pack',
      resolution: 'Explicit ban wins: payment provider, checkout screen, card fields and payment records are removed from the booking pack; price is information only.',
      resolved: true,
      evidence: paymentBan.evidence[0]?.quote,
    });
  }

  // 3. Explicit want to take payments versus the safety and legal payment boundary.
  if (input.domainPackId === 'booking-service' && !paymentBan && /\b(take|accept|collect)\b[^.;]*\b(card|payments?|deposits?)\b|\b(deposits?|checkout|stripe|payments?)\b/.test(text)) {
    const quoteSignal = input.signals.find((s) => /deposit|payment|checkout|stripe/.test(s.value.toLowerCase()));
    add({
      id: 'payments-want-vs-safety-legal',
      topic: 'Explicit want for card payments versus the payment boundary',
      winner: 'safety-legal',
      loser: 'explicit-want',
      resolution: 'Safety and legal boundary wins: this app never takes or stores card numbers, expiry dates or CVC. Deposits hand off to a provider hosted checkout page; the app stores only session id, amount, currency and status.',
      resolved: true,
      evidence: quoteSignal?.evidence[0]?.quote ?? input.answers.find((a) => /deposit|pay|card|checkout/.test(a.text.toLowerCase()))?.text.slice(0, 120),
    });
  }

  // 4. Scope versus timebox: the timebox shrinks the domain pack's full scope; later items stay listed.
  if ((input.timebox === 'one hour' || input.timebox === 'one day') && (input.subjectCount > 1 || input.timebox === 'one hour')) {
    add({
      id: 'scope-vs-timebox',
      topic: `Full domain pack scope versus ${input.timebox} timebox`,
      winner: 'timebox',
      loser: 'domain-pack',
      resolution: `Timebox wins: ${input.timebox} keeps the core screens, rules and tests, and moves the rest to the later list. Nothing is silently dropped; each trimmed item is named as later scope.`,
      resolved: true,
      evidence: input.signals.find((s) => s.kind === 'timebox')?.evidence[0]?.quote,
    });
  }

  // 5. Ambiguous look: unresolved high-impact conflict becomes one clarifying question.
  if (/\b(not sure|whatever|doesn'?t matter|either|surprise me|any style)\b/i.test(look) && !/dark|light|pixel|paper|minimal|brutalist|cinematic|handmade|retro|analog|editorial|playful|red\b/i.test(look)) {
    add({
      id: 'style-ambiguity',
      topic: 'Look and feel is explicitly uncertain',
      winner: 'explicit-want',
      loser: 'taste',
      resolution: 'Not resolved by precedence: the person said the look is open, so Vortex keeps the labelled default style and asks one clarifying question, capped by the three-question budget.',
      resolved: false,
      question: 'What look should it have: dark and calm, bright and playful, editorial paper, or something else?',
      evidence: input.signals.find((s) => s.kind === 'style')?.evidence[0]?.quote ?? look.slice(0, 120),
    });
  }

  // Keep design unchanged when no colour ban fired.
  if (styleApplied.conflicts.length === 0) design = input.design;
  return { conflicts, design };
}

/** Clarifying questions from unresolved conflicts, capped at three total. */
export function questionsFromConflicts(conflicts: ConflictRecord[]): string[] {
  return conflicts
    .filter((c) => !c.resolved && c.question)
    .map((c) => c.question as string)
    .slice(0, MAX_CLARIFYING_QUESTIONS);
}

/** Turn conflict records into decision nodes so every resolution is traceable in INFERENCE.json. */
export function conflictNodes(conflicts: ConflictRecord[]): DecisionNode[] {
  return conflicts.map((c) =>
    node({
      id: `conflict.${c.id}`,
      kind: 'constraint',
      label: `Conflict: ${c.topic}`,
      value: `${c.winner} beats ${c.loser}: ${c.resolution}${c.question ? ` Question: ${c.question}` : ''}`,
      source: 'domain-pack',
      packRule: `conflict:${c.winner}>${c.loser}`,
      evidence: null,
      confidence: 'high',
      affects: ['conflicts', c.resolved ? 'scope' : 'clarifying-questions'],
      status: c.resolved ? 'accepted' : 'assumption',
    }),
  );
}
