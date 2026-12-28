// Dump-first parsing (Gate 2, delta 15.1 / 20.12.17 / 21). The user pastes any messy
// description, links or image notes first. Deterministic rules fill the questions the dump
// already answers and keep the exact quote span as evidence. Links are never fetched and
// image bytes are never decoded here: both are labelled as captured notes only.
import type { RawAnswer } from './types.ts';

export type DumpAnswerId = 'idea' | 'who' | 'features' | 'look' | 'success' | 'not' | 'skill' | 'time' | 'specifics';

export const DUMP_QUESTION_ORDER: DumpAnswerId[] = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'specifics'];

export interface DumpFill {
  answerId: DumpAnswerId;
  value: string;
  /** Exact substring of the dump, kept as the evidence span. */
  quote: string;
  rule: string;
}

export interface DumpCapture {
  url: string;
  label: string;
}

export interface DumpParse {
  raw: string;
  fills: DumpFill[];
  filledIds: DumpAnswerId[];
  remainingIds: DumpAnswerId[];
  links: DumpCapture[];
  imageNotes: DumpCapture[];
}

function splitSentences(text: string): Array<{ raw: string; start: number }> {
  const out: Array<{ raw: string; start: number }> = [];
  const re = /[^.!?\n]+(?:[.!?]+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    if (raw.trim().length < 3) continue;
    out.push({ raw, start: m.index });
  }
  return out;
}

