import type { Brief, Session } from '../v3/schema.ts';
import type { V2Compiled } from './contracts.ts';
import type { FreeLaneConfig } from './freeLane.ts';
import { buildRun, type RunSource, type RunState } from './run.ts';
import type { TeamStandards } from './team.ts';

/**
 * Single adapter for the run view.
 * The local scripted run is always the floor. The optional model path is this one
 * POST /api/run call: when a free model is configured it may rewrite the narration lines;
 * when it is missing or fails, the local scripted run comes back unchanged.
 */
interface RunReply {
  ok?: boolean;
  source?: string;
  model?: string;
  narration?: unknown;
}

interface ChatReply {
  choices?: Array<{ message?: { content?: string } }>;
  message?: { content?: string };
  response?: string;
}

export function parseRunNarration(content: string): string[] | null {
  if (typeof content !== 'string') return null;
  const clean = content.replace(/```(?:json)?/gi, '');
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const data = JSON.parse(clean.slice(start, end + 1)) as Record<string, unknown>;
    if (!Array.isArray(data.narration)) return null;
    const lines = data.narration
      .filter((line): line is string => typeof line === 'string')
      .map((line) => line.replace(/\s+/g, ' ').trim().slice(0, 180))
      .filter((line) => line.length > 4)
      .slice(0, 24);
    return lines.length > 0 ? lines : null;
  } catch {
    return null;
  }
}

export async function startRunThroughAdapter(session: Session, compiled: V2Compiled, fetchImpl: typeof fetch = fetch, team?: TeamStandards | null): Promise<RunState> {
  const local = buildRun(session, compiled, 'local', undefined, undefined, team);
  if (typeof fetchImpl !== 'function') return local;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetchImpl('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        raw: session.raw.slice(0, 4000),
        brief: session.brief,
        stackId: session.stackId,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return local;
    const reply = (await response.json()) as RunReply;
    if (!reply.ok || reply.source !== 'model' || !Array.isArray(reply.narration)) return local;
    const lines = reply.narration
      .filter((line): line is string => typeof line === 'string')
      .map((line) => line.replace(/\s+/g, ' ').trim().slice(0, 180))
      .filter((line) => line.length > 4)
      .slice(0, 24);
    if (lines.length === 0) return local;
    return buildRun(session, compiled, 'model' as RunSource, lines, reply.model || 'free-model', team);
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
  }
}

export interface RunModelReply {
  ok: boolean;
  source: RunSource;
  model?: string;
  narration?: string[];
  reason?: string;
}

/** Server-side model narration leg for the single run adapter. No key is ever read on the browser. */
export async function callRunModel(raw: string, brief: Partial<Brief>, config: FreeLaneConfig, fetchImpl: typeof fetch = fetch, timeoutMs = 9000): Promise<RunModelReply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (config.key) headers.Authorization = `Bearer ${config.key}`;
    const system = [
      'You narrate a short scripted local demo run for a software build. Return one JSON object only: {"narration":["..."]}.',
      'Write up to 14 short plain-English sentences in order. Each says what happened, what is next, or what the run needs from the person. No hype, no invented numbers, no em dashes.',
    ].join(' ');
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: JSON.stringify({ idea: raw.slice(0, 2000), brief }).slice(0, 5000) },
        ],
        temperature: 0.2,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, source: 'local', reason: `model http ${response.status}` };
    const data = (await response.json()) as ChatReply;
    const content = data.choices?.[0]?.message?.content ?? data.message?.content ?? data.response ?? '';
    const narration = parseRunNarration(typeof content === 'string' ? content : '');
    if (!narration) return { ok: false, source: 'local', reason: 'model reply was not JSON' };
    return { ok: true, source: 'model', model: config.label, narration };
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'model timeout' : 'model unreachable';
    return { ok: false, source: 'local', reason };
  } finally {
    clearTimeout(timer);
  }
}
