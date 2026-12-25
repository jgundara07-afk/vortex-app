import { CATALOG, catalogItem, deriveObject } from '../v3/catalog.ts';
import { EXAMPLES, extractIdea } from '../v3/extract.ts';
import { emptySession, type Brief, type Session } from '../v3/schema.ts';
import { recommendStack, STACKS } from '../v3/stacks.ts';
import type { V2InferResult, V2ModelPayload, V2Question } from './contracts.ts';
import { defaultLibraryOrder, rankLibrary } from './rank.ts';
import { DEFAULT_CARD_ID, hasCard } from './refcards.ts';

export { EXAMPLES };

/** At most three questions, and only for fields the idea did not answer. */
export function questionsFor(brief: Brief): V2Question[] {
  const out: V2Question[] = [];
  if (!brief.name.trim()) out.push({ id: 'name', label: 'What is it called?' });
  if (!brief.users.trim()) out.push({ id: 'users', label: 'Who is it for?' });
  if (!brief.goal.trim()) out.push({ id: 'goal', label: 'What does done look like?' });
  return out.slice(0, 3);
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
  const brief = { ...extracted.brief };
  const topCard = rankLibrary(raw, functions)[0]?.card.id ?? defaultLibraryOrder()[0]?.card.id ?? DEFAULT_CARD_ID;
  return {
    brief,
    functions,
    nonGoals: extracted.nonGoals,
    look: validLook(topCard),
    stackId,
    questions: questionsFor(brief),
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
  return {
    brief,
    functions,
    nonGoals: modelNonGoals.length > 0 ? modelNonGoals : local.nonGoals,
    look: validLook(payload.look, local.look),
    stackId: validStack(payload.stackId, recommendStack(functions, '')),
    questions: questionsFor(brief),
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
    ownAdds: [],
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

