// V14 local-preview proof for A02 (slash adapters), A09 (export runner) and A10 (live loop).
// These tests prove local adapter, stub-runner and scripted-run behavior only.
// They do not prove a live host slash command, a live OpenCode turn, or a Windows install.
import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  adapterFiles,
  allAdapterFiles,
  logSent,
  markCancelled,
  markDone,
  mechanismFor,
  pushToHost,
  type PushTarget,
} from '../src/v13/adapters.ts';
import {
  buildRun,
  advanceRun,
  doneCount,
  percentDone,
  runAgents,
  type RunEvent,
  type RunState,
} from '../src/v2/run.ts';
import { startRunThroughAdapter } from '../src/v2/runAdapter.ts';
import { compileV2 } from '../src/v2/compileV2.ts';
import { EXAMPLES } from '../src/v3/extract.ts';
import { inferLocal, sessionFromInfer } from '../src/v2/infer.ts';
import {
  LANES,
  LANE_ORDER,
  hashProject,
  readHistory,
  restoreSnapshot,
  runBuild,
  type BuildCtx,
} from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, buildDesignMd, defaultPicks, scoreRubric, TASTE_CARDS } from '../src/v2/designEngine.ts';

const ROOT = process.cwd();
const BARBER = EXAMPLES[0].text;

function tmp(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function project(): string {
  const dir = tmp('vortex-local-preview-');
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'README.md'), '# My project\n', 'utf8');
  writeFileSync(join(dir, 'src', 'keep.txt'), 'keep me\n', 'utf8');
  return dir;
}

function ctx(): BuildCtx {
  const picks = defaultPicks(SAMPLE_ANSWERS.idea);
  const designMd = buildDesignMd(SAMPLE_ANSWERS.idea, picks, SAMPLE_ANSWERS);
  return {
    idea: SAMPLE_ANSWERS.idea,
    answers: { ...SAMPLE_ANSWERS },
    designMd,
    readback: 'You want a private galaxy music library for yourself.',
    clarity: { clear: 'Private music library.', vague: 'Dark galaxy look.', missing: 'Import ten albums and reopen.' },
    selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)),
    rubric: scoreRubric(picks),
    plan: 'Build the first working screen.',
    nextSteps: ['Step one', 'Step two', 'Step three'],
  };
}

function barber(): { session: ReturnType<typeof sessionFromInfer>; compiled: ReturnType<typeof compileV2> } {
  const session = sessionFromInfer(BARBER, inferLocal(BARBER));
  return { session, compiled: compileV2(session, 4) };
}

function step(run: RunState, event: RunEvent, session: ReturnType<typeof sessionFromInfer>, compiled: ReturnType<typeof compileV2>, second = 0): RunState {
  return advanceRun(run, event, session, compiled, new Date(2026, 11, 25, 10, 0, second));
}

describe('V14 local-preview proof: A02 slash adapters and DONE/CANCELLED semantics', () => {
  it('writes launcher shims for OpenCode, Claude, Codex and Freebuff with honest fallback labels', () => {
    const home = tmp('vortex-home-');
    const dir = project();
    for (const tool of ['opencode', 'claude', 'codex', 'freebuff'] as const) {
      const files = adapterFiles(tool, dir, true, home);
      expect(files.length, tool).toBeGreaterThanOrEqual(2);
      const content = files[0].content;
      expect(content).toContain(`vortex launch --tool ${tool} --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md`);
      expect(content).toContain('.vortex/DONE');
      expect(content).toContain('.vortex/CANCELLED');
      expect(content).toContain('report cancelled and do nothing');
      expect(content).not.toContain('--stdout');
      const mechanism = mechanismFor(tool);
      expect(mechanism.label.toLowerCase()).toContain('fallback');
      expect(mechanism.note).toMatch(/not verified/i);
    }
    const codex = adapterFiles('codex', dir, true, home)[0].content;
    expect(codex).toContain('Codex has no custom /vortex slash command');
    const freebuff = adapterFiles('freebuff', dir, true, home)[0].content;
    expect(freebuff).toContain('/skills');
    const shared = allAdapterFiles(dir, true, home);
    expect(shared.some((file) => file.path.endsWith(join('.agents', 'skills', 'vortex', 'SKILL.md')))).toBe(true);
  });

  it('DONE and CANCELLED are separate markers; cancel records no prompt or SENT.md', () => {
    const out = tmp('vortex-markers-');
    const done = markDone(out, 'opencode', '.vortex/VORTEX-PROMPT.md', { pass: true, passed: 28, total: 28 });
    expect(existsSync(done)).toBe(true);
    expect(JSON.parse(readFileSync(done, 'utf8'))).toMatchObject({ tool: 'opencode', promptPath: '.vortex/VORTEX-PROMPT.md', linter: { pass: true, passed: 28, total: 28 } });
    const cancelOut = tmp('vortex-cancel-');
    const cancelled = markCancelled(cancelOut, 'opencode');
    expect(existsSync(cancelled)).toBe(true);
    expect(existsSync(join(cancelOut, 'DONE'))).toBe(false);
    expect(existsSync(join(cancelOut, 'SENT.md'))).toBe(false);
    expect(existsSync(join(cancelOut, 'VORTEX-PROMPT.md'))).toBe(false);
  });

  it('sent false is never called sent and never writes SENT.md; only a real recorded push logs it', () => {
    const out = tmp('vortex-push-');
    const fallback: PushTarget = { tool: 'opencode', cwd: out, outDir: out, mechanism: 'clipboard' };
    const skipped = pushToHost(fallback, 'build');
    expect(skipped).toMatchObject({ mechanism: 'fallback', sent: false, logPath: '' });
    expect(existsSync(join(out, 'SENT.md'))).toBe(false);

    const noSession: PushTarget = { tool: 'opencode', cwd: out, outDir: out, mechanism: 'auto' };
    const manual = pushToHost(noSession, 'build');
    expect(manual.sent).toBe(false);
    expect(manual.mechanism).toBe('fallback');
    expect(manual.note).toContain('No session ID');
    expect(existsSync(join(out, 'SENT.md'))).toBe(false);

    const sameTurn: PushTarget = { tool: 'opencode', cwd: out, outDir: out, mechanism: 'same-turn', waitSameTurn: true };
    const sent = pushToHost(sameTurn, 'build from the prompt');
    expect(sent).toMatchObject({ mechanism: 'same-turn', sent: true });
    expect(existsSync(join(out, 'SENT.md'))).toBe(true);
    const log = readFileSync(join(out, 'SENT.md'), 'utf8');
    expect(log).toContain('- tool: opencode');
    expect(log).toContain(`- folder: ${out}`);
    expect(log).toContain('- mechanism: same-turn');
    expect(log).toContain('- text: build from the prompt');

    const other = tmp('vortex-log-');
    const logged = logSent(other, { tool: 'claude', cwd: other, mechanism: 'session-push', sessionId: 's-1', text: 'session text' });
    expect(readFileSync(logged, 'utf8')).toContain('session: s-1');
    expect(logged).toBe(join(other, 'SENT.md'));
  });
});

