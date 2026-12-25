import { CATALOG } from '../v3/catalog.ts';
import { STACKS } from '../v3/stacks.ts';
import type { V2InferResult, V2ModelPayload } from './contracts.ts';
import { mergeModelResult } from './infer.ts';
import { V2_CARD_IDS } from './refcards.ts';

export interface FreeLaneConfig {
  url: string;
  model: string;
  key?: string;
  label: string;
}

/**
 * Reads an optional free or local OpenAI-compatible model from env.
 * Order: VORTEX_FREE_MODEL_URL, then OLLAMA_HOST, then OPENROUTER_API_KEY.
 * Returns null when nothing is set. No key is ever required or returned to the browser.
 */
export function readFreeLaneConfig(env: Record<string, string | undefined>): FreeLaneConfig | null {
  const url = env.VORTEX_FREE_MODEL_URL?.trim();
  const model = env.VORTEX_FREE_MODEL?.trim();
  const key = env.VORTEX_FREE_MODEL_KEY?.trim();
  if (url) {
    // Allow a base URL like http://localhost:11434/v1 or a full chat-completions URL.
    const full = /\/chat\/completions\/?$/.test(url) ? url : `${url.replace(/\/+$/, '')}/chat/completions`;
    const name = model || 'free';
    return { url: full, model: name, key: key || undefined, label: name };
  }
  const ollama = env.OLLAMA_HOST?.trim();
  if (ollama) {
    const base = /^https?:\/\//i.test(ollama) ? ollama : `http://${ollama}`;
    const name = model || 'llama3.2';
    return { url: `${base.replace(/\/+$/, '')}/v1/chat/completions`, model: name, label: `ollama · ${name}` };
  }
  const openrouter = env.OPENROUTER_API_KEY?.trim();
  if (openrouter) {
    const name = model || 'meta-llama/llama-3.3-70b-instruct:free';
    return { url: 'https://openrouter.ai/api/v1/chat/completions', model: name, key: openrouter, label: `openrouter · ${name}` };
  }
  return null;
}

export function buildModelMessages(raw: string): Array<{ role: 'system' | 'user'; content: string }> {
  const functionIds = CATALOG.map((item) => item.id).join(', ');
  const system = [
    'You read a messy product idea and return one JSON object only. No markdown, no prose.',
    'Shape: {"brief":{"name":"","problem":"","users":"","goal":""},"functions":["capture"],"nonGoals":["No ..."],"look":"night-instrument","stackId":"local-web"}',
    `functions must use ids from: ${functionIds}. Always include "capture".`,
    `look must be one of: ${V2_CARD_IDS.join(', ')}.`,
    `stackId must be one of: ${STACKS.map((stack) => stack.id).join(', ')}.`,
    'name is 1-5 words. problem, users and goal are one short plain sentence each. No hype. No invented numbers.',
  ].join(' ');
  return [
    { role: 'system', content: system },
    { role: 'user', content: raw.slice(0, 8000) },
  ];
}

/** Pulls the first JSON object out of a model reply and checks its top-level shape. */
export function parseModelContent(content: string): V2ModelPayload | null {
  if (typeof content !== 'string') return null;
  const fenced = content.replace(/```(?:json)?/gi, '');
  const start = fenced.indexOf('{');
  const end = fenced.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const data = JSON.parse(fenced.slice(start, end + 1)) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const record = data as Record<string, unknown>;
    const payload: V2ModelPayload = {};
    if (record.brief && typeof record.brief === 'object' && !Array.isArray(record.brief)) {
      const brief = record.brief as Record<string, unknown>;
      payload.brief = {};
      (['name', 'problem', 'users', 'goal'] as const).forEach((key) => {
        if (typeof brief[key] === 'string') payload.brief![key] = brief[key] as string;
      });
    }
    if (Array.isArray(record.functions)) payload.functions = record.functions.filter((id): id is string => typeof id === 'string');
    if (Array.isArray(record.nonGoals)) payload.nonGoals = record.nonGoals.filter((line): line is string => typeof line === 'string');
    if (typeof record.look === 'string') payload.look = record.look;
    if (typeof record.stackId === 'string') payload.stackId = record.stackId;
    return payload;
  } catch {
    return null;
  }
}

export interface FreeLaneCall {
  ok: boolean;
  result: V2InferResult;
  model?: string;
  reason?: string;
}

interface ChatReply {
  choices?: Array<{ message?: { content?: string } }>;
  message?: { content?: string };
  response?: string;
}

/** Calls a free or local model. Any failure returns the local result with a short reason. */
export async function callFreeLane(
  raw: string,
  local: V2InferResult,
  config: FreeLaneConfig | null,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 12000,
): Promise<FreeLaneCall> {
  if (!config) return { ok: false, result: local, reason: 'no model configured' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (config.key) headers.Authorization = `Bearer ${config.key}`;
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: config.model, messages: buildModelMessages(raw), temperature: 0.2, stream: false }),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, result: local, reason: `model http ${response.status}` };
    const data = (await response.json()) as ChatReply;
    const content = data.choices?.[0]?.message?.content ?? data.message?.content ?? data.response ?? '';
    const payload = parseModelContent(typeof content === 'string' ? content : '');
    if (!payload) return { ok: false, result: local, reason: 'model reply was not JSON' };
    const merged = mergeModelResult(local, payload, config.label);
    return { ok: true, result: { ...merged, source: 'model', model: config.label }, model: config.label };
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'model timeout' : 'model unreachable';
    return { ok: false, result: local, reason };
  } finally {
    clearTimeout(timer);
  }
}
