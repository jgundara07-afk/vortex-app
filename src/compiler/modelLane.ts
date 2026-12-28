// Gate 3: optional model lane. One pluggable provider interface (OpenAI-compatible or Ollama),
// strict JSON only, two passes maximum (expand, then critique), one repair attempt per pass.
// Model output may fill only empty or low-confidence schema fields. Every field is validated
// for type, range, hex format, ban obedience, exact quote grounding and reference presence.
// Any failed field falls back to the deterministic value; the rest of the run continues.
// Keys come from environment variables or a home-directory settings file, never from the repo,
// and no key value is ever returned in a report, printed or logged.
import type { DesignGraph, EdgeCaseSpec, ScalingPlan, StackChoice, SystemSpec, VortexGraph } from './types.ts';

export type ProviderKind = 'openai-compatible' | 'ollama';
export type LaneStatus = 'off' | 'unavailable' | 'ran' | 'fixture';

export interface ModelProvider {
  id: string;
  name: string;
  kind: ProviderKind;
  baseUrl: string;
  model: string;
  /** Fixture providers are labelled fixture and never count as a live model run. */
  fixture?: boolean;
  probe(): Promise<boolean>;
  complete(request: { system: string; user: string }): Promise<{ text: string; usage?: { promptTokens?: number; completionTokens?: number } }>;
}

export interface ModelLaneSettings {
  enabled: boolean;
  provider: 'off' | ProviderKind;
  baseUrl: string;
  model: string;
  apiKeyEnv: string;
  timeoutMs: number;
  inputUsdPer1k?: number;
  outputUsdPer1k?: number;
  source: 'env' | 'settings-file' | 'default';
}

export interface ModelLaneDeps {
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
  homeDir?: string;
  cwd?: string;
  now?: () => number;
}

export interface RejectionEntry {
  pass: 'expand' | 'critic' | 'provider';
  field: string;
  reason: string;
  valuePreview: string;
}

export interface AcceptedField {
  field: string;
  value: unknown;
  pass: 'expand' | 'critic';
}

export interface CriticDefect {
  kind: string;
  field: string;
  detail: string;
}

export interface ModelLanePassRecord {
  pass: 'expand' | 'critic';
  calls: number;
  validJson: boolean;
  accepted: number;
  rejected: number;
}

export interface ModelLaneReport {
  status: LaneStatus;
  provider?: string;
  model?: string;
  /** Model name used in the fidelity label; never a key. */
  label: string;
  reason?: string;
  passes: ModelLanePassRecord[];
  accepted: AcceptedField[];
  rejected: RejectionEntry[];
  defects: CriticDefect[];
  latencyMs: number;
  usage: {
    calls: number;
    promptTokens: number | null;
    completionTokens: number | null;
    costUsd: number | null;
    costLabel: string;
  };
  fallback: 'none' | 'deterministic';
}

export const LANE_LABEL_OFF = 'Built from Vortex rules. No model lane ran.';
export const DEFAULT_MODEL_LANE_SETTINGS: ModelLaneSettings = {
  enabled: false, provider: 'off', baseUrl: '', model: '', apiKeyEnv: 'OPENAI_API_KEY', timeoutMs: 8000, source: 'default',
};
export const MAX_CALLS_PER_PASS = 2; // one call plus one repair attempt when JSON is invalid

/** Package names the deterministic stack allowlist accepts. Anything else is an invented package. */
export const ALLOWED_PACKAGES = [
  'Node 22', 'Node 22 LTS', 'npm', 'React 19', 'TypeScript 5', 'Vite 5', 'Vite 6',
  'Zustand 5', 'Canvas 2D', 'WebAudio', 'IndexedDB', 'localStorage', 'Vitest', 'Playwright',
  'PostgreSQL 16', 'Redis 7', 'SQLite', 'S3-compatible object storage', 'Express 5', 'Fastify 5',
  'React Router 7', 'Zod 3', 'date-fns 4', 'Sharp 0.33', 'Nodemailer 6', 'Stripe 17',
];

const PLACEHOLDER_RE = /\b(lorem ipsum|todo|tbd|coming soon|placeholder|replace this with|sample text|dummy data)\b/i;
const HEX_RE = /#[0-9a-fA-F]+/g;

function preview(value: unknown): string {
  let text: string;
  try {
    text = typeof value === 'string' ? value : JSON.stringify(value);
  } catch {
    text = String(value);
  }
  if (text === undefined) text = '';
  return text.replace(/\s+/g, ' ').slice(0, 120);
}

/** Never returns or logs the key value; callers only learn whether a key variable is set. */
export function keyIsSet(settings: ModelLaneSettings, env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env[settings.apiKeyEnv]);
}

