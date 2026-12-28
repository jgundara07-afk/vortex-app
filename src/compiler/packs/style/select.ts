// Deterministic style pack selection from the user's own words (no model lane).
// Negated cues ("not brutalist", "no purple") never select a pack; no cue keeps default-clean.
import type { RawAnswer } from '../../types.ts';
import { STYLE_SPECS } from './specs.ts';

export interface StyleSelection {
  packId: string;
  answerId?: string;
  quote?: string;
  scores: Record<string, number>;
}

const NEGATION = /(?:^|[^a-z])(?:not|no|never|avoid|without|ban|don't|do not)\s+(?:[a-z-]+\s+){0,2}$/i;

function matchesWithoutNegation(text: string, pattern: string): boolean {
  const re = new RegExp(pattern, 'gi');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const before = text.slice(Math.max(0, match.index - 32), match.index);
    if (!NEGATION.test(before)) return true;
    if (match.index === re.lastIndex) re.lastIndex += 1;
  }
  return false;
}

export function chooseStylePack(answers: RawAnswer[]): StyleSelection {
  const scores: Record<string, number> = {};
  let best: { packId: string; answerId: string; quote: string; score: number } | null = null;
  for (const answer of answers) {
    if (answer.id === 'name' || !answer.text.trim()) continue;
    const weight = answer.id === 'look' ? 3 : 1;
    for (const spec of STYLE_SPECS) {
      let hits = 0;
      for (const pattern of spec.match) if (matchesWithoutNegation(answer.text, pattern)) hits += 1;
      if (hits === 0) continue;
      const add = hits * weight;
      scores[spec.id] = (scores[spec.id] ?? 0) + add;
      if (!best || add > best.score) best = { packId: spec.id, answerId: answer.id, quote: answer.text, score: add };
    }
  }
  if (best) return { packId: best.packId, answerId: best.answerId, quote: best.quote, scores };
  return { packId: 'default-clean', scores };
}
