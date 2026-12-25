import { CATALOG, catalogItem, deriveObject } from '../v3/catalog.ts';
import { EXAMPLES, extractIdea } from '../v3/extract.ts';
import { emptySession, type Brief, type Session } from '../v3/schema.ts';
import { recommendStack, STACKS } from '../v3/stacks.ts';
import type { V2InferResult, V2ModelPayload, V2Question } from './contracts.ts';
import { defaultLibraryOrder, rankLibrary } from './rank.ts';
import { DEFAULT_CARD_ID, hasCard } from './refcards.ts';
import { scopeFromFunctions } from './scope.ts';

export { EXAMPLES };

/** At most three questions, and only for fields the idea did not answer. */
export function questionsFor(brief: Brief, scope?: string): V2Question[] {
  const out: V2Question[] = [];
  if (!brief.name.trim()) out.push({ id: 'name', label: 'What is it called?' });
  if (scope !== undefined && !scope.trim()) out.push({ id: 'scope', label: 'What is the first thing someone does?' });
  if (!brief.users.trim()) out.push({ id: 'users', label: 'Who is it for?' });
  if (!brief.goal.trim()) out.push({ id: 'goal', label: 'What does done look like?' });
  return out.slice(0, 3);
}

const NAME_SMALL = new Set(['and', 'or', 'for', 'of', 'the', 'a', 'an', 'to', 'with', 'in', 'on', 'my', 'our', '&']);

function titleWords(phrase: string): string {
  const words = phrase.split(/\s+/).filter(Boolean);
  return words
    .map((word, index) => {
      if (index > 0 && NAME_SMALL.has(word.toLowerCase())) return word.toLowerCase();
      return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
    })
    .join(' ');
}