function authHeaders(settings: ModelLaneSettings, env: Record<string, string | undefined>): Record<string, string> {
  const key = env[settings.apiKeyEnv];
  return key ? { Authorization: `Bearer ${key}` } : {};
}

export function createProvider(settings: ModelLaneSettings, deps: ModelLaneDeps = {}): ModelProvider | null {
  if (!settings.enabled || settings.provider === 'off' || !settings.baseUrl || !settings.model) return null;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const env = deps.env ?? process.env;
  const timeoutMs = settings.timeoutMs;
  const kind = settings.provider;
  const baseUrl = settings.baseUrl.replace(/\/+$/, '');
  const provider: ModelProvider = {
    id: `http-${kind}`,
    name: kind === 'ollama' ? 'Ollama' : 'OpenAI-compatible',
    kind,
    baseUrl,
    model: settings.model,
    async probe() {
      try {
        const url = kind === 'ollama' ? `${baseUrl}/api/tags` : `${baseUrl}/models`;
        const res = await fetchImpl(url, {
          method: 'GET',
          headers: kind === 'ollama' ? {} : authHeaders(settings, env),
          signal: AbortSignal.timeout(Math.min(timeoutMs, 3000)),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    async complete(request) {
      const url = kind === 'ollama' ? `${baseUrl}/api/chat` : `${baseUrl}/chat/completions`;
      const body = kind === 'ollama'
        ? { model: settings.model, stream: false, format: 'json', messages: [{ role: 'system', content: request.system }, { role: 'user', content: request.user }], options: { temperature: 0 } }
        : { model: settings.model, temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: request.system }, { role: 'user', content: request.user }] };
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(kind === 'ollama' ? {} : authHeaders(settings, env)) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`endpoint returned HTTP ${res.status}`);
      const json = await res.json() as Record<string, unknown>;
      let text = '';
      let promptTokens: number | undefined;
      let completionTokens: number | undefined;
      if (kind === 'ollama') {
        const message = json.message as { content?: unknown } | undefined;
        text = typeof message?.content === 'string' ? message.content : '';
        promptTokens = typeof json.prompt_eval_count === 'number' ? json.prompt_eval_count : undefined;
        completionTokens = typeof json.eval_count === 'number' ? json.eval_count : undefined;
      } else {
        const choices = json.choices as Array<{ message?: { content?: unknown } }> | undefined;
        text = typeof choices?.[0]?.message?.content === 'string' ? choices[0].message.content : '';
        const usage = json.usage as { prompt_tokens?: number; completion_tokens?: number } | undefined;
        promptTokens = typeof usage?.prompt_tokens === 'number' ? usage.prompt_tokens : undefined;
        completionTokens = typeof usage?.completion_tokens === 'number' ? usage.completion_tokens : undefined;
      }
      if (!text) throw new Error('endpoint returned an empty completion');
      return { text, usage: { promptTokens, completionTokens } };
    },
  };
  return provider;
}

/** Merge key env with provider for tests: fixture provider is explicitly labelled fixture. */
export function makeFixtureProvider(responder: (call: number, request: { system: string; user: string }) => string, kind: ProviderKind = 'openai-compatible'): ModelProvider {
  let calls = 0;
  return {
    id: 'fixture-provider',
    name: 'Fixture provider (not a live model)',
    kind,
    baseUrl: 'fixture://local',
    model: 'fixture-model-v0',
    fixture: true,
    async probe() { return true; },
    async complete(request) {
      calls += 1;
      const text = responder(calls, request);
      return { text, usage: { promptTokens: Math.max(1, Math.ceil(request.user.length / 4)), completionTokens: Math.max(1, Math.ceil(text.length / 4)) } };
    },
  };
}

// ---------- validation helpers ----------

/** Strict JSON only: no prose, no code fences, no trailing text. */
export function parseStrictJson(text: string): { ok: true; value: Record<string, unknown> } | { ok: false; reason: string } {
  const trimmed = (text ?? '').trim();
  if (!trimmed) return { ok: false, reason: 'empty output' };
  if (/^```/.test(trimmed) || /```/.test(trimmed)) return { ok: false, reason: 'strict JSON only: code fences are not allowed' };
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return { ok: false, reason: 'strict JSON only: output must be one JSON object, no prose' };
  let value: unknown;
  try {
    value = JSON.parse(trimmed);
  } catch (error) {
    return { ok: false, reason: `invalid JSON: ${error instanceof Error ? error.message : 'parse error'}` };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'strict JSON only: top level must be an object' };
  return { ok: true, value: value as Record<string, unknown> };
}

export function bannedTermsFromGraph(graph: VortexGraph): string[] {
  const terms = new Set<string>();
  const text = graph.answers.map((a) => a.text).join('. ').toLowerCase();
  const banSignals = graph.bans.map((s) => `${s.value} ${s.normalized}`.toLowerCase());
  for (const source of [text, ...banSignals]) {
    for (const m of source.matchAll(/\b(?:no|never|avoid|without|not|ban)\s+([a-z][a-z-]{2,})/g)) terms.add(m[1]);
  }
  // Colour ban words named in style packs count as explicit when the user named them.
  for (const colour of ['purple', 'violet', 'magenta', 'neon', 'gradient', 'glassmorphism', 'payments', 'checkout', 'stripe', 'ads', 'tracking', 'login']) {
    if (new RegExp(`\\b(?:no|never|avoid|without|not)\\b[^.]{0,30}\\b${colour}\\b`, 'i').test(text)) terms.add(colour);
    if (banSignals.some((line) => line.includes(colour))) terms.add(colour);
  }
  return [...terms].filter((t) => t.length >= 3);
}

function answerCorpus(graph: VortexGraph): string {
  return [graph.sourceInput.idea ?? '', ...graph.answers.map((a) => a.text)].join('\n');
}

function quoteExists(graph: VortexGraph, quote: string): boolean {
  const q = quote.trim();
  if (q.length < 2) return false;
  if (graph.sourceInput.dump && graph.sourceInput.dump.includes(q)) return true;
  return answerCorpus(graph).includes(q);
}

interface FieldContext {
  graph: VortexGraph;
  banned: string[];
  acceptedExpand: Set<string>;
}

function baseStringCheck(ctx: FieldContext, value: unknown, field: string, maxLen: number): { ok: true; text: string } | { ok: false; reason: string } {
  if (typeof value !== 'string') return { ok: false, reason: 'type error: expected a string' };
  const text = value.trim();
  if (text.length < 2) return { ok: false, reason: 'range error: string is too short' };
  if (text.length > maxLen) return { ok: false, reason: `range error: string is longer than ${maxLen} characters` };
  if (PLACEHOLDER_RE.test(text)) return { ok: false, reason: 'placeholder text rejected' };
  for (const hex of text.match(HEX_RE) ?? []) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return { ok: false, reason: `hex format error: ${hex} is not a 6-digit hex colour` };
  }
  const lower = text.toLowerCase();
  for (const term of ctx.banned) {
    if (term.length >= 3 && new RegExp(`\\b${term.replace(/[^a-z0-9-]/g, '')}\\b`, 'i').test(lower)) {
      // A negation inside the proposal itself ("no purple") is still not trusted; reject bans to be safe.
      return { ok: false, reason: `ban override: contains explicitly banned term "${term}"` };
    }
  }
  return { ok: true, text };
}