describe('V14 local-preview proof: A09 export runner and SENT/edit-turn behavior', () => {
  it('labeled stub lane writes only inside the project folder and streams plain log lines', async () => {
    const dir = project();
    const outside = join(dir, '..', `vortex-local-preview-outside-${Date.now()}.txt`);
    const events: Array<{ line: string }> = [];
    const result = await runBuild({
      projectDir: dir,
      lane: 'stub',
      ctx: ctx(),
      delayMs: 0,
      onEvent: (event) => { if (event.line) events.push({ line: event.line }); },
    });
    expect(result.ok).toBe(true);
    expect(result.labeled).toBe(true);
    expect(existsSync(outside)).toBe(false);
    expect(existsSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'))).toBe(true);
    expect(existsSync(join(dir, 'index.html'))).toBe(true);
    expect(existsSync(join(dir, 'styles.css'))).toBe(true);
    expect(events.map((event) => event.line)).toContain('reading the folder');
    expect(events.map((event) => event.line)).toContain('building the first screen');
    expect(events.map((event) => event.line).join('\n')).not.toContain('{');
    const history = readHistory(dir);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ turn: 'turn-001', lane: 'stub', labeled: true, status: 'done' });
    expect(Object.keys(hashProject(dir)).every((rel) => !rel.startsWith('..'))).toBe(true);
  });

  it('edit turn reads .vortex/SENT.md and records sentPath; snapshot restore is verified', async () => {
    const dir = project();
    const beforeBuild = hashProject(dir);
    const first = await runBuild({ projectDir: dir, lane: 'stub', ctx: ctx(), delayMs: 0 });
    expect(first.ok).toBe(true);
    mkdirSync(join(dir, '.vortex'), { recursive: true });
    writeFileSync(join(dir, '.vortex', 'SENT.md'), '# Edit turn\n\nMake the heading shorter and keep the purple accent.\n', 'utf8');
    const edit = await runBuild({ projectDir: dir, lane: 'stub', ctx: { ...ctx(), editTurn: true }, delayMs: 0, edit: { dump: 'make the heading shorter', delta: ['Shorten the heading'] } });
    expect(edit.ok).toBe(true);
    expect(edit.labeled).toBe(true);
    const history = readHistory(dir);
    expect(history).toHaveLength(2);
    expect(history[1]).toMatchObject({ turn: 'turn-002', editTurn: true, sentPath: '.vortex/SENT.md', status: 'done' });
    expect(readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8')).toContain('## Edit turn from .vortex/SENT.md');
    expect(readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8')).toContain('Make the heading shorter and keep the purple accent.');
    const restore = restoreSnapshot(dir, 'turn-001');
    expect(restore.ok).toBe(true);
    expect(hashProject(dir)).toEqual(beforeBuild);
  });

  it('Stop aborts a running process and leaves the snapshot for Undo', async () => {
    const dir = project();
    const controller = new AbortController();
    const pending = runBuild({
      projectDir: dir,
      lane: 'custom',
      customCommand: `${process.execPath} -e "setInterval(() => {}, 200)"`,
      ctx: ctx(),
      signal: controller.signal,
      delayMs: 0,
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    controller.abort();
    const result = await pending;
    expect(result.stopped).toBe(true);
    expect(result.ok).toBe(false);
    expect(readHistory(dir)[0].status).toBe('stopped');
    const restore = restoreSnapshot(dir, 'turn-001');
    expect(restore.ok).toBe(true);
    expect(Object.keys(hashProject(dir)).sort()).toEqual(['README.md', 'src/keep.txt']);
  });

  it('missing live CLIs are refused cleanly while the labeled stub remains available', () => {
    expect(LANE_ORDER).toEqual(['opencode', 'claude', 'codex', 'freebuff', 'custom', 'stub']);
    expect(LANES.stub.install).toContain('Proof only');
    const lanes = readFileSync(join(ROOT, 'src', 'v2', 'BuildFlow.tsx'), 'utf8');
    expect(lanes).toContain('The real build runs in the desktop window. This browser preview cannot write files.');
    expect(lanes).toContain('No live agent is used.');
    expect(lanes).toContain('It is labeled, not live.');
  });
});

describe('V14 local-preview proof: A10 scripted live-loop labels and verified percentages', () => {
  it('local scripted run is labelled local and stays the floor when the model path is absent or fails', async () => {
    const { session, compiled } = barber();
    const local = buildRun(session, compiled);
    expect(local.source).toBe('local');
    expect(local.done).toHaveLength(10);
    expect(doneCount(local)).toBe(0);
    expect(percentDone(local.done)).toBe(0);
    expect(runAgents(local).map((agent) => agent.name)).toEqual(['Lead', 'Plan', 'Design', 'Build', 'QA']);

    const failedFetch = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    const fallback = await startRunThroughAdapter(session, compiled, failedFetch);
    expect(fallback.source).toBe('local');
    expect(fallback.status).toBe('running');

    const noModel = (async () => new Response(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as unknown as typeof fetch;
    const noModelRun = await startRunThroughAdapter(session, compiled, noModel);
    expect(noModelRun.source).toBe('local');

    const modelRun = buildRun(session, compiled, 'model', ['Model narration line one.', 'Model narration line two.'], 'free-test');
    expect(modelRun.source).toBe('model');
    expect(modelRun.model).toBe('free-test');
    expect(modelRun.modelLines).toEqual(['Model narration line one.', 'Model narration line two.']);
  });

  it('percentage and fraction come only from done items and states wait at checkpoints', () => {
    const { session, compiled } = barber();
    let run = buildRun(session, compiled);
    const seen = [percentDone(run.done)];
    for (let i = 0; i < 20 && run.status === 'running'; i += 1) {
      run = step(run, { type: 'tick' }, session, compiled, i);
      const done = doneCount(run);
      expect(percentDone(run.done)).toBe(Math.round((done / run.done.length) * 100));
      seen.push(percentDone(run.done));
    }
    expect(run.status).toBe('waiting');
    expect(run.checkpoint).toMatchObject({ kind: 'desktop', round: 1 });
    expect(percentDone(run.done)).toBe(70);
    expect(doneCount(run)).toBe(7);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(run.current.ask).toContain('Accept the 1440 still');
    expect(run.changes.some((change) => change.kind === 'checkpoint' && change.status === 'waiting')).toBe(true);

    const sentBack = step(run, { type: 'send-back', note: 'make the heading shorter' }, session, compiled, 30);
    expect(sentBack.status).toBe('running');
    expect(sentBack.narration.some((item) => item.happened.includes('sent the 1440 still back'))).toBe(true);

    let accepted = step(run, { type: 'accept' }, session, compiled, 31);
    expect(accepted.status).toBe('running');
    accepted = step(accepted, { type: 'tick' }, session, compiled, 32);
    expect(accepted.status).toBe('waiting');
    expect(accepted.checkpoint).toMatchObject({ kind: 'mobile', round: 1 });
    expect(percentDone(accepted.done)).toBe(80);
  });

  it('UI source states honest local/demo labels and does not claim a live run by default', () => {
    const app = readFileSync(join(ROOT, 'src', 'v2', 'App.tsx'), 'utf8');
    expect(app).toContain('Local demo run, scripted from your prompt, no model configured');
    expect(app).toContain('Free lane narration by');
    expect(app).toContain('data-testid="run-source"');
    expect(app).toContain('data-testid="run-percent"');
    expect(app).toContain('data-testid="run-fraction"');
    expect(app).toContain('data-testid="run-narration"');
    const build = readFileSync(join(ROOT, 'src', 'v2', 'BuildFlow.tsx'), 'utf8');
    expect(build).toContain('Labeled stub lane (proof only)');
    expect(build).toContain('No live agent is used.');
    const slice4 = readFileSync(join(ROOT, 'src', 'v2', 'Slice4Flow.tsx'), 'utf8');
    expect(slice4).toContain('Demo fixtures for the screenshot path only.');
    expect(slice4).toContain('Labeled, not live.');
  });
});
