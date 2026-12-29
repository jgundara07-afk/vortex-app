// Lane D / L-14, L-15, L-16, L-17: providers visible to all, sign-in flow, folder step, build label, real-event graph.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROVIDERS, folderNameOf, folderSlug, providerById, signInState } from '../src/v2/providerSetup.ts';
import { runBuild } from '../desktop/electron/build-core.mjs';
import { SAMPLE_ANSWERS, buildDesignMd, defaultPicks, scoreRubric, TASTE_CARDS } from '../src/v2/designEngine.ts';

const root = join(import.meta.dirname, '..');
const buildFlow = readFileSync(join(root, 'src/v2/BuildFlow.tsx'), 'utf8');
const mainCjs = readFileSync(join(root, 'desktop/electron/main.cjs'), 'utf8');
const preload = readFileSync(join(root, 'desktop/electron/preload.cjs'), 'utf8');

describe('Lane D / L-14: provider cards visible to everyone', () => {
  it('lists Codex, Claude Code, OpenCode and Freebuff with model, cost and privacy', () => {
    expect(PROVIDERS.map((p) => p.id)).toEqual(['codex', 'claude', 'opencode', 'freebuff']);
    expect(PROVIDERS.map((p) => p.name)).toEqual(['Codex', 'Claude Code', 'OpenCode', 'Freebuff']);
    for (const provider of PROVIDERS) {
      expect(provider.model.length).toBeGreaterThan(10);
      expect(provider.cost).toMatch(/account|plan|billed/i);
      expect(provider.privacy.length).toBeGreaterThan(20);
      expect(provider.signInCommand.length).toBeGreaterThan(4);
    }
  });

  it('renders the provider cards outside the Pro block, with installed, sign-in, model, cost and privacy rows', () => {
    const proStart = buildFlow.indexOf('{pro && (');
    const cardsAt = buildFlow.indexOf('data-testid="provider-cards"');
    expect(cardsAt).toBeGreaterThan(-1);
    expect(proStart).toBeGreaterThan(cardsAt);
    for (const hook of ['provider-card', 'provider-installed', 'provider-signin-state', 'provider-signin', 'provider-redetect']) {
      expect(buildFlow).toContain(`data-testid="${hook}"`);
    }
    expect(buildFlow).toContain('<dt>Model</dt>');
    expect(buildFlow).toContain('<dt>Cost</dt>');
    expect(buildFlow).toContain('<dt>Privacy</dt>');
    expect(buildFlow).not.toContain('Open Pro to pick another tool');
  });

  it('is honest about sign-in state and never reads credentials', () => {
    expect(signInState(false, false).state).toBe('not-installed');
    expect(signInState(true, false).label).toContain('Vortex never reads or stores credentials');
    expect(signInState(true, true).state).toBe('checked');
    expect(mainCjs).toContain('Vortex never collects credentials');
    expect(preload).toContain("providers: {");
  });
});

describe('Lane D / L-15: sign in opens the provider flow in a visible terminal', () => {
  it('maps each provider to its own login command and opens a terminal, then re-detects', () => {
    for (const fragment of ["codex: 'codex login'", "claude: 'claude login'", "opencode: 'opencode auth login'", "freebuff: 'freebuff login'"]) {
      expect(mainCjs).toContain(fragment);
    }
    expect(mainCjs).toContain('function openVisibleTerminal');
    expect(mainCjs).toContain("ipcMain.handle('vortex:provider-signin'");
    expect(buildFlow).toContain('lanesNow');
    expect(buildFlow).toContain("setSignInNote((prev) => ({ ...prev, [id]: result?.message");
  });
});

