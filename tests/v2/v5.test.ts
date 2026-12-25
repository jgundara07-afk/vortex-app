import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import type { Session } from '../../src/v3/schema.ts';
import { compileV2 } from '../../src/v2/compileV2.ts';
import { inferLocal, sessionFromInfer } from '../../src/v2/infer.ts';
import { advanceRun, buildRun, doneCount, percentDone, runAgents, runStill, timeLabel, type RunEvent, type RunState } from '../../src/v2/run.ts';
import { callRunModel, parseRunNarration, startRunThroughAdapter } from '../../src/v2/runAdapter.ts';
import type { FreeLaneConfig } from '../../src/v2/freeLane.ts';

const BARBER = EXAMPLES[0].text;

function barber(): { session: Session; compiled: ReturnType<typeof compileV2> } {
  const session = sessionFromInfer(BARBER, inferLocal(BARBER));
  return { session, compiled: compileV2(session, 4) };
}

function step(run: RunState, event: RunEvent, session: Session, compiled: ReturnType<typeof compileV2>, second = 0): RunState {
  return advanceRun(run, event, session, compiled, new Date(2026, 11, 25, 10, 0, second));
}

function tickUntil(run: RunState, stop: (state: RunState) => boolean, session: Session, compiled: ReturnType<typeof compileV2>): RunState {
  let state = run;
  for (let i = 0; i < 40 && !stop(state); i += 1) {
    state = step(state, { type: 'tick' }, session, compiled, i);
  }
  return state;
}

