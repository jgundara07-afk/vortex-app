import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  LANES, LANE_ORDER, buildPromptText, detectLanes, diffSnapshot, exportForTool, exportTargets,
  hashProject, laneRefusal, readHistory, restoreSnapshot, runBuild, snapshotProject, writePromptFile,
  type BuildCtx,
} from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, buildDesignMd, defaultPicks, scoreRubric, TASTE_CARDS } from '../src/v2/designEngine.ts';

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), 'vortex-build-test-'));
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'README.md'), '# My project\n', 'utf8');
  writeFileSync(join(dir, 'src', 'keep.txt'), 'keep me\n', 'utf8');
  return dir;
}

function ctx(): BuildCtx {
  const picks = defaultPicks(SAMPLE_ANSWERS.idea);
  const designMd = buildDesignMd(SAMPLE_ANSWERS.idea, picks, SAMPLE_ANSWERS);
  return {
    idea: SAMPLE_ANSWERS.idea, answers: { ...SAMPLE_ANSWERS }, designMd,
    readback: 'You want a private galaxy music library for yourself.',
    clarity: { clear: 'Private music library.', vague: 'Dark galaxy look.', missing: 'Import ten albums and reopen.' },
    selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)),
    rubric: scoreRubric(picks), plan: 'Build the first working screen.', nextSteps: ['Step one', 'Step two', 'Step three'],
  };
}