function quoteCheck(ctx: FieldContext, value: unknown): { ok: true; quote?: string } | { ok: false; reason: string } {
  if (value === undefined || value === null || value === '') return { ok: true };
  if (typeof value !== 'string') return { ok: false, reason: 'type error: evidenceQuote must be a string' };
  if (!quoteExists(ctx.graph, value)) return { ok: false, reason: `invented quote: "${preview(value)}" does not appear in any answer` };
  return { ok: true, quote: value };
}

/** Validate one top-level expand field. Returns an accepted value or a rejection reason. */
export function validateExpandField(field: string, raw: unknown, graph: VortexGraph, acceptedExpand: Set<string> = new Set()): { ok: true; value: unknown } | { ok: false; reason: string } {
  const ctx: FieldContext = { graph, banned: bannedTermsFromGraph(graph), acceptedExpand };
  const a = graph.architecture;
  const d = graph.design;
  const already = (name: string) => a.systems.some((s) => s.name.toLowerCase() === name.toLowerCase());
  if (field === 'chains') return { ok: false, reason: 'unknown field rejected' };
  if (field === 'themeName') {
    const checked = baseStringCheck(ctx, raw, field, 60);
    if (!checked.ok) return checked;
    if (graph.name.provenance === 'explicit') return { ok: false, reason: 'fill-only: explicit name is occupied' };
    return { ok: true, value: checked.text };
  }
  if (field === 'domainUnderstanding') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 4) return { ok: false, reason: 'type error: domainUnderstanding must be an array of 1 to 4 short points' };
    const out: string[] = [];
    for (const item of raw) {
      const checked = baseStringCheck(ctx, item, field, 180);
      if (!checked.ok) return checked;
      out.push(checked.text);
    }
    return { ok: true, value: out };
  }
  if (field === 'systems') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) return { ok: false, reason: 'type error: systems must be an array of 1 to 3 objects' };
    const out: Array<{ name: string; responsibility: string }> = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return { ok: false, reason: 'type error: each system must be an object' };
      const obj = item as Record<string, unknown>;
      const name = baseStringCheck(ctx, obj.name ?? obj.title, field, 60);
      if (!name.ok) return name;
      const responsibility = baseStringCheck(ctx, obj.responsibility ?? obj.detail, field, 240);
      if (!responsibility.ok) return responsibility;
      const quote = quoteCheck(ctx, obj.evidenceQuote);
      if (!quote.ok) return quote;
      if (already(name.text) || out.some((o) => o.name.toLowerCase() === name.text.toLowerCase()) || a.systems.length + out.length >= 8) return { ok: false, reason: `fill-only: system "${name.text}" is occupied or over the cap` };
      out.push({ name: name.text, responsibility: responsibility.text });
    }
    return { ok: true, value: out };
  }
  if (field === 'content') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) return { ok: false, reason: 'type error: content must be an array of 1 to 3 strings' };
    const out: string[] = [];
    for (const item of raw) {
      const checked = baseStringCheck(ctx, item, field, 180);
      if (!checked.ok) return checked;
      if (a.content.seed.some((s) => s.toLowerCase() === checked.text.toLowerCase()) || out.includes(checked.text)) return { ok: false, reason: 'fill-only: content line already exists' };
      out.push(checked.text);
    }
    return { ok: true, value: out };
  }
  if (field === 'edgeCases') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) return { ok: false, reason: 'type error: edgeCases must be an array of 1 to 3 objects' };
    const out: Array<{ title: string; detail: string; test: string }> = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return { ok: false, reason: 'type error: each edge case must be an object' };
      const obj = item as Record<string, unknown>;
      const title = baseStringCheck(ctx, obj.title, field, 70);
      if (!title.ok) return title;
      const detail = baseStringCheck(ctx, obj.detail, field, 240);
      if (!detail.ok) return detail;
      const test = baseStringCheck(ctx, obj.test, field, 200);
      if (!test.ok) return test;
      const quote = quoteCheck(ctx, obj.evidenceQuote);
      if (!quote.ok) return quote;
      if (a.edgeCases.some((e) => e.title.toLowerCase() === title.text.toLowerCase()) || out.some((o) => o.title.toLowerCase() === title.text.toLowerCase())) return { ok: false, reason: `fill-only: edge case "${title.text}" already exists` };
      out.push({ title: title.text, detail: detail.text, test: test.text });
    }
    return { ok: true, value: out };
  }
  if (field === 'referenceTraits') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) return { ok: false, reason: 'type error: referenceTraits must be an array of 1 to 3 objects' };
    const out: Array<{ name: string; traits: string[] }> = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return { ok: false, reason: 'type error: each reference trait item must be an object' };
      const obj = item as Record<string, unknown>;
      const name = baseStringCheck(ctx, obj.name, field, 80);
      if (!name.ok) return name;
      const ref = d.references.find((r) => r.name.toLowerCase() === name.text.toLowerCase()) ?? d.references.find((r) => r.name.toLowerCase().includes(name.text.toLowerCase()));
      if (!ref) return { ok: false, reason: `invented reference: "${name.text}" is not in the brief or pack references` };
      if (!Array.isArray(obj.traits) || obj.traits.length < 1 || obj.traits.length > 5) return { ok: false, reason: 'type error: traits must hold 1 to 5 short trait words' };
      const traits: string[] = [];
      for (const t of obj.traits) {
        const checked = baseStringCheck(ctx, t, field, 40);
        if (!checked.ok) return checked;
        traits.push(checked.text);
      }
      const quote = quoteCheck(ctx, obj.evidenceQuote);
      if (!quote.ok) return quote;
      if (!quote.quote) return { ok: false, reason: 'reference trait rejected: no exact user quote grounds the traits' };
      if (d.references.some((r) => r.name === ref.name && r.traitsKnown) && d.traits.length > 0) return { ok: false, reason: `fill-only: reference "${ref.name}" already has traits` };
      out.push({ name: ref.name, traits });
    }
    return { ok: true, value: out };
  }
  if (field === 'stackPackages') {
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 2) return { ok: false, reason: 'type error: stackPackages must be an array of 1 to 2 objects' };
    const out: Array<{ job: string; name: string; why: string }> = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return { ok: false, reason: 'type error: each stack package must be an object' };
      const obj = item as Record<string, unknown>;
      const job = baseStringCheck(ctx, obj.job, field, 40);
      if (!job.ok) return job;
      const name = baseStringCheck(ctx, obj.name, field, 60);
      if (!name.ok) return name;
      const why = baseStringCheck(ctx, obj.why, field, 180);
      if (!why.ok) return why;
      if (!ALLOWED_PACKAGES.some((p) => p.toLowerCase() === name.text.toLowerCase())) return { ok: false, reason: `invented package: "${name.text}" is not in the stack allowlist` };
      if (a.stack.choices.some((c) => c.job.toLowerCase() === job.text.toLowerCase()) || out.some((o) => o.job.toLowerCase() === job.text.toLowerCase())) return { ok: false, reason: `fill-only: stack job "${job.text}" is occupied` };
      out.push({ job: job.text, name: name.text, why: why.text });
    }
    return { ok: true, value: out };
  }
  return { ok: false, reason: `unknown field rejected: "${field}"` };
}