describe('v5 run engine: definition of done and percent', () => {
  it('starts with 10 open done items, 0 percent, no changes and idle agents', () => {
    const { session, compiled } = barber();
    const run = buildRun(session, compiled);
    expect(run.source).toBe('local');
    expect(run.status).toBe('running');
    expect(run.done).toHaveLength(10);
    expect(run.done.every((item) => !item.done)).toBe(true);
    expect(percentDone(run.done)).toBe(0);
    expect(doneCount(run)).toBe(0);
    expect(run.changes).toHaveLength(0);
    expect(runAgents(run).every((agent) => agent.state === 'idle')).toBe(true);
    expect(run.done.map((item) => item.id)).toContain('shot1440');
    expect(run.done.map((item) => item.id)).toContain('shot375');
  });

  it('percent is done items over the full list and only moves when an item flips done', () => {
    const { session, compiled } = barber();
    let run = buildRun(session, compiled);
    const seen = [percentDone(run.done)];
    run = step(run, { type: 'tick' }, session, compiled, 1); // stage 0 -> 1: agents start, no done item
    expect(doneCount(run)).toBe(0);
    expect(percentDone(run.done)).toBe(0);
    expect(run.agents.lead).toBe('working');
    expect(run.agents.plan).toBe('working');
    for (let i = 0; i < 12 && run.status === 'running'; i += 1) {
      const beforeDone = doneCount(run);
      run = step(run, { type: 'tick' }, session, compiled, i + 2);
      const pct = percentDone(run.done);
      const done = doneCount(run);
      expect(done).toBeGreaterThanOrEqual(beforeDone);
      if (done === beforeDone) expect(pct).toBe(seen[seen.length - 1]);
      else expect(pct).toBe(Math.round((done / run.done.length) * 100));
      seen.push(pct);
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen).toContain(20);
    expect(seen).toContain(70);
  });

  it('tick path: plan, tokens, build, states, then pauses at the 1440 checkpoint at 70 percent', () => {
    const { session, compiled } = barber();
    let run = buildRun(session, compiled);
    run = tickUntil(run, (state) => state.status === 'waiting', session, compiled);
    expect(run.status).toBe('waiting');
    expect(run.stage).toBe(7);
    expect(percentDone(run.done)).toBe(70);
    expect(doneCount(run)).toBe(7);
    expect(run.checkpoint).toMatchObject({ kind: 'desktop', round: 1 });
    expect(run.agents.qa).toBe('waiting');
    expect(run.agents.lead).toBe('waiting');
    expect(run.agents.plan).toBe('done');
    expect(run.agents.design).toBe('done');
    expect(run.agents.build).toBe('done');
    expect(run.current.ask).toMatch(/Accept the 1440 still/);
    expect(run.changes.map((change) => change.file)).toEqual([
      'docs/done-list.md',
      'styles/tokens.css',
      'app/page.tsx',
      'app/components/PaymentsForm.tsx',
      'lib/store.ts',
      'styles/responsive.css',
      expect.stringMatching(/^screenshots\/1440-[a-z-]+\.png$/),
    ]);
    for (const change of run.changes) {
      expect(['accepted', 'waiting']).toContain(change.status);
      expect(change.time).toMatch(/^\d\d:\d\d:\d\d$/);
      expect(change.file.length).toBeGreaterThan(2);
      expect(change.detail.length).toBeGreaterThan(4);
      if (change.kind === 'file') expect(change.summary).toMatch(/^\+\d+ -\d+$/);
    }
    const waiting = run.changes.filter((change) => change.status === 'waiting');
    expect(waiting).toHaveLength(1);
    expect(waiting[0].kind).toBe('checkpoint');
    expect(waiting[0].still?.kind).toBe('desktop');
    expect(waiting[0].still?.title).toBe(session.brief.name);
    expect(runStill(run, session)?.kind).toBe('desktop');
    const acceptedStill = step(run, { type: 'tick' }, session, compiled);
    expect(acceptedStill).toEqual(run); // no tick moves the run while it waits for the person
  });

  it('accepts both checkpoints and finishes at 100 percent with every agent done', () => {
    const { session, compiled } = barber();
    let run = buildRun(session, compiled);
    run = tickUntil(run, (state) => state.status === 'waiting', session, compiled);
    const desktopFile = run.checkpoint?.fileId;
    run = step(run, { type: 'accept' }, session, compiled, 20);
    expect(run.status).toBe('running');
    expect(run.checkpoint).toBeNull();
    expect(run.changes.find((change) => change.id === desktopFile)?.status).toBe('accepted');
    expect(doneCount(run)).toBe(8);
    expect(percentDone(run.done)).toBe(80);

    run = tickUntil(run, (state) => state.status === 'waiting', session, compiled);
    expect(run.checkpoint).toMatchObject({ kind: 'mobile', round: 1 });
    expect(run.status).toBe('waiting');
    expect(doneCount(run)).toBe(8);
    expect(run.current.ask).toMatch(/Accept the 375 still/);
    const mobileFile = run.checkpoint?.fileId;

    run = step(run, { type: 'accept' }, session, compiled, 30);
    expect(doneCount(run)).toBe(9);
    expect(percentDone(run.done)).toBe(90);
    run = tickUntil(run, (state) => state.status === 'done', session, compiled);
    expect(run.status).toBe('done');
    expect(doneCount(run)).toBe(10);
    expect(percentDone(run.done)).toBe(100);
    expect(run.checkpoint).toBeNull();
    expect(runAgents(run).every((agent) => agent.state === 'done')).toBe(true);
    expect(run.changes.find((change) => change.id === mobileFile)?.status).toBe('accepted');
    expect(run.changes[run.changes.length - 1]).toMatchObject({ file: 'reports/acceptance-run.md', status: 'accepted' });
    expect(run.current.ask).toBe('Nothing. The run is finished.');
    expect(step(run, { type: 'tick' }, session, compiled)).toEqual(run);
    expect(step(run, { type: 'send-back', note: 'nope' }, session, compiled)).toEqual(run);
  });

  it('ignores accept and send-back when the run is not waiting on a checkpoint', () => {
    const { session, compiled } = barber();
    const run = buildRun(session, compiled);
    expect(step(run, { type: 'accept' }, session, compiled)).toEqual(run);
    expect(step(run, { type: 'send-back', note: 'change it' }, session, compiled)).toEqual(run);
  });
});