describe('Lane D / L-16: folder step for everyone', () => {
  it('shows full path, native picker, create new folder, checks and slug', () => {
    expect(buildFlow).toContain('data-testid="folder-step"');
    expect(buildFlow).toContain('data-testid="folder-path"');
    expect(buildFlow).toContain('data-testid="folder-choose"');
    expect(buildFlow).toContain('data-testid="new-folder-name"');
    expect(buildFlow).toContain('data-testid="folder-create"');
    expect(buildFlow).toContain('data-testid="folder-status"');
    expect(buildFlow).toContain('data-testid="folder-slug"');
    expect(buildFlow).not.toContain("'Your project folder'");
    expect(buildFlow).not.toContain('No folder set. Open Vortex from your project folder.');
    expect(mainCjs).toContain("ipcMain.handle('vortex:folder-choose'");
    expect(mainCjs).toContain("ipcMain.handle('vortex:folder-create'");
    expect(mainCjs).toContain("ipcMain.handle('vortex:folder-check'");
    expect(mainCjs).toContain("properties: ['openDirectory', 'createDirectory']");
  });

  it('suggests slug from name and folder checks cover exists, writable, dirty and file count', () => {
    expect(folderSlug('Galaxy Music Library!')).toBe('galaxy-music-library');
    expect(folderSlug('   ')).toBe('my-project');
    expect(folderNameOf('C:\\Users\\jatin\\Projects\\galaxy-music')).toBe('galaxy-music');
    expect(folderNameOf('/home/me/app/')).toBe('app');
    for (const field of ['exists:', 'writable', 'dirty', 'fileCount']) expect(mainCjs).toContain(field);
  });
});

describe('Lane D / L-16: build button names provider and folder, disabled names missing step', () => {
  it('build label and disabled reason come from the chosen provider and folder', () => {
    expect(buildFlow).toContain('Build with ${provider.name} in ${projectFolder ? folderNameOf(projectFolder) : \'no folder yet\'}');
    expect(buildFlow).toContain('data-testid="build-disabled-reason"');
    expect(buildFlow).toContain('disabled={Boolean(disabledReason)}');
    expect(buildFlow).toContain("'Choose a project folder first.'");
    expect(buildFlow).toContain('Open the Vortex desktop app to build.');
    expect(buildFlow).toContain('Install ${provider.name} first');
  });
});

describe('Lane D / L-17: build graph from real events only', () => {
  it('renders no nodes without events and labels percent from named checks and provenance per node', () => {
    expect(buildFlow).toContain('data-testid="build-graph"');
    expect(buildFlow).toContain('data-testid="build-graph-empty"');
    expect(buildFlow).toContain('Nodes appear here only when the real build reports them.');
    expect(buildFlow).toContain('data-testid="build-graph-node"');
    expect(buildFlow).toContain('data-testid="node-percent"');
    expect(buildFlow).toContain('data-testid="node-provenance"');
    expect(buildFlow).toContain('named checks');
    expect(buildFlow).toContain('provenance: {node.provenance}');
    expect(buildFlow).not.toContain('subagent');
  });

  it('real stub build emits checks, percent from checks, tokens/cost and a provenance word', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-lane-d-'));
    writeFileSync(join(dir, 'README.md'), '# App\n', 'utf8');
    const picks = defaultPicks(SAMPLE_ANSWERS.idea);
    const events: Array<Record<string, unknown>> = [];
    const ctx = {
      idea: SAMPLE_ANSWERS.idea, answers: { ...SAMPLE_ANSWERS },
      designMd: buildDesignMd(SAMPLE_ANSWERS.idea, picks, SAMPLE_ANSWERS),
      readback: 'Private music library.', clarity: {}, selectedTaste: TASTE_CARDS.filter((card) => picks.tasteIds.includes(card.id)),
      rubric: scoreRubric(picks), plan: 'Build the first screen.', nextSteps: ['a', 'b', 'c'],
    };
    const result = await runBuild({ projectDir: dir, lane: 'stub', ctx, delayMs: 0, onEvent: (event: Record<string, unknown>) => events.push(event) });
    expect(result.ok).toBe(true);
    const progress = events.filter((event) => event.type === 'progress' && typeof event.line === 'string');
    expect(progress.length).toBeGreaterThan(3);
    for (const event of progress) {
      expect(Array.isArray(event.checks)).toBe(true);
      expect(typeof event.percent).toBe('number');
      expect(event.tokens).toBe(0);
      expect(event.costUsd).toBe(0);
      expect(event.provenance).toBe('stub, no model');
    }
    const last = progress[progress.length - 1];
    expect(last.percent).toBe(100);
    expect((last.checks as Array<{ name: string; ok: boolean }>).every((check) => check.ok)).toBe(true);
    const names = (last.checks as Array<{ name: string }>).map((check) => check.name);
    expect(names).toContain('Accent token check');
    expect(names).toContain('Ground token check');
    expect(names).toContain('Folder snapshot taken');
  });
});
