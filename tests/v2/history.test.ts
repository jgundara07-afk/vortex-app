// Gate 6 local project history: pure parsing/building plus the Node local folder store.
// Local only; no model lane, no network.
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  HISTORY_LANE_LABEL,
  HISTORY_LIST_LIMIT,
  buildHistoryProject,
  historyFileName,
  isSafeHistoryFileName,
  mergeHistoryProjects,
  parseHistoryProject,
  safeHistoryStem,
  type HistoryProject,
} from '../../src/v2/localHistory.ts';
import { historyDir, listHistoryProjects, readHistoryProject, saveHistoryProject } from '../../src/v2/historyStore.ts';

const tempDirs: string[] = [];
function tempRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), 'vortex-history-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true });
});

function sampleProject(overrides: Record<string, unknown> = {}) {
  const project = {
    id: 'browser:a private galaxy music library',
    name: 'Private Galaxy Music Library',
    idea: 'a private galaxy music library',
    folder: 'C:\\Projects\\galaxy',
    screen: 'plan',
    answers: { idea: 'a private galaxy music library' } as never,
    picks: { cardId: 'default-clean' } as never,
  };
  const compiled = {
    graph: {
      fidelity: { label: HISTORY_LANE_LABEL },
      outputs: {
        promptMd: '# Vortex prompt\nBuilt from Vortex rules. No model lane ran.',
        architectureMd: '# Architecture',
        designMd: '# Design',
        inferenceJson: '{"fidelity":{"modelLane":"off"}}',
        promptHash: 'abc',
        architectureHash: 'def',
      },
      domainPackIds: ['campaign-outreach'],
      stylePackIds: ['avalanche-ink'],
      design: { packId: 'avalanche-ink' },
    },
    lint: { passed: 30, total: 30 },
  };
  return { project: { ...project, ...overrides }, compiled };
}

function built(overrides: Record<string, unknown> = {}, updatedAt = '2026-12-28T10:00:00.000Z'): HistoryProject {
  const { project, compiled } = sampleProject(overrides);
  return buildHistoryProject({ ...project, updatedAt }, compiled);
}

describe('Gate 6 local history helpers', () => {
  it('builds one entry with compiled outputs, pack labels, gate counts and the deterministic lane label', () => {
    const entry = built();
    expect(entry.version).toBe(1);
    expect(entry.source).toBe('file');
    expect(entry.compiled.laneLabel).toBe('Built from Vortex rules. No model lane ran.');
    expect(entry.compiled.promptMd).toContain('Built from Vortex rules');
    expect(entry.compiled.promptHash).toBe('abc');
    expect(entry.compiled.architectureHash).toBe('def');
    expect(entry.compiled.domainPackIds).toEqual(['campaign-outreach']);
    expect(entry.compiled.stylePackId).toBe('avalanche-ink');
    expect(entry.compiled.gatesPassed).toBe(30);
    expect(entry.compiled.gatesTotal).toBe(30);
  });

  it('makes a plain safe local file name for an id with slashes, spaces or colons', () => {
    const name = historyFileName('browser:a private galaxy music library');
    expect(name).toMatch(/^[a-z0-9][a-z0-9-]*\.json$/);
    expect(name).not.toContain('/');
    expect(name).not.toContain('..');
    expect(isSafeHistoryFileName(name)).toBe(true);
    expect(isSafeHistoryFileName('../evil.json')).toBe(false);
    expect(isSafeHistoryFileName('C:\\evil.json')).toBe(false);
    expect(isSafeHistoryFileName('evil.txt')).toBe(false);
    expect(safeHistoryStem('')).toBe('project-811c9dc5');
  });

  it('parses a valid saved entry and rejects bad JSON, wrong version, foreign lane labels and path-like names', () => {
    const entry = built();
    const good = parseHistoryProject(JSON.stringify({ ...entry, compiled: { ...entry.compiled, laneLabel: 'x' } }), 'file');
    expect(good.ok).toBe(false);
    const parsed = parseHistoryProject(JSON.stringify(entry), 'file');
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.project.source).toBe('file');
      expect(parsed.project.compiled.gatesTotal).toBe(30);
    }
    expect(parseHistoryProject('not json').ok).toBe(false);
    const badVersion = parseHistoryProject(JSON.stringify({ ...entry, version: 2 }), 'file');
    expect(badVersion.ok).toBe(false);
    const noLane = JSON.parse(JSON.stringify(entry));
    noLane.compiled.laneLabel = 'Model lane ran';
    expect(parseHistoryProject(JSON.stringify(noLane), 'file').ok).toBe(false);
    const traversal = parseHistoryProject(JSON.stringify(entry), 'file', '../evil.json');
    expect(traversal.ok).toBe(false);
    const huge = parseHistoryProject('x'.repeat(2_000_001));
    expect(huge.ok).toBe(false);
    const parsedDisk = parseHistoryProject(JSON.stringify(entry), 'disk', 'safe-file.json');
    expect(parsedDisk.ok).toBe(true);
    if (parsedDisk.ok) expect(parsedDisk.project.fileName).toBe('safe-file.json');
  });

  it('merges disk and imported lists keeping the newest entry per id', () => {
    const older = built({}, '2026-12-27T10:00:00.000Z');
    const newer = { ...built({}, '2026-12-28T10:00:00.000Z'), source: 'disk' as const, fileName: 'x.json' };
    const imported = built({ id: 'local:other', name: 'Other', idea: 'another idea' }, '2026-12-28T11:00:00.000Z');
    const merged = mergeHistoryProjects([[older], [newer, imported]]);
    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('local:other');
    expect(merged[1].source).toBe('disk');
    expect(merged[1].updatedAt).toBe(newer.updatedAt);
  });
});