const CRITIC_DEFECT_KINDS = ['ban-violation', 'contradiction', 'vague-stack', 'missing-edge-case', 'placeholder'];

function validateCritic(raw: Record<string, unknown>, graph: VortexGraph, acceptedExpand: Set<string>): {
  defects: CriticDefect[];
  repairs: AcceptedField[];
  rejected: RejectionEntry[];
} {
  const defects: CriticDefect[] = [];
  const repairs: AcceptedField[] = [];
  const rejected: RejectionEntry[] = [];
  const reject = (field: string, reason: string, value: unknown) => rejected.push({ pass: 'critic', field, reason, valuePreview: preview(value) });
  const rawDefects = raw.defects ?? [];
  if (!Array.isArray(rawDefects)) reject('defects', 'type error: defects must be an array', rawDefects);
  else if (rawDefects.length > 12) reject('defects', 'range error: more than 12 defects', rawDefects);
  else {
    for (const item of rawDefects) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) { reject('defects', 'type error: defect must be an object', item); continue; }
      const obj = item as Record<string, unknown>;
      if (typeof obj.kind !== 'string' || !CRITIC_DEFECT_KINDS.includes(obj.kind)) { reject('defects.kind', `unknown defect kind: "${preview(obj.kind)}"`, obj.kind); continue; }
      if (typeof obj.field !== 'string' || !obj.field.trim()) { reject('defects.field', 'type error: defect field must be a string', obj.field); continue; }
      if (typeof obj.detail !== 'string' || obj.detail.trim().length < 3 || obj.detail.length > 200 || PLACEHOLDER_RE.test(obj.detail)) { reject('defects.detail', 'range or placeholder error in defect detail', obj.detail); continue; }
      if (HEX_RE.test(obj.detail)) { HEX_RE.lastIndex = 0; } // reset stateful regex
      defects.push({ kind: obj.kind, field: obj.field.trim(), detail: obj.detail.trim() });
    }
  }
  const rawRepairs = raw.repairs ?? [];
  if (!Array.isArray(rawRepairs)) reject('repairs', 'type error: repairs must be an array', rawRepairs);
  else {
    for (const item of rawRepairs) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) { reject('repairs', 'type error: repair must be an object', item); continue; }
      const obj = item as Record<string, unknown>;
      const field = typeof obj.field === 'string' ? obj.field.trim() : '';
      if (!field) { reject('repairs.field', 'type error: repair field must be a string', obj.field); continue; }
      if (!acceptedExpand.has(field)) {
        reject(field, 'explicit-signal override: critic cannot change a field the model did not fill or a deterministic field', obj.value);
        continue;
      }
      const checked = validateExpandField(field, obj.value, graph, acceptedExpand);
      if (!checked.ok) { reject(field, `critic repair rejected: ${checked.reason}`, obj.value); continue; }
      const existing = repairs.findIndex((r) => r.field === field);
      if (existing >= 0) repairs[existing] = { field, value: checked.value, pass: 'critic' };
      else repairs.push({ field, value: checked.value, pass: 'critic' });
    }
  }
  return { defects, repairs, rejected };
}