function stripLead(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/^(?:i\s+(?:want|need|would like|'d like)\s+to\s+(?:build|make|create|have)\s+|(?:please\s+)?(?:build|make|create|design|help me build)\s+(?:me\s+)?)/i, '')
    .replace(/^[\s"'“]+|[\s"'”]+$/g, '')
    .trim();
}

const GENERIC_NAME = /^(?:app|site|website|page|tool|thing|project|build|product|platform|service)$/i;

/** Real product name read from the idea when the idea did not state one. */
export function deriveNameFromIdea(raw: string): string {
  const text = stripLead(raw);
  if (!text) return '';
  const match = text.match(
    /^(?:(?:a|an|the|my|our)\s+)?([A-Za-z][A-Za-z0-9&'’-]*(?:\s+[A-Za-z0-9&'’-]+){0,3}?)(?=\s+(?:with|for|that|which|where|so|to|using|called|named|is|are|and|or|in|on)\b|[,.;:!?]|$)/i,
  );
  let phrase = match ? match[1].trim() : '';
  if (phrase.split(/\s+/).length === 1 && GENERIC_NAME.test(phrase)) phrase = '';
  if (!phrase) {
    const afterFor = text.match(/\bfor\s+(?:my|our|a|an|the)?\s*([A-Za-z][A-Za-z0-9&'’-]*(?:\s+[A-Za-z0-9&'’-]+){0,2})/i);
    if (afterFor) phrase = afterFor[1].trim();
  }
  phrase = phrase.replace(/[,.;:!?]+$/, '').trim();
  if (phrase.length < 2 || GENERIC_NAME.test(phrase)) return '';
  return titleWords(phrase).slice(0, 60);
}

const ACTION_VERBS =
  'add|book|browse|buy|calculate|chat|check|choose|clean|collect|compare|convert|create|download|edit|export|filter|find|follow|generate|invite|list|listen|log|manage|message|open|order|organize|pay|pick|play|post|print|read|record|rent|reply|reserve|run|save|scan|schedule|search|send|share|shop|sort|start|store|submit|sync|track|type|upload|watch|write';

/** Real first action read from what someone should do in the idea. Empty when the idea does not say. */
export function deriveFirstActionFromIdea(raw: string): string {
  const text = stripLead(raw).replace(/\s+/g, ' ');
  if (!text) return '';
  const should = new RegExp(
    `\\b(?:should|can|must|will|needs? to|lets?\\s+(?:me|you|users?|people|clients?|customers?)|helps?\\s+(?:me|you|users?|people|clients?|customers?))\\s+((?:${ACTION_VERBS})\\b.{4,110})`,
    'i',
  );
  const toDo = new RegExp(`\\bto\\s+((?:${ACTION_VERBS})\\b.{4,110})`, 'i');
  const match = text.match(should) ?? text.match(toDo);
  if (!match) return '';
  const phrase = match[1]
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+(?:so\s+(?:that|they|we|you|i)\b|done when|done looks like|done is)\b.*$/i, '')
    .replace(/[,;:.!?]+$/, '');
  if (phrase.length < 6) return '';
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`.slice(0, 120);
}

/** Real scope line read from the idea when no catalog function matched. */
export function deriveScopeFromIdea(raw: string): string {
  const action = deriveFirstActionFromIdea(raw);
  if (action) return action;
  const text = stripLead(raw).replace(/[.!?].*$/, '');
  if (!text) return '';
  const match = text.match(/\b(?:with|that|where|which)\s+(.{8,110})$/i) ?? text.match(/\bfor\s+(.{8,110})$/i);
  if (!match) return '';
  const phrase = match[1]
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/,?\s+(?:so\s+that|so|done when|done looks like|done is)\b.*$/i, '')
    .replace(/[,;:.!?]+$/, '');
  if (phrase.length < 6) return '';
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`.slice(0, 120);
}

/** Real done line read from the idea when the idea did not state one. */
export function deriveGoalFromIdea(raw: string, name: string): string {
  const scope = deriveScopeFromIdea(raw);
  const subject = name.trim() || 'The build';
  if (scope) return `Done when ${subject} does its main job: ${scope.charAt(0).toLowerCase()}${scope.slice(1)}.`.slice(0, 400);
  const first = stripLead(raw).split(/(?<=[.!?])\s+/)[0]?.replace(/[,;:.!?]+$/, '') ?? '';
  if (first && first.length <= 160) return `Done when ${subject} works end to end: ${first}.`.slice(0, 400);
  return `Done when ${subject} works end to end in one pass.`.slice(0, 400);
}

/** Fills name and done line from the idea so no placeholder text ever shows. */
export function fillBriefFallbacks(raw: string, brief: Brief): Brief {
  const next = { ...brief };
  if (!next.name.trim()) {
    const name = deriveNameFromIdea(raw);
    if (name) next.name = name;
  }
  if (!next.goal.trim()) {
    const goal = deriveGoalFromIdea(raw, next.name);
    if (goal) next.goal = goal;
  }
  if (!next.users.trim()) {
    const forMatch = stripLead(raw).match(/\bfor\s+((?:my|our|a|an|the)?\s*[A-Za-z][A-Za-z0-9&'’-]*(?:\s+[A-Za-z0-9&'’-]+){0,4})/i);
    let phrase = forMatch ? forMatch[1].replace(/\s+/g, ' ').replace(/^(?:my|our|a|an|the)\s+/i, '').trim() : '';
    const words = phrase.split(/\s+/).filter(Boolean);
    if (words.length > 5 || /\bshop\b|\bstore\b|\bstudio\b/i.test(phrase)) phrase = '';
    if (phrase) next.users = `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`;
    else next.users = next.name ? `People who need ${next.name}` : 'People who need this build';
  }
  return next;
}

function validLook(id: unknown, fallback = DEFAULT_CARD_ID): string {
  return typeof id === 'string' && hasCard(id) ? id : fallback;
}

function validStack(id: unknown, fallback: string): string {
  return typeof id === 'string' && STACKS.some((stack) => stack.id === id) ? id : fallback;
}

/** Local rules only. Always available, no key, no network. */
export function inferLocal(raw: string): V2InferResult {
  const extracted = extractIdea(raw);
  const functions = [...new Set(['capture', ...extracted.functions])];
  const stackId = recommendStack(functions, raw);
  const brief = fillBriefFallbacks(raw, extracted.brief);
  const derivedScope = deriveScopeFromIdea(raw);
  const ownAdds = !functions.some((id) => id !== 'capture') && derivedScope ? [derivedScope] : [];
  const scopeText = scopeFromFunctions(functions, ownAdds);
  const topCard = rankLibrary(raw, functions)[0]?.card.id ?? defaultLibraryOrder()[0]?.card.id ?? DEFAULT_CARD_ID;
  return {
    brief,
    functions,
    ownAdds,
    nonGoals: extracted.nonGoals,
    look: validLook(topCard),
    stackId,
    questions: questionsFor(brief, scopeText),
    source: 'local',
  };
}

