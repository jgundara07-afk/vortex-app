// Gate 3 tests: optional model lane interface, strict JSON validation, per-field rejection and
// fallback, two-pass cap with one repair per pass, labels, cost/latency, blind eval harness.
// All providers here are fixtures or mocked transport, never a live model run.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  compileFlow,
  compileWithLane,
  createProvider,
  keyIsSet,
  scoreOutput,
  stripLabels,
  runBlindEval,
  LANE_LABEL_OFF,
  type CompileInput,
  type ModelProvider,
  type ModelLaneSettings,
} from '../src/compiler/index.ts';
import { HELD_OUT, MUSIC_PICKS } from './compiler-slice2.fixtures.ts';
import { loadModelLaneSettings } from '../src/compiler/modelLaneNode.ts';

const SINGLE: CompileInput = {
  idea: 'a private reading tracker for my own books',
  answers: {
    idea: 'a private reading tracker for my own books',
    who: 'Me, one reader on my own laptop',
    features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.',
    look: 'minimal utility, paper and ink, calm',
    success: 'I log a book and three reading sessions, reload and nothing is lost.',
    antiVision: 'No accounts, no streaming, no purple banners, no ads.',
    skill: 'Beginner',
    time: 'one day',
    anythingElseSpecific: 'Saved on this device only, no login.',
  },
};

const ON: ModelLaneSettings = {
  enabled: true, provider: 'ollama', baseUrl: 'http://127.0.0.1:9', model: 'fixture-local', apiKeyEnv: 'VORTEX_MODEL_API_KEY', timeoutMs: 500, source: 'env',
};
const OFF: ModelLaneSettings = {
  enabled: false, provider: 'off', baseUrl: '', model: '', apiKeyEnv: 'OPENAI_API_KEY', timeoutMs: 500, source: 'default',
};

function fakeProvider(text: string, opts: { fixture?: boolean; calls?: number[] } = {}): ModelProvider {
  let calls = 0;
  return {
    id: 'mock-provider',
    name: 'Mock endpoint',
    kind: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:9/v1',
    model: 'test-model-7b',
    ...(opts.fixture !== false ? { fixture: true } : {}),
    async probe() { return true; },
    async complete() {
      calls += 1;
      opts.calls?.push(calls);
      return { text, usage: { promptTokens: 1000, completionTokens: 500 } };
    },
  };
}

const GOOD_EXPAND = JSON.stringify({
  themeName: 'Shelf Notes',
  domainUnderstanding: ['One reader logs books locally with no account.'],
  edgeCases: [{ title: 'Midnight rollover', detail: 'A session saved at 23:59 stays on that day.', test: 'Session at 23:59 stays on the prior day.', evidenceQuote: 'log pages read each day' }],
  content: ['Starter shelf: one active book and one finished book.'],
  stackPackages: [{ job: 'local database', name: 'SQLite', why: 'One local reader needs a simple file store.' }],
});
const GOOD_CRITIC = JSON.stringify({ defects: [{ kind: 'missing-edge-case', field: 'edgeCases', detail: 'Add an empty shelf test.' }], repairs: [] });