const EXPAND_SYSTEM = `You are the expand pass of a strict architecture compiler. Return ONE JSON object only. No prose, no code fences.
Allowed keys: themeName (string), domainUnderstanding (array of 1-4 short strings), systems (array of 1-3 {name, responsibility, evidenceQuote}), content (array of 1-3 strings), edgeCases (array of 1-3 {title, detail, test, evidenceQuote}), referenceTraits (array of 1-3 {name, traits, evidenceQuote}), stackPackages (array of 1-2 {job, name, why}).
Rules: fill only empty or low-confidence fields. Never override explicit answers, bans, timebox, style pack or stack. evidenceQuote must be an exact substring of the answers. Never invent a pack, package, reference or trait. No placeholders. If unsure, return {"defects": []} or omit the key.`;
const CRITIC_SYSTEM = `You are the critic pass of a strict architecture compiler. Return ONE JSON object only. No prose, no code fences.
Schema: {"defects":[{"kind":"ban-violation"|"contradiction"|"vague-stack"|"missing-edge-case"|"placeholder","field":"...","detail":"..."}],"repairs":[{"field":"...","value":...}]}.
Repairs may only touch fields the expand pass filled, never deterministic fields, explicit bans, stack choices or references. Return {"defects":[],"repairs":[]} when nothing is wrong.`;