describe('v5 checkpoints: send back with one note and continue', () => {
  it('send-back adds a rework change, marks QA failed, then returns a round 2 still with the note', () => {
    const { session, compiled } = barber();
    let run = tickUntil(buildRun(session, compiled), (state) => state.status === 'waiting', session, compiled);
    const countBefore = run.changes.length;
    const note = 'make the booking button larger';
    run = step(run, { type: 'send-back', note }, session, compiled, 40);
    expect(run.status).toBe('running');
    expect(run.agents.qa).toBe('failed');
    expect(run.agents.lead).toBe('working');
    expect(run.changes).toHaveLength(countBefore + 1);
    const rework = run.changes[run.changes.length - 1];
    expect(rework).toMatchObject({
      file: 'notes/checkpoint-desktop-rework-1.md',
      status: 'accepted',
      kind: 'rework',
      agent: 'lead',
    });
    expect(rework.detail).toContain(note);
    expect(rework.summary).toBe('+1 -0');
    expect(run.current.ask).toBe('Nothing until the new still is ready.');

    run = step(run, { type: 'tick' }, session, compiled, 41);
    expect(run.agents.qa).toBe('working');
    expect(run.agents.lead).toBe('working');
    run = step(run, { type: 'tick' }, session, compiled, 42);
    expect(run.status).toBe('waiting');
    expect(run.agents.qa).toBe('waiting');
    expect(run.checkpoint).toMatchObject({ kind: 'desktop', round: 2 });
    const stillChange = run.changes.find((change) => change.id === run.checkpoint?.fileId);
    expect(stillChange).toMatchObject({ status: 'waiting', summary: 'still · reworked', round: 2 });
    expect(stillChange?.still?.note).toBe(note);
    expect(stillChange?.still?.round).toBe(2);
    expect(stillChange?.detail).toContain('round 2');
    expect(runStill(run, session)?.note).toBe(note);
    // The done list did not move from the send-back.
    expect(percentDone(run.done)).toBe(70);

    run = step(run, { type: 'accept' }, session, compiled, 43);
    expect(run.status).toBe('running');
    expect(run.checkpoint).toBeNull();
    expect(percentDone(run.done)).toBe(80);
  });

  it('send-back works at the 375 checkpoint too and keeps the one-line note clipped', () => {
    const { session, compiled } = barber();
    let run = tickUntil(buildRun(session, compiled), (state) => state.status === 'waiting', session, compiled);
    run = step(run, { type: 'accept' }, session, compiled, 50);
    run = tickUntil(run, (state) => state.status === 'waiting', session, compiled);
    expect(run.checkpoint?.kind).toBe('mobile');
    const longNote = `${'  bigger tap targets   on the phone screen '.repeat(8)}`;
    run = step(run, { type: 'send-back', note: longNote }, session, compiled, 51);
    expect(run.changes[run.changes.length - 1].file).toBe('notes/checkpoint-mobile-rework-1.md');
    expect(run.changes[run.changes.length - 1].detail.length).toBeLessThanOrEqual(230);
    run = step(run, { type: 'tick' }, session, compiled, 52);
    run = step(run, { type: 'tick' }, session, compiled, 53);
    expect(run.status).toBe('waiting');
    expect(run.checkpoint).toMatchObject({ kind: 'mobile', round: 2 });
    const still = runStill(run, session);
    expect(still?.kind).toBe('mobile');
    expect(still?.note).toBe(longNote.replace(/\s+/g, ' ').trim().slice(0, 180));
  });

  it('still previews come from the real session tokens, product, scope and round', () => {
    const { session } = barber();
    const custom: Session = { ...session, brief: { ...session.brief, name: 'Comb Studio' } };
    const compiled = compileV2(custom, 4);
    const run = tickUntil(buildRun(custom, compiled), (state) => state.status === 'waiting', custom, compiled);
    const still = runStill(run, custom);
    expect(still?.title).toBe('Comb Studio');
    expect(still?.brand).toBe('COMB STUDIO');
    expect(still?.cardName.length).toBeGreaterThan(1);
    expect(still?.ground).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(still?.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(still?.items.length).toBeGreaterThan(0);
    expect(still?.items.length).toBeLessThanOrEqual(4);
    expect(still?.round).toBe(1);
  });

  it('formats real clock time labels', () => {
    expect(timeLabel(new Date(2026, 11, 25, 9, 5, 7))).toBe('09:05:07');
    expect(timeLabel(new Date(2026, 11, 25, 23, 59, 0))).toBe('23:59:00');
  });
});

describe('v5 run adapter: local floor and one optional model leg', () => {
  it('returns the local scripted run when the model endpoint says no model is configured', async () => {
    const { session, compiled } = barber();
    const calls: string[] = [];
    const fakeFetch = (async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;
    const run = await startRunThroughAdapter(session, compiled, fakeFetch);
    expect(calls).toEqual(['/api/run']);
    expect(run.source).toBe('local');
    expect(run.model).toBeUndefined();
    expect(run.done).toHaveLength(10);
    expect(run.status).toBe('running');
  });

  it('falls back to the local run when the endpoint is offline or throws', async () => {
    const { session, compiled } = barber();
    const offline = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    const run = await startRunThroughAdapter(session, compiled, offline);
    expect(run.source).toBe('local');
    expect(run.current.happened).toContain('Run is ready');
    const noContent = (async () => new Response('nope', { status: 503 })) as typeof fetch;
    const run2 = await startRunThroughAdapter(session, compiled, noContent);
    expect(run2.source).toBe('local');
  });

  it('uses model narration lines over the same scripted steps and keeps the source honest', async () => {
    const { session, compiled } = barber();
    const fakeFetch = (async () => new Response(JSON.stringify({
      ok: true,
      source: 'model',
      model: 'free-lane-test',
      narration: ['Plan mapped the scope into done items.', 'Design wrote tokens from the picked card.', 'Bad', 'Build started on the main screen.'],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;
    let run = await startRunThroughAdapter(session, compiled, fakeFetch);
    expect(run.source).toBe('model');
    expect(run.model).toBe('free-lane-test');
    expect(run.done).toHaveLength(10);
    run = step(run, { type: 'tick' }, session, compiled, 1);
    expect(run.current.line).toBe('Plan mapped the scope into done items.');
    expect(run.source).toBe('model');
    expect(run.done.every((item) => !item.done)).toBe(true);
    run = step(run, { type: 'tick' }, session, compiled, 2);
    expect(run.current.line).toBe('Design wrote tokens from the picked card.');
    expect(percentDone(run.done)).toBe(20);
  });

  it('parses model narration JSON and rejects junk', () => {
    expect(parseRunNarration('```json\n{"narration":["First line here.","Second line here."]}\n```')).toEqual(['First line here.', 'Second line here.']);
    expect(parseRunNarration('{"narration":["x","A real sentence here."]}')).toEqual(['A real sentence here.']);
    expect(parseRunNarration('{"narration":[]}')).toBeNull();
    expect(parseRunNarration('not json at all')).toBeNull();
    expect(parseRunNarration('{"other":true}')).toBeNull();
  });

  it('server model leg returns local on bad reply or error and model lines on valid JSON', async () => {
    const config: FreeLaneConfig = { url: 'https://model.test/chat', model: 'free-test', key: 'test-key', label: 'free-test' };
    const good = (async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"narration":["The run mapped scope into ten done items."]}' } }] }), { status: 200 })) as typeof fetch;
    const ok = await callRunModel('barber idea', { name: 'Comb Studio' }, config, good);
    expect(ok).toMatchObject({ ok: true, source: 'model', model: 'free-test', narration: ['The run mapped scope into ten done items.'] });
    const bad = (async () => new Response(JSON.stringify({ choices: [{ message: { content: 'sorry, no json' } }] }), { status: 200 })) as typeof fetch;
    const no = await callRunModel('barber idea', {}, config, bad);
    expect(no).toMatchObject({ ok: false, source: 'local' });
    const down = (async () => new Response('down', { status: 500 })) as typeof fetch;
    const failed = await callRunModel('barber idea', {}, config, down);
    expect(failed).toMatchObject({ ok: false, source: 'local' });
  });
});