describe('Gate 6 local history folder store', () => {
  it('saves to .vortex/history, lists newest first, skips malformed files and reads by id', () => {
    const root = tempRoot();
    const older = built({ id: 'p-old', name: 'Older Project' }, '2026-12-27T10:00:00.000Z');
    const newer = built({ id: 'p-new', name: 'Newer Project' }, '2026-12-28T10:00:00.000Z');
    const first = saveHistoryProject(root, older);
    const second = saveHistoryProject(root, newer);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(historyDir(root)).toBe(join(root, '.vortex', 'history'));
    mkdirSync(historyDir(root), { recursive: true });
    writeFileSync(join(historyDir(root), 'broken.json'), '{not json', 'utf8');
    writeFileSync(join(historyDir(root), 'wrong-lane.json'), JSON.stringify({ ...newer, id: 'p-bad', compiled: { ...newer.compiled, laneLabel: 'other' } }), 'utf8');
    writeFileSync(join(historyDir(root), 'note.txt'), 'ignore me', 'utf8');
    const entries = listHistoryProjects(root);
    expect(entries.map((entry) => entry.id)).toEqual(['p-new', 'p-old']);
    expect(entries[0].source).toBe('disk');
    expect(entries[0].fileName).toBe(historyFileName('p-new'));
    expect(entries[0].compiled.laneLabel).toBe('Built from Vortex rules. No model lane ran.');
    expect(readHistoryProject(root, 'p-old')?.name).toBe('Older Project');
    expect(readHistoryProject(root, 'missing')).toBeNull();
    expect(readHistoryProject(root, '../p-old')).toBeNull();
  });

  it('rejects invalid projects and path-like ids before writing', () => {
    const root = tempRoot();
    const entry = built();
    const badLane = { ...entry, compiled: { ...entry.compiled, laneLabel: 'Model lane ran' } };
    expect(saveHistoryProject(root, badLane).ok).toBe(false);
    expect(saveHistoryProject(root, { ...entry, id: '' }).ok).toBe(false);
    expect(listHistoryProjects(root)).toEqual([]);
    writeFileSync(join(root, 'not-a-dir'), 'x', 'utf8');
    // A path traversal in the history folder is ignored by list; save still uses safe stem.
    const saved = saveHistoryProject(root, { ...entry, id: '../evil' });
    expect(saved.ok).toBe(true);
    expect(saved.project?.fileName ?? '').toMatch(/^[a-z0-9][a-z0-9-]*\.json$/);
  });

  it('prunes old files beyond the local list limit', () => {
    const root = tempRoot();
    for (let i = 0; i < HISTORY_LIST_LIMIT + 2; i += 1) {
      const entry = built({ id: `p-${String(i).padStart(2, '0')}`, name: `Project ${i}` }, `2026-12-28T10:${String(i).padStart(2, '0')}:00.000Z`);
      expect(saveHistoryProject(root, entry).ok).toBe(true);
    }
    const entries = listHistoryProjects(root);
    expect(entries).toHaveLength(HISTORY_LIST_LIMIT);
    expect(entries[0].id).toBe(`p-${String(HISTORY_LIST_LIMIT + 1).padStart(2, '0')}`);
    expect(entries.some((entry) => entry.id === 'p-00')).toBe(false);
  });

  it('exposes the local history bridge in Electron preload and main, with no model or network call', () => {
    const root = join(process.cwd(), 'desktop', 'electron');
    const preload = readFileSync(join(root, 'preload.cjs'), 'utf8');
    const main = readFileSync(join(root, 'main.cjs'), 'utf8');
    expect(preload).toContain('vortex:history-list');
    expect(preload).toContain('vortex:history-save');
    expect(preload).toContain('vortex:history-read');
    expect(main).toContain("path.join(cwd, '.vortex', 'history')");
    expect(main).toContain('Built from Vortex rules. No model lane ran.');
    expect(main).not.toMatch(/fetch\(|https?:\/\//);
  });
});