function expandPrompt(graph: VortexGraph): string {
  return JSON.stringify({
    task: 'expand empty or low-confidence fields only; strict JSON object',
    idea: graph.sourceInput.idea,
    answers: graph.answers.map((a) => ({ id: a.id, text: a.text })),
    domainPackIds: graph.domainPackIds,
    stylePackId: graph.design.packId,
    bans: graph.bans.map((b) => b.value),
    occupied: {
      name: graph.name.value,
      systems: graph.architecture.systems.map((s) => s.name),
      edgeCases: graph.architecture.edgeCases.map((e) => e.title),
      stackJobs: graph.architecture.stack.choices.map((c) => c.job),
      references: graph.design.references.map((r) => ({ name: r.name, traitsKnown: r.traitsKnown })),
    },
  });
}

function criticPrompt(graph: VortexGraph, accepted: AcceptedField[]): string {
  return JSON.stringify({
    task: 'critique the deterministic draft and the accepted model fields; strict JSON object',
    deterministic: {
      pack: graph.design.packId,
      domainPackIds: graph.domainPackIds,
      bans: graph.bans.map((b) => b.value),
      stack: graph.architecture.stack.choices.map((c) => `${c.job}: ${c.name}`),
      edgeCaseTitles: graph.architecture.edgeCases.map((e) => e.title),
    },
    acceptedModelFields: accepted,
  });
}

function labelFor(status: LaneStatus, provider?: ModelProvider): string {
  if (status === 'ran' && provider) return `Built from Vortex rules with model ${provider.model} (${provider.name}). Deterministic fields kept; rejected fields fell back.`;
  if (status === 'fixture' && provider) return `Built from Vortex rules with fixture provider ${provider.model} (${provider.name}); not a live model run.`;
  return LANE_LABEL_OFF;
}

function usageCost(settings: ModelLaneSettings, promptTokens: number | null, completionTokens: number | null): { costUsd: number | null; costLabel: string } {
  if (promptTokens === null || completionTokens === null || settings.inputUsdPer1k === undefined || settings.outputUsdPer1k === undefined) {
    return { costUsd: null, costLabel: promptTokens === null ? 'token usage not reported by endpoint; cost unavailable' : 'token usage reported, price not configured; cost unavailable' };
  }
  const cost = Math.round(((promptTokens / 1000) * settings.inputUsdPer1k + (completionTokens / 1000) * settings.outputUsdPer1k) * 1e6) / 1e6;
  return { costUsd: cost, costLabel: `$${cost.toFixed(4)} from configured per-1k prices` };
}

async function callPass(
  provider: ModelProvider,
  system: string,
  user: string,
): Promise<{ calls: number; parsed: Record<string, unknown> | null; errors: string[]; promptTokens: number | null; completionTokens: number | null }> {
  let calls = 0;
  const errors: string[] = [];
  let lastRaw = '';
  let firstReason = '';
  let promptTokens: number | null = 0;
  let completionTokens: number | null = 0;
  for (let attempt = 0; attempt < MAX_CALLS_PER_PASS; attempt += 1) {
    calls += 1;
    try {
      const response = await provider.complete({ system, user: attempt === 0 ? user : `${user}\n\nRepair: your last reply was rejected because ${firstReason}. Return one strict JSON object only, same schema, no prose.` });
      lastRaw = response.text;
      if (typeof response.usage?.promptTokens === 'number') promptTokens = (promptTokens ?? 0) + response.usage.promptTokens;
      else promptTokens = null;
      if (typeof response.usage?.completionTokens === 'number') completionTokens = (completionTokens ?? 0) + response.usage.completionTokens;
      else completionTokens = null;
    } catch (error) {
      const reason = `provider error: ${error instanceof Error ? error.message : 'request failed'}`;
      errors.push(reason);
      return { calls, parsed: null, errors, promptTokens, completionTokens };
    }
    const parsed = parseStrictJson(lastRaw);
    if (parsed.ok) return { calls, parsed: parsed.value, errors, promptTokens, completionTokens };
    firstReason = parsed.reason;
    errors.push(parsed.reason);
  }
  return { calls, parsed: null, errors, promptTokens, completionTokens };
}
function addTokens(current: number | null, add: number | null): number | null {
  if (add === null) return null;
  return (current ?? 0) + add;
}

/**
 * Run the optional model lane. Two passes maximum: expand, then critic. Each pass gets one
 * repair attempt only when the provider reply is not strict JSON. Off or unreachable returns
 * a report with status off/unavailable and the deterministic label. A thrown provider error
 * for one pass is logged and falls back to deterministic fields, never the whole run.
 */