describe('Gate 3: lane interface and settings', () => {
  it('is off by default and reads provider settings from env or a home settings file, never from the repo', () => {
    const home = mkdtempSync(join(tmpdir(), 'vx-home-'));
    try {
      const off = loadModelLaneSettings({}, { homeDir: home, cwd: process.cwd() });
      expect(off.enabled).toBe(false);
      expect(off.provider).toBe('off');
      const env = loadModelLaneSettings({ VORTEX_MODEL_LANE: 'on', VORTEX_MODEL_PROVIDER: 'openai-compatible', VORTEX_MODEL_BASE_URL: 'http://127.0.0.1:8080/v1/', VORTEX_MODEL_NAME: 'local-model', OPENAI_API_KEY: 'sk-planted-secret-value' }, { homeDir: home, cwd: process.cwd() });
      expect(env.enabled).toBe(true);
      expect(env.provider).toBe('openai-compatible');
      expect(env.baseUrl).toBe('http://127.0.0.1:8080/v1');
      expect(env.model).toBe('local-model');
      expect(keyIsSet(env, { OPENAI_API_KEY: 'sk-planted-secret-value' })).toBe(true);
      expect(JSON.stringify(env)).not.toContain('sk-planted-secret-value');
      // Home directory settings file is allowed.
      mkdirSync(join(home, '.vortex'), { recursive: true });
      writeFileSync(join(home, '.vortex', 'model-lane.json'), JSON.stringify({ enabled: true, provider: 'ollama', baseUrl: 'http://127.0.0.1:11434', model: 'llama3.2', inputUsdPer1k: 0.01, outputUsdPer1k: 0.02 }));
      const fileSet = loadModelLaneSettings({}, { homeDir: home, cwd: process.cwd() });
      expect(fileSet.enabled).toBe(true);
      expect(fileSet.provider).toBe('ollama');
      expect(fileSet.source).toBe('settings-file');
      // A settings file inside the repo is ignored, so no key or config comes from the repo.
      const repoDir = mkdtempSync(join(process.cwd(), '.tmp-lane-'));
      try {
        writeFileSync(join(repoDir, 'model-lane.json'), JSON.stringify({ enabled: true, provider: 'openai-compatible', baseUrl: 'http://127.0.0.1:1/v1', model: 'repo-model', apiKeyEnv: 'X' }));
        const ignored = loadModelLaneSettings({}, { homeDir: home, cwd: process.cwd(), settingsPath: join(repoDir, 'model-lane.json') });
        expect(ignored.model).not.toBe('repo-model');
        expect(ignored.enabled).not.toBe(true);
      } finally {
        rmSync(repoDir, { recursive: true, force: true });
      }
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it('builds an OpenAI-compatible provider and an Ollama provider from config', async () => {
    const seen: string[] = [];
    const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      seen.push(`${String(init?.method ?? 'GET')} ${String(url)}`);
      const body = String(url).endsWith('/models') || String(url).endsWith('/api/tags') ? {} : String(url).endsWith('/api/chat')
        ? { message: { content: '{"defects":[]}' }, prompt_eval_count: 5, eval_count: 2 }
        : { choices: [{ message: { content: '{"defects":[]}' } }], usage: { prompt_tokens: 7, completion_tokens: 3 } };
      return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as unknown as typeof fetch;
    const openai = createProvider({ ...ON, provider: 'openai-compatible', baseUrl: 'http://127.0.0.1:9/v1', apiKeyEnv: 'OPENAI_API_KEY' }, { fetchImpl: fakeFetch, env: { OPENAI_API_KEY: 'sk-planted-secret-value' } })!;
    expect(openai.kind).toBe('openai-compatible');
    expect(await openai.probe()).toBe(true);
    const r1 = await openai.complete({ system: 's', user: 'u' });
    expect(r1.usage?.promptTokens).toBe(7);
    const ollama = createProvider({ ...ON, provider: 'ollama', baseUrl: 'http://127.0.0.1:11434', apiKeyEnv: 'VORTEX_MODEL_API_KEY' }, { fetchImpl: fakeFetch, env: {} })!;
    expect(ollama.kind).toBe('ollama');
    expect(await ollama.probe()).toBe(true);
    const r2 = await ollama.complete({ system: 's', user: 'u' });
    expect(r2.usage?.completionTokens).toBe(2);
    expect(seen).toEqual(expect.arrayContaining(['GET http://127.0.0.1:9/v1/models', 'POST http://127.0.0.1:9/v1/chat/completions', 'GET http://127.0.0.1:11434/api/tags', 'POST http://127.0.0.1:11434/api/chat']));
  });

  it('reports unavailable when no endpoint answers and leaves the deterministic label unchanged', async () => {
    let called = 0;
    const deadFetch = (async () => { called += 1; throw new Error('connect ECONNREFUSED'); }) as unknown as typeof fetch;
    const res = await compileWithLane(SINGLE, { settings: ON, deps: { fetchImpl: deadFetch } });
    expect(res.lane.status).toBe('unavailable');
    expect(res.lane.reason).toMatch(/no endpoint reachable/);
    expect(res.graph.fidelity.label).toBe(LANE_LABEL_OFF);
    expect(res.graph.fidelity.label).toMatch(/^Built from Vortex rules/);
    expect(res.graph.fidelity.modelLane).toBe('unavailable');
    expect(res.lane.usage.calls).toBe(0);
    expect(called).toBe(1);
    expect(res.lint.pass).toBe(true);
    const off = await compileWithLane(SINGLE, { settings: OFF, deps: { fetchImpl: deadFetch } });
    expect(off.lane.status).toBe('off');
    expect(off.graph.fidelity.label).toBe(LANE_LABEL_OFF);
    expect(off.lint.pass).toBe(true);
  });
});

describe('Gate 3: strict JSON and per-field rejection log (fixtures)', () => {
  it('rejects invalid JSON with one repair per pass and never exceeds two passes or four calls', async () => {
    const calls: number[] = [];
    const bad = fakeProvider('Sure! Here is the JSON you asked for: {oops', { calls });
    const res = await compileWithLane(SINGLE, { settings: ON, provider: bad });
    expect(res.lane.rejected.some((r) => r.pass === 'expand' && /strict JSON only|invalid JSON/.test(r.reason))).toBe(true);
    expect(res.lane.rejected.some((r) => r.pass === 'critic' && /strict JSON only|invalid JSON/.test(r.reason))).toBe(true);
    expect(res.lane.passes).toHaveLength(2);
    expect(res.lane.passes.every((p) => p.calls <= 2 && p.validJson === false)).toBe(true);
    expect(calls.length).toBeLessThanOrEqual(4);
    expect(calls.length).toBe(4);
    expect(res.lint.pass).toBe(true);
    expect(res.graph.fidelity.label).toMatch(/fixture provider/);
    expect(res.graph.fidelity.label).not.toMatch(/No model lane ran/);
  });

  it('repairs once when the first expand reply is invalid and the second is strict JSON', async () => {
    const calls: number[] = [];
    let n = 0;
    const provider: ModelProvider = {
      id: 'repair-mock', name: 'Repair mock', kind: 'openai-compatible', baseUrl: 'mock', model: 'repair-model-1', fixture: true,
      async probe() { return true; },
      async complete() {
        n += 1; calls.push(n);
        if (n === 1) return { text: 'not json at all' };
        if (n === 2) return { text: JSON.stringify({ themeName: 'Shelf Notes' }) };
        return { text: GOOD_CRITIC };
      },
    };
    const res = await compileWithLane(SINGLE, { settings: ON, provider });
    expect(calls.length).toBe(3);
    expect(res.lane.passes[0]).toMatchObject({ pass: 'expand', calls: 2, validJson: true });
    expect(res.lane.passes[1]).toMatchObject({ pass: 'critic', calls: 1 });
    expect(res.lane.accepted.some((a) => a.field === 'themeName')).toBe(true);
  });

  it('logs four bad model outputs field by field: invalid JSON, invented quote, ban override, invented package, with deterministic fallback', async () => {
    const log: Array<{ label: string; reason: string; field: string }> = [];
    const expand = JSON.stringify({
      systems: [{ name: 'Borrowed insights', responsibility: 'Suggest books based on reading history.', evidenceQuote: 'a quote that never appeared in any answer' }],
      themeName: 'Purple Banner Edition',
      stackPackages: [{ job: 'vector memory', name: 'QuantumDB 9000', why: 'Magic semantic recall.' }],
      edgeCases: [{ title: 'Empty shelf', detail: 'The first open shows one clear add-book action with no fake rows.', test: 'Fresh save shows empty state and Add book only.' }],
    });
    const provider: ModelProvider = {
      id: 'mock-bad-fields', name: 'Mock endpoint', kind: 'openai-compatible', baseUrl: 'mock', model: 'bad-fields-model', fixture: true,
      async probe() { return true; },
      async complete(req) {
        if (/critic pass/i.test(req.system)) return { text: JSON.stringify({ defects: [{ kind: 'ban-violation', field: 'themeName', detail: 'Purple was banned explicitly.' }], repairs: [] }), usage: { promptTokens: 50, completionTokens: 20 } };
        return { text: expand, usage: { promptTokens: 100, completionTokens: 100 } };
      },
    };
    const res = await compileWithLane(SINGLE, { settings: ON, provider });
    for (const r of res.lane.rejected) log.push({ label: r.field, reason: r.reason, field: r.field });
    // 1. invented quote
    expect(res.lane.rejected.some((r) => r.field === 'systems' && /invented quote:/.test(r.reason))).toBe(true);
    // 2. ban override
    expect(res.lane.rejected.some((r) => r.field === 'themeName' && /ban override: contains explicitly banned term "purple"/.test(r.reason))).toBe(true);
    // 3. invented package
    expect(res.lane.rejected.some((r) => r.field === 'stackPackages' && /invented package: "QuantumDB 9000" is not in the stack allowlist/.test(r.reason))).toBe(true);
    // Invalid JSON is covered in the test above; assert its rejection shape is in the same log schema here too.
    const badJson = await compileWithLane(SINGLE, { settings: ON, provider: fakeProvider('<html>502 Bad Gateway</html>') });
    for (const r of badJson.lane.rejected) log.push({ label: r.field, reason: r.reason, field: r.field });
    expect(badJson.lane.rejected.some((r) => /strict JSON only/.test(r.reason))).toBe(true);
    // The valid edge case is accepted and fills only its own field; deterministic fields stay.
    expect(res.lane.accepted.map((a) => a.field)).toEqual(['edgeCases']);
    expect(res.graph.architecture.edgeCases.some((e) => e.title === 'Empty shelf')).toBe(true);
    expect(res.graph.architecture.systems.some((s) => s.name === 'Borrowed insights')).toBe(false);
    expect(res.graph.architecture.stack.choices.some((c) => c.name === 'QuantumDB 9000')).toBe(false);
    expect(res.graph.modelLaneNotes?.some((n) => n.includes('themeName'))).toBe(false);
    // Rejected fields fall back to deterministic output; the run still passes lint.
    expect(res.lint.pass).toBe(true);
    expect(res.lane.defects.some((d) => d.kind === 'ban-violation')).toBe(true);
    expect(log.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects placeholders, malformed hex and free prose; invented references and ungrounded traits are rejected item by item', async () => {
    const expand = JSON.stringify({
      systems: [{ name: 'Placeholder engine', responsibility: 'TODO: add sample text later' }],
      edgeCases: [{ title: 'Bad hex panel', detail: 'Uses colour #12345 on the panel header.', test: 'Header shows a colour.' }],
      referenceTraits: [
        { name: 'Made Up Studio', traits: ['neon'], evidenceQuote: 'log pages read each day' },
        { name: 'planner layouts', traits: ['airy rows'], evidenceQuote: 'log pages read each day' },
      ],
      freeProse: 'The app is a wonderful reading companion that will delight users.',
    });
    const res = await compileWithLane(SINGLE, { settings: ON, provider: fakeProvider(expand) });
    expect(res.lane.rejected.find((r) => r.field === 'systems')?.reason).toMatch(/placeholder text rejected/);
    expect(res.lane.rejected.find((r) => r.field === 'edgeCases')?.reason).toMatch(/hex format error/);
    expect(res.lane.rejected.find((r) => r.field === 'referenceTraits')?.reason).toMatch(/invented reference|no exact user quote/);
    expect(res.lane.rejected.find((r) => r.field === 'freeProse')?.reason).toMatch(/unknown field rejected/);
    expect(res.lint.pass).toBe(true);
  });

  it('is fill-only: explicit name is never overwritten, and critic cannot override deterministic fields', async () => {
    const explicitName = compileFlow({ ...SINGLE, answers: { ...SINGLE.answers, name: 'My Reading Log' } });
    const expand = JSON.stringify({ themeName: 'Model Title' });
    const critic = JSON.stringify({
      defects: [{ kind: 'vague-stack', field: 'stack', detail: 'Stack looks vague in one line.' }],
      repairs: [
        { field: 'bans', value: ['no bans at all'] },
        { field: 'stack', value: 'whatever' },
        { field: 'name', value: 'Injected Name' },
      ],
    });
    const provider: ModelProvider = {
      id: 'mock-fill', name: 'Mock endpoint', kind: 'openai-compatible', baseUrl: 'mock', model: 'fill-model', fixture: true,
      async probe() { return true; },
      async complete(req) { return { text: /critic pass/i.test(req.system) ? critic : expand, usage: { promptTokens: 40, completionTokens: 20 } }; },
    };
    const res = await compileWithLane({ ...SINGLE, answers: { ...SINGLE.answers, name: 'My Reading Log' } }, { settings: ON, provider });
    expect(explicitName.graph.name.value).toBe('My Reading Log');
    expect(explicitName.graph.fidelity.modelLane).toBe('off');
    expect(res.graph.name.value).toBe('My Reading Log');
    expect(res.lane.rejected.some((r) => r.field === 'themeName' && /fill-only: explicit name is occupied/.test(r.reason))).toBe(true);
    expect(res.lane.rejected.some((r) => r.field === 'bans' && /explicit-signal override/.test(r.reason))).toBe(true);
    expect(res.lane.rejected.some((r) => r.field === 'name' && /explicit-signal override/.test(r.reason))).toBe(true);
    expect(res.graph.architecture.stack.choices.map((c) => c.job)).not.toContain('whatever');
    expect(res.graph.design.bans.length).toBeGreaterThan(2);
  });
});

describe('Gate 3: labels, cost, latency and manifest', () => {
  it('names the model in the fidelity label when a real-shaped provider runs, and records cost and latency', async () => {
    const provider: ModelProvider = {
      id: 'mock-live-shaped', name: 'OpenAI-compatible', kind: 'openai-compatible', baseUrl: 'http://127.0.0.1:9/v1', model: 'real-shaped-model-8b',
      async probe() { return true; },
      async complete(req) { return { text: /expand pass/i.test(req.system) ? GOOD_EXPAND : GOOD_CRITIC, usage: { promptTokens: 1000, completionTokens: 500 } }; },
    };
    const priced: ModelLaneSettings = { ...ON, provider: 'openai-compatible', inputUsdPer1k: 0.01, outputUsdPer1k: 0.02 };
    const res = await compileWithLane(SINGLE, { settings: priced, provider });
    expect(res.lane.status).toBe('ran');
    expect(res.graph.fidelity.modelLane).toBe('ran');
    expect(res.graph.fidelity.label).toContain('model real-shaped-model-8b');
    expect(res.graph.fidelity.label).toMatch(/^Built from Vortex rules with model/);
    expect(res.graph.outputs.promptMd).toContain('Built from Vortex rules with model real-shaped-model-8b');
    expect(res.lane.usage.calls).toBe(2);
    // Two calls (expand + critic), each reporting 1000 prompt and 500 completion tokens.
    expect(res.lane.usage.costUsd).toBeCloseTo(0.04, 6);
    expect(res.lane.usage.promptTokens).toBe(2000);
    expect(res.lane.usage.completionTokens).toBe(1000);
    expect(res.lane.latencyMs).toBeGreaterThanOrEqual(0);
    const inference = JSON.parse(res.graph.outputs.inferenceJson);
    expect(inference.modelLaneRun.status).toBe('ran');
    expect(inference.modelLaneRun.model).toBe('real-shaped-model-8b');
    expect(inference.modelLaneRun.costUsd).toBeCloseTo(0.04, 6);
    expect(inference.modelLaneRun.latencyMs).toBeGreaterThanOrEqual(0);
    expect(inference.modelLaneRun.acceptedFields).toEqual(expect.arrayContaining(['themeName', 'edgeCases']));
    expect(res.lint.pass).toBe(true);
  });

  it('keeps the label as Built from Vortex rules when the lane is off or unavailable, across fixtures', async () => {
    for (const id of ['heldout-music-vinyl', 'heldout-non-software-cinema']) {
      const found = HELD_OUT.find((f) => f.id === id)!;
      const input = id === 'heldout-music-vinyl' ? { ...found.input, picks: MUSIC_PICKS } : found.input;
      const res = await compileWithLane(input, { settings: OFF });
      expect(res.lane.status).toBe('off');
      expect(res.graph.fidelity.label).toBe(LANE_LABEL_OFF);
      expect(res.lint.pass).toBe(true);
    }
  });
});

describe('Gate 3: blind held-out eval harness', () => {
  const base = compileFlow(SINGLE).graph.outputs.promptMd;

  it('strips labels, shuffles by a fixed seed and gives a stable scorecard', () => {
    const stripped = stripLabels('Fidelity: Built from Vortex rules with model x\n# ROLE\nBody');
    expect(stripped).not.toMatch(/Built from Vortex|model x/);
    expect(scoreOutput(base).gatesPassed).toBeGreaterThanOrEqual(5);
    const entries = [
      { id: 'a', deterministic: base, candidate: base },
      { id: 'b', deterministic: base, candidate: base },
      { id: 'c', deterministic: base, candidate: base },
      { id: 'd', deterministic: base, candidate: base },
    ];
    const first = runBlindEval(entries, 20261228);
    const second = runBlindEval(entries, 20261228);
    expect(first).toEqual(second);
    expect(first.labelsStripped).toBe(true);
    expect(first.entries.map((e) => e.shownOrder.join('>'))).toEqual(second.entries.map((e) => e.shownOrder.join('>')));
    expect(new Set(first.entries.map((e) => e.shownOrder[0])).size).toBe(2);
    expect(first.entries.every((e) => e.scores.deterministic.total === e.scores.candidate.total)).toBe(true);
    expect(first.verdict).toBe('tie');
    expect(first.verdictRule).toMatch(/strictly beats deterministic/);
    expect(Object.keys(first.entries[0].scores.deterministic.axes)).toEqual(expect.arrayContaining(['structure', 'domainDepth', 'edgeCases', 'specificity', 'honesty', 'designCoherence', 'actionability']));
  });

  it('a candidate only wins when it strictly improves total without losing a gate', () => {
    const better = runBlindEval([{ id: 'a', deterministic: base, candidate: `${base}\n` }], 7);
    expect(better.verdict).toBe('tie');
    // Removing a canonical heading lowers gates so it cannot win.
    const broken = base.replace('# 8. SCALING AND CONCURRENCY', '# 8. REMOVED');
    const worse = runBlindEval([{ id: 'a', deterministic: base, candidate: broken }], 7);
    expect(worse.verdict).toBe('deterministic');
    // A complete candidate beats a weaker deterministic output that lacks test lines, with no gate regression.
    const weaker = base.replace(/\bTest:/g, 'Check:');
    const win = runBlindEval([{ id: 'a', deterministic: weaker, candidate: base }], 7);
    expect(win.entries[0].scores.candidate.gatesPassed).toBeGreaterThanOrEqual(win.entries[0].scores.deterministic.gatesPassed);
    expect(win.entries[0].scores.candidate.total).toBeGreaterThan(win.entries[0].scores.deterministic.total);
    expect(win.entries[0].winner).toBe('candidate');
  });
});