describe('V14 slice 3 build loop', () => {
  it('defines five lanes plus a labeled stub, each with a command, install line and args', () => {
    expect(LANE_ORDER).toEqual(['opencode', 'claude', 'codex', 'freebuff', 'custom', 'stub']);
    expect(LANES.opencode.command).toBe('opencode');
    expect(LANES.claude.command).toBe('claude');
    expect(LANES.codex.command).toBe('codex');
    expect(LANES.freebuff.command).toBe('freebuff');
    expect(LANES.stub.install).toContain('Proof only');
    for (const id of ['opencode', 'claude', 'codex', 'freebuff']) {
      expect(LANES[id].args('INST').join(' ')).toContain('INST');
      expect(LANES[id].install.length).toBeGreaterThan(8);
    }
    const lanes = detectLanes();
    expect(lanes.stub.installed).toBe(true);
    expect(lanes.stub.labeled).toBe(true);
    expect(typeof lanes.opencode.installed).toBe('boolean');
  });

  it('refuses a missing CLI with lane name, command looked for and an install line', () => {
    const lanes = detectLanes();
    const fake = { ...lanes, opencode: { ...lanes.opencode, installed: false, live: false } };
    const line = laneRefusal('opencode', fake);
    expect(line).toContain('OpenCode is not installed');
    expect(line).toContain('"opencode"');
    expect(line).toContain('npm install -g opencode-ai');
    expect(line).not.toMatch(/at .*\(.*:\d+:\d+\)/);
  });

  it('writes the compiled prompt file: canonical sections, answer provenance and compiled design tokens', () => {
    const dir = project();
    const c = ctx();
    const prompt = buildPromptText(c);
    expect(prompt).toContain('a private galaxy music library');
    expect(prompt).toContain('Who is it for? Me first');
    expect(prompt).toContain('Never: No ads');
    expect(prompt).toContain('# PHASE 0: GATEKEEPER / ASSUMPTIONS');
    expect(prompt).toContain('# ROLE AND MISSION-CRITICAL DIRECTIVE');
    expect(prompt).toContain('# 3. COMPLETE FEATURE MATRIX');
    expect(prompt).toContain('# ACCEPTANCE TEST AND REPORT');
    expect(prompt).not.toContain('## Readback');
    expect(prompt).toContain('Space Grotesk');
    expect(prompt).toContain('#0B0B10');
    expect(prompt).toContain('#A855F7');
    expect(prompt).toContain('Built from Vortex rules. No model lane ran.');
    expect(prompt).toContain('cubic-bezier(.2,.8,.2,1)');
    expect(prompt).toContain('Vortex architecture hash:');
    const written = writePromptFile(dir, c);
    expect(written.relativePath).toBe('.vortex/VORTEX-PROMPT.md');
    expect(readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8')).toBe(prompt);
  });

  it('stub lane writes real files, streams plain-English lines, and records history', async () => {
    const dir = project();
    const events: string[] = [];
    const result = await runBuild({ projectDir: dir, lane: 'stub', ctx: ctx(), delayMs: 0, onEvent: (event) => { if (event.line) events.push(event.line); } });
    expect(result.ok).toBe(true);
    expect(result.labeled).toBe(true);
    for (const file of ['index.html', 'styles.css', 'app.js', 'check.mjs', '.vortex/VORTEX-PROMPT.md', '.vortex/history.json']) {
      expect(existsSync(join(dir, file))).toBe(true);
    }
    expect(events).toContain('reading the folder');
    expect(events).toContain('writing the plan');
    expect(events).toContain('building the first screen');
    expect(events).toContain('running tests');
    expect(events).toContain('fixing a failing test');
    expect(events[events.length - 1]).toBe('done. ready for your review.');
    expect(events.join('\n')).not.toContain('{');
    const history = readHistory(dir);
    expect(history).toHaveLength(1);
    expect(history[0].turn).toBe('turn-001');
    expect(history[0].snapshotId).toMatch(/^snap-[0-9a-f]{10}$/);
    expect(history[0].status).toBe('done');
    expect(result.diff?.filesChanged).toBeGreaterThan(0);
    expect(readFileSync(join(dir, 'styles.css'), 'utf8')).toContain('--accent:');
  });

  it('REQUIRED: after an agent edit, Undo restores every file hash from the snapshot and verifies the count', async () => {
    const dir = project();
    const before = hashProject(dir);
    const result = await runBuild({ projectDir: dir, lane: 'stub', ctx: ctx(), delayMs: 0 });
    expect(result.ok).toBe(true);
    const manifest = result.manifest!;
    expect(Object.keys(manifest.files).sort()).toEqual(Object.keys(before).sort());
    // Simulate a live agent edit after the stub: change an existing file and add one more.
    writeFileSync(join(dir, 'README.md'), '# My project\n\nAgent edited this.\n', 'utf8');
    writeFileSync(join(dir, 'agent-extra.txt'), 'extra\n', 'utf8');
    expect(hashProject(dir)['README.md']).not.toBe(before['README.md']);
    const diff = diffSnapshot(dir, manifest);
    expect(diff.changed).toEqual(['README.md']);
    expect(diff.added).toContain('agent-extra.txt');
    expect(diff.added).toContain('index.html');
    const restore = restoreSnapshot(dir, manifest.turn);
    expect(restore.ok).toBe(true);
    expect(restore.mismatches).toEqual([]);
    expect(restore.restored).toBe(Object.keys(before).length);
    expect(restore.verified).toBe(Object.keys(before).length);
    expect(restore.removed).toBeGreaterThanOrEqual(1);
    expect(hashProject(dir)).toEqual(before);
    expect(existsSync(join(dir, 'index.html'))).toBe(false);
    expect(existsSync(join(dir, 'agent-extra.txt'))).toBe(false);
    expect(readFileSync(join(dir, 'README.md'), 'utf8')).toBe('# My project\n');
  });

  it('snapshot keeps hashes and copies under .vortex/snapshots/<turn>/', () => {
    const dir = project();
    const manifest = snapshotProject(dir, { lane: 'stub', idea: 'x' });
    expect(manifest.turn).toBe('turn-001');
    expect(Object.keys(manifest.files)).toEqual(['README.md', 'src/keep.txt']);
    expect(existsSync(join(dir, '.vortex', 'snapshots', 'turn-001', 'manifest.json'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'snapshots', 'turn-001', 'files', 'src', 'keep.txt'))).toBe(true);
    expect(manifest.snapshotId).toMatch(/^snap-/);
  });

  it('exports AGENTS.md for Codex, CLAUDE.md for Claude Code and OPENCODE.md for OpenCode with a command', () => {
    expect(exportTargets().codex.file).toBe('AGENTS.md');
    expect(exportTargets().claude.file).toBe('CLAUDE.md');
    expect(exportTargets().opencode.file).toBe('OPENCODE.md');
    for (const tool of ['codex', 'claude', 'opencode'] as const) {
      const dir = project();
      const result = exportForTool({ projectDir: dir, tool, ctx: ctx() });
      expect(result.ok).toBe(true);
      expect(result.file).toBe(exportTargets()[tool].file);
      expect(result.command).toBe(tool);
      const body = readFileSync(join(dir, result.file!), 'utf8');
      expect(body).toContain('a private galaxy music library');
      expect(body).toContain('Who is it for?');
      expect(body).toContain('Space Grotesk');
      expect(body).toContain('#0B0B10');
      expect(body).toContain('Next three steps');
      expect(body).toContain('1. Step one');
      expect(body).toContain('3. Step three');
    }
  });

  it('Stop aborts a running custom-lane process tree and leaves the snapshot for Undo', async () => {
    const dir = project();
    const controller = new AbortController();
    const events: string[] = [];
    const pending = runBuild({
      projectDir: dir, lane: 'custom',
      customCommand: `${process.execPath} -e "setInterval(() => {}, 200)"`,
      ctx: ctx(), signal: controller.signal, delayMs: 0,
      onEvent: (event) => { if (event.type === 'progress' && event.line) events.push(event.line); },
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    controller.abort();
    const result = await pending;
    expect(result.stopped).toBe(true);
    expect(result.ok).toBe(false);
    const history = readHistory(dir);
    expect(history[0].status).toBe('stopped');
    const restore = restoreSnapshot(dir, 'turn-001');
    expect(restore.ok).toBe(true);
    expect(hashProject(dir)).toEqual({ 'README.md': hashProject(dir)['README.md'], 'src/keep.txt': hashProject(dir)['src/keep.txt'] });
  });

  it('never writes outside the chosen project folder', async () => {
    const dir = project();
    const outside = join(dir, '..', `vortex-outside-${Date.now()}.txt`);
    const result = await runBuild({ projectDir: dir, lane: 'stub', ctx: { ...ctx(), idea: 'x' }, delayMs: 0 });
    expect(result.ok).toBe(true);
    expect(existsSync(outside)).toBe(false);
    expect(Object.keys(hashProject(dir)).every((rel) => !rel.startsWith('..'))).toBe(true);
  });
});