export async function runModelLane(
  graph: VortexGraph,
  settings: ModelLaneSettings = DEFAULT_MODEL_LANE_SETTINGS,
  providerOverride?: ModelProvider,
  deps: ModelLaneDeps = {},
): Promise<ModelLaneReport> {
  const now = deps.now ?? (() => Date.now());
  const started = now();
  const base: ModelLaneReport = {
    status: 'off', label: LANE_LABEL_OFF, passes: [], accepted: [], rejected: [], defects: [],
    latencyMs: 0, usage: { calls: 0, promptTokens: null, completionTokens: null, costUsd: null, costLabel: 'no call made' }, fallback: 'none',
  };
  if (!settings.enabled && !providerOverride) {
    return { ...base, reason: 'lane is off by default' };
  }
  const provider = providerOverride ?? createProvider(settings, deps);
  if (!provider) {
    return { ...base, status: 'unavailable', reason: 'no endpoint configured (set VORTEX_MODEL_LANE=on and VORTEX_MODEL_PROVIDER with a base URL and model)', fallback: 'deterministic' };
  }
  let reachable = false;
  try {
    reachable = await provider.probe();
  } catch {
    reachable = false;
  }
  if (!reachable) {
    return { ...base, status: 'unavailable', provider: provider.name, model: provider.model, reason: `no endpoint reachable at ${provider.baseUrl}`, latencyMs: now() - started, fallback: 'deterministic' };
  }
  const present = providerOverride?.fixture ? 'fixture' : 'ran';
  const rejected: RejectionEntry[] = [];
  const accepted: AcceptedField[] = [];
  const defects: CriticDefect[] = [];
  const passes: ModelLanePassRecord[] = [];
  let promptTokens: number | null = null;
  let completionTokens: number | null = null;
  let totalCalls = 0;
  const acceptedExpand = new Set<string>();

  // Pass 1: expand.
  const expand = await callPass(provider, EXPAND_SYSTEM, expandPrompt(graph));
  totalCalls += expand.calls;
  promptTokens = addTokens(promptTokens ?? 0, expand.promptTokens);
  completionTokens = addTokens(completionTokens ?? 0, expand.completionTokens);
  const expandRejectedStart = rejected.length;
  if (!expand.parsed) {
    rejected.push({ pass: 'expand', field: '*', reason: [...new Set(expand.errors)].join('; ') || 'invalid JSON', valuePreview: '(unparseable reply)' });
    passes.push({ pass: 'expand', calls: expand.calls, validJson: false, accepted: 0, rejected: 1 });
  } else {
    for (const [field, value] of Object.entries(expand.parsed)) {
      if (field === 'defects' && Array.isArray(value) && value.length === 0) continue;
      const checked = validateExpandField(field, value, graph, acceptedExpand);
      if (!checked.ok) {
        rejected.push({ pass: 'expand', field, reason: checked.reason, valuePreview: preview(value) });
        continue;
      }
      accepted.push({ field, value: checked.value, pass: 'expand' });
      acceptedExpand.add(field);
    }
    passes.push({ pass: 'expand', calls: expand.calls, validJson: true, accepted: accepted.length, rejected: rejected.length - expandRejectedStart });
  }

  // Pass 2: critic. It never gets a third pass.
  const critic = await callPass(provider, CRITIC_SYSTEM, criticPrompt(graph, accepted));
  totalCalls += critic.calls;
  promptTokens = addTokens(promptTokens ?? 0, critic.promptTokens);
  completionTokens = addTokens(completionTokens ?? 0, critic.completionTokens);
  const criticRejectedStart = rejected.length;
  if (!critic.parsed) {
    rejected.push({ pass: 'critic', field: '*', reason: [...new Set(critic.errors)].join('; ') || 'invalid JSON', valuePreview: '(unparseable reply)' });
    passes.push({ pass: 'critic', calls: critic.calls, validJson: false, accepted: 0, rejected: 1 });
  } else {
    const checked = validateCritic(critic.parsed, graph, acceptedExpand);
    defects.push(...checked.defects);
    rejected.push(...checked.rejected);
    for (const repair of checked.repairs) {
      const idx = accepted.findIndex((a) => a.field === repair.field);
      if (idx >= 0) accepted[idx] = repair;
      else accepted.push(repair);
    }
    passes.push({ pass: 'critic', calls: critic.calls, validJson: true, accepted: checked.repairs.length, rejected: rejected.length - criticRejectedStart });
  }

  // Usage is recorded when the provider reports it; otherwise it stays null and cost is labelled unavailable.
  const cost = usageCost(settings, promptTokens, completionTokens);
  const latencyMs = now() - started;
  const status: LaneStatus = present;
  return {
    status,
    provider: provider.name,
    model: provider.model,
    label: labelFor(status, provider),
    reason: providerOverride?.fixture ? 'fixture provider output; not a live model run' : undefined,
    passes,
    accepted,
    rejected,
    defects,
    latencyMs,
    usage: {
      calls: totalCalls,
      promptTokens,
      completionTokens,
      costUsd: cost.costUsd,
      costLabel: providerOverride?.fixture ? `${cost.costLabel} (fixture token estimate, not billed)` : cost.costLabel,
    },
    fallback: rejected.length > 0 || accepted.length === 0 ? 'deterministic' : 'none',
  };
}