/** Merges checked model fields over the local result. Bad or missing fields keep the local value. */
export function mergeModelResult(local: V2InferResult, payload: V2ModelPayload, model: string): V2InferResult {
  const brief: Brief = { ...local.brief };
  const rawBrief = payload.brief && typeof payload.brief === 'object' ? payload.brief : {};
  (['name', 'problem', 'users', 'goal'] as const).forEach((key) => {
    const value = rawBrief[key];
    if (typeof value === 'string' && value.trim()) {
      const max = key === 'name' ? 80 : key === 'users' || key === 'goal' ? 400 : 600;
      brief[key] = value.replace(/\s+/g, ' ').trim().slice(0, max);
    }
  });
  const known = new Set(CATALOG.map((item) => item.id));
  const modelFunctions = Array.isArray(payload.functions)
    ? payload.functions.filter((id): id is string => typeof id === 'string' && known.has(id))
    : [];
  const functions = modelFunctions.length > 0 ? [...new Set(['capture', ...modelFunctions])] : local.functions;
  const modelNonGoals = Array.isArray(payload.nonGoals)
    ? payload.nonGoals
        .filter((line): line is string => typeof line === 'string' && line.trim().length > 3)
        .map((line) => line.replace(/\s+/g, ' ').trim().slice(0, 180))
        .slice(0, 16)
    : [];
  const ownAdds = local.ownAdds ?? [];
  return {
    brief: fillBriefFallbacks('', brief),
    functions,
    ownAdds,
    nonGoals: modelNonGoals.length > 0 ? modelNonGoals : local.nonGoals,
    look: validLook(payload.look, local.look),
    stackId: validStack(payload.stackId, recommendStack(functions, '')),
    questions: questionsFor(brief, scopeFromFunctions(functions, ownAdds)),
    source: 'model',
    model,
  };
}

interface ServerReply {
  ok?: boolean;
  source?: string;
  model?: string;
  payload?: V2ModelPayload;
}

/**
 * Calls the optional server-side free lane. If no endpoint, no model, a timeout or bad JSON,
 * the local result comes back unchanged. This function never asks for a key.
 */
export async function inferWithFreeLane(raw: string, local: V2InferResult): Promise<V2InferResult> {
  if (typeof fetch !== 'function') return local;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('/api/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: raw.slice(0, 12000), local }),
      signal: controller.signal,
    });
    if (!response.ok) return local;
    const reply = (await response.json()) as ServerReply;
    if (reply.ok && reply.source === 'model' && reply.payload && typeof reply.payload === 'object') {
      return mergeModelResult(local, reply.payload, reply.model || 'free-model');
    }
    return local;
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
  }
}

/** Builds the single v2 session that feeds the reused 12-part compiler. */
export function sessionFromInfer(raw: string, result: V2InferResult, base?: Session): Session {
  const fallback = emptySession();
  const start = base ?? { ...fallback, build: { ...fallback.build, tool: 'opencode' as const } };
  return {
    ...start,
    id: start.id || `s-${Math.random().toString(36).slice(2, 10)}`,
    raw: raw.slice(0, 20000),
    source: 'paste',
    brief: result.brief,
    extracted: true,
    functions: result.functions,
    nonGoals: result.nonGoals,
    ownAdds: result.ownAdds ?? [],
    look: { reference: result.look, accentFrom: null },
    stackId: result.stackId,
    build: { ...start.build, tool: start.build.tool || 'opencode' },
    updatedAt: new Date().toISOString(),
  };
}

/** One-line Defaults summary for tests and receipts. */
export function defaultLine(result: V2InferResult): string {
  const stack = STACKS.find((entry) => entry.id === result.stackId);
  return `${stack?.name ?? result.stackId} · ${catalogItem(result.functions[0])?.label ?? 'Capture'} · ${deriveObject(result.brief.name)}`;
}