function cleanClause(text: string): string {
  return text
    .replace(/^[\s\-*•]+/, '')
    .replace(/^(?:please\s+)?(?:i\s+(?:want|need|would like)\s+to\s+(?:build|make|create)|build\s+me|build|make\s+me|make|create)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function quoteOf(text: string, start: number, raw: string): string {
  // Keep the exact substring, trimmed at the ends only.
  const lead = raw.length - raw.trimStart().length;
  const trimmed = raw.trim();
  return text.slice(start + lead, start + lead + trimmed.length);
}

const TIME_MAP: Array<[RegExp, string]> = [
  [/\b(?:one|1)\s*hour\b|\b60\s*min(?:ute)?s?\b/i, 'one hour'],
  [/\b(?:one|1)\s*day\b|\b24\s*hours?\b|\btonight\b/i, 'one day'],
  [/\b(?:one|1)\s*weekend\b|\btwo\s*days?\b/i, 'one weekend'],
  [/\b(?:one|1)\s*week\b|\b7\s*days?\b/i, 'one week'],
  [/\bno rush\b|\bno deadline\b|\bwhenever\b/i, 'no rush'],
];

function timeValue(sentence: string): string | null {
  for (const [re, value] of TIME_MAP) if (re.test(sentence)) return value;
  const m = /\b(\d+)\s*(hour|hours|day|days|week|weeks)\b/i.exec(sentence);
  if (m) return `${m[1]} ${m[2].toLowerCase().replace(/s$/, m[1] === '1' ? '' : 's')}`;
  return null;
}

/** Parse a raw dump into fills, exact quote spans, links and image notes. */
export function parseDump(dump: string): DumpParse {
  const raw = dump ?? '';
  const text = raw;
  const sentences = splitSentences(text);
  const links: DumpCapture[] = [];
  const linkRe = /https?:\/\/[^\s)\]}"'<]+/g;
  let lm: RegExpExecArray | null;
  while ((lm = linkRe.exec(text)) !== null) links.push({ url: lm[0], label: 'link captured from dump; not fetched (no network call)' });
  const imageNotes: DumpCapture[] = [];
  const imgRe = /\b([\w.-]+\.(?:png|jpe?g|webp|gif|avif|svg))\b/gi;
  let im: RegExpExecArray | null;
  while ((im = imgRe.exec(text)) !== null) imageNotes.push({ url: im[1], label: 'image named in dump; file not decoded in parsing' });

  const sentenceInfos = sentences.map((s, index) => ({
    index,
    raw: s.raw,
    quote: quoteOf(text, s.start, s.raw),
    clean: s.raw.replace(/\s+/g, ' ').trim(),
  }));
  const used = new Set<number>();
  const fills: DumpFill[] = [];
  const add = (answerId: DumpAnswerId, value: string, quote: string, rule: string) => {
    if (!value.trim() || fills.some((f) => f.answerId === answerId)) return;
    if (!text.includes(quote)) return;
    fills.push({ answerId, value: value.trim().replace(/\s+/g, ' ').slice(0, 320), quote, rule });
  };

  // Idea: prefer a sentence with "build/make/create/want/app/game/tool/shop/website", else the first real sentence.
  const ideaCue = /\b(build|make|create|idea|app|game|tool|shop|website|page|library|tracker|board|planner|platform|service|dashboard)\b/i;
  const ideaSentence = sentenceInfos.find((s) => !/^\s*(?:https?:\/\/|.*\.(?:png|jpe?g|webp|gif|svg)\s*$)/i.test(s.raw) && ideaCue.test(s.raw)) ?? sentenceInfos[0];
  if (ideaSentence) {
    const value = cleanClause(ideaSentence.clean);
    add('idea', value, ideaSentence.quote, 'first sentence that names the thing to build');
    used.add(ideaSentence.index);
  }

  // Time and skill are explicit when named.
  for (const s of sentenceInfos) {
    if (used.has(s.index)) continue;
    if (/\b(beginner|builder|pro|expert)\b/i.test(s.raw) && !/\bnot\b/i.test(s.raw)) {
      const m = /\b(beginner|builder|pro|expert)\b/i.exec(s.raw)!;
      add('skill', m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), s.quote, 'named skill level');
      used.add(s.index);
      break;
    }
  }
  for (const s of sentenceInfos) {
    if (used.has(s.index)) continue;
    const t = timeValue(s.raw);
    if (t && !/\b(per|each|every)\s+(?:day|week)\b/i.test(s.raw) && !/\b(?:one day|1 day)\b/i.test(s.raw) || (t && /\btime|deadline|weekend|have\b/i.test(s.raw))) {
      if (t === 'one day' && !/\b(have|only|deadline|time|build|finish|in)\b/i.test(s.raw)) continue;
      add('time', t, s.quote, 'named timebox');
      used.add(s.index);
      break;
    }
  }

  // Look and feel: style words, named look.
  const lookCue = /\b(look|feel|style|vibe|aesthetic|design|colour|color|palette|dark|light|calm|minimal|brutalist|pixel|editorial|playful|bright|handmade|retro|cinematic|analog|paper|warm|elegant|clean|modern|clinical|natural)\b/i;
  const lookSentence = sentenceInfos.find((s) => !used.has(s.index) && lookCue.test(s.raw) && !/\b(not|no|never|avoid)\b[^.]*\b(look|style|colour|color|vibe)\b/i.test(s.raw));
  if (lookSentence) {
    const m = /\b(?:look and feel|looks?|style|vibe|aesthetic)\s*(?:is|are|:)?\s*(.+)$/i.exec(lookSentence.clean);
    add('look', m && m[1].trim().length > 3 ? cleanClause(m[1]) : cleanClause(lookSentence.clean), lookSentence.quote, 'sentence naming the look or style');
    used.add(lookSentence.index);
  }

  // Absolutely not: bans and avoid clauses.
  const banSentences = sentenceInfos.filter((s) => !used.has(s.index) && /\b(no |not |never|avoid|don'?t|do not|without|must not|ban)\b/i.test(s.raw));
  if (banSentences.length > 0) {
    const parts: string[] = [];
    for (const s of banSentences) {
      const clauses = s.clean.split(/[;,]/).map((c) => c.trim()).filter(Boolean);
      const picked = clauses.filter((c) => /\b(no |not |never|avoid|don'?t|do not|without|must not|ban)\b/i.test(c));
      if (picked.length) parts.push(...picked);
    }
    if (parts.length) {
      add('not', parts.join('; ').replace(/^[A-Z]/, (ch) => ch.toLowerCase()), banSentences[0].quote, 'sentences with no, never or avoid');
      banSentences.forEach((s) => used.add(s.index));
    }
  }

  // Who it is for: an explicit label wins over heuristics.
  const whoLabel = sentenceInfos.find((s) => !used.has(s.index) && /^\s*who\s+(?:it is for|it's for|is it for)\s*[:-]/i.test(s.raw));
  if (whoLabel) {
    const m = /^\s*who[^:-]*[:-]\s*(.+)$/i.exec(whoLabel.clean);
    add('who', cleanClause(m && m[1].trim().length > 1 ? m[1] : whoLabel.clean), whoLabel.quote, 'labelled who it is for line');
    used.add(whoLabel.index);
  }
  const whoSentence = sentenceInfos.find((s) => !used.has(s.index) && /\b(for (?:me|my|us|our|people|students|teams?|shops?|owners?|customers?|clients?|beginners?|freelancers?)|who (?:are|is|have|want|need|struggle|have)|audience|users? are|my (?:classmates|students|team|clients|family|friends))\b/i.test(s.raw));
  if (whoSentence) {
    const m = /\bfor\s+(.+)$/i.exec(whoSentence.clean);
    add('who', /\bfor\b/i.test(whoSentence.clean) && m ? cleanClause(m[1]) : cleanClause(whoSentence.clean), whoSentence.quote, 'sentence naming the people it is for');
    used.add(whoSentence.index);
  }

  // Success: done when, so that, goal, I can.
  const successSentence = sentenceInfos.find((s) => !used.has(s.index) && /\b(done when|success(?:ful)?(?: means| is)?|goal is|so that|i can|we can|works? end to end|survives? a reload|never (?:lose|lose data)|would make this)\b/i.test(s.raw));
  if (successSentence) {
    const m = /\b(?:done when|success(?:ful)?(?: means| is)?|goal is|would make this successful(?: if)?|so that)\s*:?\s*(.+)$/i.exec(successSentence.clean);
    add('success', m && m[1].trim().length > 3 ? cleanClause(m[1]) : cleanClause(successSentence.clean), successSentence.quote, 'sentence naming success or done');
    used.add(successSentence.index);
  }

  // Features: sentences with action verbs or a features list.
  const featureCue = /\b(import|dedupe|book|reserve|schedule|send|remind|upload|track|play|stream|search|filter|sort|export|share|invite|edit|delete|create|add|save|sync|notify|cancel|reschedule|pay|deposit|tag|playlist|lyrics|vault|mcp|fingerprint|dashboard|quiz|hint|reward|leaderboard|notes?)\b/i;
  const featureSentences = sentenceInfos.filter((s) => !used.has(s.index) && featureCue.test(s.raw) && !s.raw.trim().startsWith('http'));
  if (featureSentences.length > 0) {
    const m = /\bfeatures?\s*:\s*(.+)$/i.exec(featureSentences[0].clean);
    const value = m ? m[1] : featureSentences.map((s) => cleanClause(s.clean)).join('; ');
    add('features', value, featureSentences[0].quote, 'sentences with concrete actions');
    featureSentences.forEach((s) => used.add(s.index));
  }

  // Specifics: remaining platform, data, constraints or extras.
  const specificCues = /\b(saved on this device|on (?:desktop|phone|mobile|browser|windows|mac|linux)|works? on|browser|phone first|desktop first|local files?|no server|offline|privacy|my data|must be|needs? to be|also|anything else|specifics?)\b/i;
  const specificSentences = sentenceInfos.filter((s) => !used.has(s.index) && specificCues.test(s.raw) && !links.some((l) => s.raw.includes(l.url)) && !imageNotes.some((i) => s.raw.includes(i.url)));
  if (specificSentences.length > 0) {
    const m = /\bspecifics?\s*:\s*(.+)$/i.exec(specificSentences[0].clean);
    const value = m ? m[1] : specificSentences.map((s) => cleanClause(s.clean)).join('; ');
    add('specifics', value, specificSentences[0].quote, 'sentences with platform, data or extra constraints');
  }

  // Keep question order.
  fills.sort((a, b) => DUMP_QUESTION_ORDER.indexOf(a.answerId) - DUMP_QUESTION_ORDER.indexOf(b.answerId));
  const filledIds = fills.map((f) => f.answerId);
  const remainingIds = DUMP_QUESTION_ORDER.filter((id) => !filledIds.includes(id));
  return { raw, fills, filledIds, remainingIds, links, imageNotes };
}

/** Merge dump fills into answers. The dump is the highest-signal input; explicit non-empty answers typed later win. */
export function mergeDumpIntoAnswers(
  existing: Partial<Record<DumpAnswerId | 'idea', string>>,
  parse: DumpParse,
  explicitIds: DumpAnswerId[] = [],
): { answers: Partial<Record<DumpAnswerId | 'idea', string>>; applied: DumpFill[] } {
  const next: Partial<Record<DumpAnswerId | 'idea', string>> = { ...existing };
  const applied: DumpFill[] = [];
  for (const fill of parse.fills) {
    const current = (next[fill.answerId] ?? '').trim();
    const protectedByUser = explicitIds.includes(fill.answerId) && current.length > 0;
    if (fill.answerId === 'idea' || current.length === 0 || fill.answerId === 'not' || fill.answerId === 'features') {
      if (protectedByUser) continue;
      next[fill.answerId] = fill.value;
      applied.push(fill);
    }
  }
  const ideaFill = parse.fills.find((f) => f.answerId === 'idea');
  if (ideaFill && !next.idea) next.idea = ideaFill.value;
  return { answers: next, applied };
}

/** Raw answers with dump fills labelled with exact evidence for the compiler. */
export function dumpFillEvidence(parse: DumpParse): Record<string, { quote: string; rule: string }> {
  const out: Record<string, { quote: string; rule: string }> = {};
  for (const f of parse.fills) out[f.answerId] = { quote: f.quote, rule: f.rule };
  return out;
}

export function dumpRawAnswers(answers: RawAnswer[]): DumpParse {
  // Re-derive the dump parse for a graph from the answers' specifics dump when present.
  const specific = answers.find((a) => a.id === 'anythingElseSpecific')?.text ?? '';
  return parseDump(specific);
}
