import type { Brief, Session } from '../v3/schema.ts';
import type { FreeLaneConfig } from './freeLane.ts';
import { applyLocalEdit, type EditOutcome } from './streamEdit.ts';

/**
 * Single adapter for stream edits. Local rules run first and are always the floor.
 * The optional model path is this one POST /api/edit call: when no model is configured
 * or the call fails, the local EditOutcome comes back unchanged.
 */
export interface EditPayload {
  brief?: Partial<Brief>;
  ownAdds?: string[];
  nonGoals?: string[];
}

interface EditReply {
  ok?: boolean;
  source?: string;
  model?: string;
  payload?: EditPayload;
}

function mergeEdit(session: Session, payload: EditPayload): Session | null {
  let changed = false;
  const brief: Brief = { ...session.brief };
  const rawBrief = payload.brief && typeof payload.brief === 'object' ? payload.brief : {};
  (['name', 'problem', 'users', 'goal'] as const).forEach((key) => {
    const value = rawBrief[key];
    if (typeof value === 'string' && value.trim()) {
      const max = key === 'name' ? 80 : key === 'users' || key === 'goal' ? 400 : 600;
      const clean = value.replace(/\s+/g, ' ').trim().slice(0, max);
      if (clean !== brief[key]) {
        brief[key] = clean;
        changed = true;
      }
    }
  });
  const cleanList = (value: unknown, max: number): string[] | null => {
    if (!Array.isArray(value)) return null;
    return value
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 1)
      .map((item) => item.replace(/\s+/g, ' ').trim().slice(0, 180))
      .slice(0, max);
  };
  let ownAdds = session.ownAdds;
  const modelAdds = cleanList(payload.ownAdds, 24);
  if (modelAdds && JSON.stringify(modelAdds) !== JSON.stringify(session.ownAdds)) {
    ownAdds = modelAdds;
    changed = true;
  }
  let nonGoals = session.nonGoals;
  const modelNonGoals = cleanList(payload.nonGoals, 24);
  if (modelNonGoals && JSON.stringify(modelNonGoals) !== JSON.stringify(session.nonGoals)) {
    nonGoals = modelNonGoals;
    changed = true;
  }
  if (!changed) return null;
  return { ...session, brief, ownAdds, nonGoals, updatedAt: new Date().toISOString() };
}

export async function applyEditThroughAdapter(session: Session, instruction: string, fetchImpl: typeof fetch = fetch): Promise<EditOutcome> {
  const local = applyLocalEdit(session, instruction);
  if (typeof fetchImpl !== 'function') return local;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetchImpl('/api/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instruction: instruction.slice(0, 800),
        session: {
          brief: session.brief,
          ownAdds: session.ownAdds,
          nonGoals: session.nonGoals,
          functions: session.functions,
          look: session.look,
          stackId: session.stackId,
        },
      }),
      signal: controller.signal,
    });
    if (!response.ok) return local;
    const reply = (await response.json()) as EditReply;
    if (!reply.ok || !reply.payload || typeof reply.payload !== 'object') return local;
    const merged = mergeEdit(session, reply.payload);
    if (!merged) return local;
    return {
      ok: true,
      session: merged,
      summary: `Applied your edit with ${reply.model || 'the free lane'}.`,
      source: 'model',
    };
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
  }
}

export interface EditModelReply {
  ok: boolean;
  source: 'model' | 'local';
  model?: string;
  reason?: string;
  payload?: EditPayload;
}

interface ChatReply {
  choices?: Array<{ message?: { content?: string } }>;
  message?: { content?: string };
  response?: string;
}

function parseEditPayload(content: string): EditPayload | null {
  if (typeof content !== 'string') return null;
  const clean = content.replace(/```(?:json)?/gi, '');
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const data = JSON.parse(clean.slice(start, end + 1)) as Record<string, unknown>;
    const payload: EditPayload = {};
    if (data.brief && typeof data.brief === 'object' && !Array.isArray(data.brief)) {
      const brief = data.brief as Record<string, unknown>;
      payload.brief = {};
      (['name', 'problem', 'users', 'goal'] as const).forEach((key) => {
        if (typeof brief[key] === 'string') payload.brief![key] = brief[key] as string;
      });
    }
    if (Array.isArray(data.ownAdds)) payload.ownAdds = data.ownAdds.filter((item): item is string => typeof item === 'string');
    if (Array.isArray(data.nonGoals)) payload.nonGoals = data.nonGoals.filter((item): item is string => typeof item === 'string');
    return payload;
  } catch {
    return null;
  }
}

/** Server-side model leg for the single stream-edit adapter. No key is ever read on the browser. */
export async function callEditModel(
  instruction: string,
  snapshot: Record<string, unknown>,
  config: FreeLaneConfig,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 9000,
): Promise<EditModelReply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (config.key) headers.Authorization = `Bearer ${config.key}`;
    const system = [
      'You apply one plain-English edit to a software build brief. Return one JSON object only: {"brief":{"name":"","problem":"","users":"","goal":""},"ownAdds":["..."],"nonGoals":["No ..."]}.',
      'Keep every existing field unless the edit changes it. ownAdds are concrete requirements from the user. nonGoals start with "No ". No hype, no invented numbers, no placeholder words.',
    ].join(' ');
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: JSON.stringify({ edit: instruction, session: snapshot }).slice(0, 8000) },
        ],
        temperature: 0.2,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, source: 'local', reason: `model http ${response.status}` };
    const data = (await response.json()) as ChatReply;
    const content = data.choices?.[0]?.message?.content ?? data.message?.content ?? data.response ?? '';
    const payload = parseEditPayload(typeof content === 'string' ? content : '');
    if (!payload) return { ok: false, source: 'local', reason: 'model reply was not JSON' };
    return { ok: true, source: 'model', model: config.label, payload };
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'model timeout' : 'model unreachable';
    return { ok: false, source: 'local', reason };
  } finally {
    clearTimeout(timer);
  }
}