/** Fill-only merge: accepted model fields go into empty or low-confidence graph fields; rejected fields leave deterministic values untouched. */
export function applyModelLane(graph: VortexGraph, report: ModelLaneReport): VortexGraph {
  if (report.status === 'off' || report.status === 'unavailable') {
    return {
      ...graph,
      fidelity: { deterministic: true, modelLane: report.status, label: LANE_LABEL_OFF },
      modelLaneRun: {
        status: report.status, provider: report.provider, model: report.model, label: LANE_LABEL_OFF,
        acceptedFields: [], rejected: report.rejected, costUsd: report.usage.costUsd, latencyMs: report.latencyMs, calls: report.usage.calls, reason: report.reason,
      },
    };
  }
  const architecture = { ...graph.architecture, systems: [...graph.architecture.systems], edgeCases: [...graph.architecture.edgeCases], stack: { ...graph.architecture.stack, choices: [...graph.architecture.stack.choices] }, content: { ...graph.architecture.content, seed: [...graph.architecture.content.seed] } };
  const design: DesignGraph = { ...graph.design, traits: [...graph.design.traits], references: graph.design.references.map((r) => ({ ...r })) };
  const notes: string[] = [];
  const acceptedFields: string[] = [];
  for (const item of report.accepted) {
    if (item.field === 'themeName' && typeof item.value === 'string' && graph.name.provenance !== 'explicit') {
      notes.push(`themeName: ${item.value}`);
      acceptedFields.push(item.field);
    } else if (item.field === 'domainUnderstanding' && Array.isArray(item.value)) {
      for (const line of item.value) notes.push(`domainUnderstanding: ${line}`);
      acceptedFields.push(item.field);
    } else if (item.field === 'systems' && Array.isArray(item.value)) {
      for (const sys of item.value as Array<{ name: string; responsibility: string }>) {
        if (architecture.systems.some((s) => s.name.toLowerCase() === sys.name.toLowerCase())) continue;
        const spec: SystemSpec = { id: `model-system-${architecture.systems.length + 1}`, name: sys.name, responsibility: sys.responsibility, inputs: ['user action'], outputs: ['stored result'] };
        architecture.systems.push(spec);
      }
      acceptedFields.push(item.field);
    } else if (item.field === 'content' && Array.isArray(item.value)) {
      for (const line of item.value as string[]) if (!architecture.content.seed.includes(line)) architecture.content.seed.push(line);
      acceptedFields.push(item.field);
    } else if (item.field === 'edgeCases' && Array.isArray(item.value)) {
      for (const edge of item.value as Array<{ title: string; detail: string; test: string }>) {
        if (architecture.edgeCases.some((e) => e.title.toLowerCase() === edge.title.toLowerCase())) continue;
        const spec: EdgeCaseSpec = { id: `model-edge-${architecture.edgeCases.length + 1}`, title: edge.title, detail: edge.detail, test: edge.test };
        architecture.edgeCases.push(spec);
      }
      acceptedFields.push(item.field);
    } else if (item.field === 'referenceTraits' && Array.isArray(item.value)) {
      for (const group of item.value as Array<{ name: string; traits: string[] }>) {
        for (const trait of group.traits) if (!design.traits.includes(trait)) design.traits.push(`${group.name}: ${trait}`);
      }
      acceptedFields.push(item.field);
    } else if (item.field === 'stackPackages' && Array.isArray(item.value)) {
      for (const pkg of item.value as Array<{ job: string; name: string; why: string }>) {
        if (architecture.stack.choices.some((c) => c.job.toLowerCase() === pkg.job.toLowerCase())) continue;
        const choice: StackChoice = { job: pkg.job, name: pkg.name, why: pkg.why, licence: 'MIT', rejected: ['unlisted package'], revisit: 'Revisit if the stack recipe changes.' };
        architecture.stack.choices.push(choice);
      }
      acceptedFields.push(item.field);
    }
  }
  const label = report.label;
  return {
    ...graph,
    architecture,
    design,
    modelLaneNotes: notes,
    fidelity: { deterministic: true, modelLane: report.status, label },
    modelLaneRun: {
      status: report.status, provider: report.provider, model: report.model, label,
      acceptedFields, rejected: report.rejected, defects: report.defects, costUsd: report.usage.costUsd, costLabel: report.usage.costLabel,
      latencyMs: report.latencyMs, calls: report.usage.calls, passes: report.passes.length, reason: report.reason,
    },
  };
}

export type { ScalingPlan };
