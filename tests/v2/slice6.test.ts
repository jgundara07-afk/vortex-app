import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PROJECTS_KEY, projectIdFor, projectNameFromIdea, readRecentProjects, removeRecentProject, reopenScreen, saveRecentProject, timeAgo } from '../../src/v2/projects.ts';
import { circledPlain, clampFraction, describePart, elementAt, elementLabel, noteForMark, spotWords, type AppShot } from '../../src/v2/annotate.ts';
import { browserDoctorRows, modelModeOf, modelStateWords, plainDoctorDetail, plainDoctorFix, plainDoctorName, plainDoctorRow, plainStatus, secretSafe, tidyDoctorText } from '../../src/v2/settings.ts';
import { DEMO_APP_SHOT } from '../../src/v2/demoFixtures.ts';

function fakeStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => { data.set(key, value); },
    dump: () => data,
  };
}

describe('slice 6: recent projects and home', () => {
  it('names a project in plain words from the idea', () => {
    expect(projectNameFromIdea('a private galaxy music library')).toBe('Private Galaxy Music Library');
    expect(projectNameFromIdea('a bookings app for a barber shop')).toBe('Bookings App');
    expect(projectNameFromIdea('I want an app for my football team that tracks subs')).toBe('My football team');
    expect(projectNameFromIdea('   ')).toBe('New idea');
    expect(projectNameFromIdea('a shift rota for a small cafe')).not.toMatch(/[{}<>]/);
  });

  it('says when a project was last touched in plain words', () => {
    const now = Date.parse('2026-12-28T12:00:00.000Z');
    expect(timeAgo('2026-12-28T11:59:40.000Z', now)).toBe('just now');
    expect(timeAgo('2026-12-28T11:55:00.000Z', now)).toBe('5 minutes ago');
    expect(timeAgo('2026-12-28T11:59:00.000Z', now)).toBe('1 minute ago');
    expect(timeAgo('2026-12-28T10:00:00.000Z', now)).toBe('2 hours ago');
    expect(timeAgo('2026-12-27T09:00:00.000Z', now)).toBe('yesterday');
    expect(timeAgo('2026-12-24T12:00:00.000Z', now)).toBe('4 days ago');
    expect(timeAgo('2026-12-01T12:00:00.000Z', now)).toMatch(/^on \d{1,2} Dec$/);
    expect(timeAgo('not a date', now)).toBe('recently');
  });

  it('saves, updates, limits and removes recent projects on this device only', () => {
    const store = fakeStore();
    const base = { folder: '', screen: 'readback', answers: {} as never, picks: {} as never };
    expect(readRecentProjects(store)).toEqual([]);
    saveRecentProject({ ...base, id: projectIdFor('a private galaxy music library', ''), name: 'Private Galaxy Music Library', idea: 'a private galaxy music library', updatedAt: '2026-12-27T10:00:00.000Z' }, store);
    saveRecentProject({ ...base, id: projectIdFor('a bookings app for a barber shop', ''), name: 'Bookings App', idea: 'a bookings app for a barber shop', updatedAt: '2026-12-28T10:00:00.000Z' }, store);
    // Saving the same idea again updates it and moves it to the top. No duplicates.
    const updated = saveRecentProject({ ...base, id: projectIdFor('a private galaxy music library', ''), name: 'Private Galaxy Music Library', idea: 'a private galaxy music library', screen: 'plan', updatedAt: '2026-12-28T11:00:00.000Z' }, store);
    expect(updated).toHaveLength(2);
    expect(updated[0].idea).toBe('a private galaxy music library');
    expect(updated[0].screen).toBe('plan');
    expect(JSON.parse(store.dump().get(PROJECTS_KEY) ?? '[]')).toHaveLength(2);
    for (let i = 0; i < 12; i += 1) saveRecentProject({ ...base, id: `p-${i}`, name: `Project ${i}`, idea: `idea ${i}`, updatedAt: `2026-12-28T11:${String(i).padStart(2, '0')}:00.000Z` }, store);
    expect(readRecentProjects(store)).toHaveLength(8);
    expect(readRecentProjects(store)[0].id).toBe('p-11');
    const afterRemove = removeRecentProject('p-11', store);
    expect(afterRemove).toHaveLength(7);
    expect(afterRemove.some((item) => item.id === 'p-11')).toBe(false);
  });

  it('ignores broken stored data and keeps only safe reopen screens', () => {
    const store = fakeStore();
    store.setItem(PROJECTS_KEY, 'not json');
    expect(readRecentProjects(store)).toEqual([]);
    store.setItem(PROJECTS_KEY, JSON.stringify([{ id: 1 }, { id: 'x', idea: 'a', updatedAt: '2026-12-28T00:00:00.000Z' }]));
    expect(readRecentProjects(store)).toEqual([]);
    expect(reopenScreen('plan')).toBe('plan');
    expect(reopenScreen('sent')).toBe('readback');
    expect(reopenScreen('editcheckpoint')).toBe('readback');
  });
});

describe('slice 6: point annotate mapping', () => {
  const shot: AppShot = {
    ok: true, image: 'x.png', width: 1000, height: 500, mapped: true, source: 'test',
    elements: [
      { role: 'button', name: 'Add music', x: 800, y: 10, w: 120, h: 40 },
      { role: 'heading', name: 'List Library', x: 100, y: 60, w: 200, h: 40 },
      { role: 'tab', name: 'Tracks', x: 300, y: 60, w: 60, h: 30 },
      { role: 'textbox', name: 'Search', x: 100, y: 10, w: 400, h: 40 },
    ],
  };

  it('names a part only when a real element box covers the circle', () => {
    const part = describePart(shot, 0.82, 0.06);
    expect(part.mapped).toBe(true);
    expect(part.label).toBe('the “Add music” button');
    expect(part.spot).toBe('in the top right');
    expect(circledPlain(part)).toBe('You circled the “Add music” button (in the top right).');
  });

  it('keeps a circle on empty space as a position note and says so plainly', () => {
    const part = describePart(shot, 0.5, 0.9);
    expect(part.mapped).toBe(false);
    expect(part.label).toBe('');
    expect(part.spot).toBe('at the bottom');
    expect(circledPlain(part)).toContain('could not match this spot to a named part');
    const note = noteForMark(shot, 0.5, 0.9, 'make this calmer');
    expect(note.note).toBe('At the spot at the bottom (no named part is known there): make this calmer.');
    expect(note.note).not.toMatch(/button|card|panel|component/i);
  });

  it('writes the person words into the note and keeps meaning', () => {
    expect(noteForMark(shot, 0.82, 0.06, 'make it smaller.').note).toBe('Change the “Add music” button (in the top right): make it smaller.');
    expect(noteForMark(shot, 0.15, 0.14, 'Look at this heading').note).toBe('Change the heading “List Library” (in the top left): Look at this heading.');
  });

  it('treats a screenshot with no element map as unmapped, even over a known box', () => {
    const unmapped: AppShot = { ...shot, mapped: false, elements: [] };
    const part = describePart(unmapped, 0.82, 0.06);
    expect(part.mapped).toBe(false);
    expect(part.label).toBe('');
    expect(noteForMark(unmapped, 0.82, 0.06, 'make it purple').note).toBe('At the spot in the top right (no named part is known there): make it purple.');
  });

  it('never invents a name for an element with no real label', () => {
    expect(elementLabel({ role: 'button', name: '   ', x: 0, y: 0, w: 10, h: 10 })).toBe('');
    expect(elementLabel({ role: 'button', name: '', x: 0, y: 0, w: 10, h: 10 })).toBe('');
    expect(elementLabel(null)).toBe('');
    expect(describePart({ ...shot, elements: [{ role: 'button', name: '', x: 800, y: 10, w: 120, h: 40 }] }, 0.82, 0.06).mapped).toBe(false);
    expect(elementLabel({ role: 'tab', name: 'Tracks', x: 0, y: 0, w: 10, h: 10 })).toBe('the Tracks tab');
    expect(elementLabel({ role: 'search', name: 'Search', x: 0, y: 0, w: 10, h: 10 })).toBe('the “Search” text box');
  });

  it('gives a small slack for a circle drawn a little off and prefers the smallest element', () => {
    expect(elementAt(shot.elements, 795, 5, 10)?.name).toBe('Add music');
    expect(elementAt(shot.elements, 500, 400, 10)).toBeNull();
    const nested = [
      { role: 'heading', name: 'Card', x: 0, y: 0, w: 200, h: 200 },
      { role: 'button', name: 'Play', x: 50, y: 50, w: 40, h: 40 },
    ];
    expect(elementAt(nested, 60, 60)?.name).toBe('Play');
  });

  it('describes spots and clamps fractions', () => {
    expect(spotWords(0.1, 0.1)).toBe('in the top left');
    expect(spotWords(0.9, 0.9)).toBe('in the bottom right');
    expect(spotWords(0.5, 0.1)).toBe('at the top');
    expect(spotWords(0.1, 0.5)).toBe('on the left');
    expect(spotWords(0.5, 0.5)).toBe('in the centre');
    expect(clampFraction(-2)).toBe(0);
    expect(clampFraction(4)).toBe(1);
    expect(clampFraction(Number.NaN)).toBe(0.5);
  });

  it('demo fixture boxes match the real Galaxy demo page labels (no invented names)', () => {
    expect(DEMO_APP_SHOT.mapped).toBe(true);
    const addMusic = DEMO_APP_SHOT.elements.find((element) => element.name === 'Add music');
    expect(addMusic?.role).toBe('button');
    const part = describePart(DEMO_APP_SHOT, 1357 / 1440, 32 / 900);
    expect(part.mapped).toBe(true);
    expect(part.label).toBe('the “Add music” button');
    expect(DEMO_APP_SHOT.elements.every((element) => element.name.trim().length > 0)).toBe(true);
  });
});

describe('slice 6: plain settings and doctor', () => {
  it('turns a doctor row into plain words and hides fixes for OK rows', () => {
    const row = plainDoctorRow({ name: 'CLI lane: OpenCode (first)', status: 'BLOCKED', detail: 'OpenCode is not on PATH. The lane refuses cleanly; the labeled stub lane still works.', fix: 'Install: npm install -g opencode-ai' });
    expect(row.name).toBe('OpenCode tool');
    expect(row.status).toBe('NEEDS A FIX');
    expect(row.detail).toBe('OpenCode is not installed on this computer. You can still build with the built-in starter.');
    expect(row.fix).toBe('Optional. Not needed to build. Use the built-in starter instead.');
    const ok = plainDoctorRow({ name: 'Model lane or local mode', status: 'PASS', detail: 'Local mode: local rules and library, no key needed.', fix: 'No fix needed.' });
    expect(ok.name).toBe('AI model (optional)');
    expect(ok.fix).toBe('');
    expect(ok.status).toBe('OK');
    expect(plainStatus('MISSING')).toBe('NOT SET UP');
    expect(plainDoctorName('Claude Code adapter (~/.claude/skills/vortex/SKILL.md etc.)')).toBe('Claude Code shortcut');
    expect(tidyDoctorText('Claude Code shortcut: not installed. Auto-push: same-turn return via .vortex/DONE, then clipboard fallback')).toBe('Claude Code shortcut: not installed.');
  });

  it('turns real doctor details and fixes into plain words with no paths or install commands', () => {
    expect(plainDoctorDetail('not written yet at /home/me/app/.vortex/DESIGN.md')).toBe('Not written yet.');
    expect(plainDoctorDetail('no snapshot yet at /home/me/app/.vortex/snapshots')).toBe('No snapshot yet.');
    expect(plainDoctorDetail('no build turn recorded in /home/me/app/.vortex/history.json')).toBe('No build turn yet.');
    expect(plainDoctorDetail('/home/me/app/.vortex/taste.md (not created yet; seed taste is used)')).toBe('Not created yet. Using the starter taste.');
    expect(plainDoctorDetail('Will build in /home/me/app')).toBe('Your project folder is ready.');
    expect(plainDoctorDetail('71 cards loaded with local screenshots in public/library/')).toBe('71 reference cards are ready.');
    expect(plainDoctorDetail('OpenCode is not on PATH.')).toBe('OpenCode is not installed on this computer.');
    expect(plainDoctorDetail('vortex command not found on PATH')).toBe('The terminal command is not set up on this computer yet.');
    expect(plainDoctorFix('Run: vortex install --claude (add --project for the project copy).')).toBe('Optional. Not needed to build. Use the built-in starter instead.');
    expect(plainDoctorFix('Install: npm install -g @openai/codex')).toBe('Optional. Not needed to build. Use the built-in starter instead.');
    expect(plainDoctorFix('From the vortex-app folder run: npm link. If npm link fails on Windows, run it in PowerShell as Administrator, or add the folder that holds vortex.cmd to PATH and open a new terminal.')).toBe('Optional. It lets you type the vortex command in a terminal.');
    expect(plainDoctorFix('In the vortex-app folder run npm install for the Electron window, or npm run desktop:build for the Tauri window.')).toBe('The desktop window is not built yet. Vortex still runs in the browser preview.');
    const row = plainDoctorRow({ name: 'Build folder', status: 'PASS', detail: 'Will build in /home/me/app', fix: '' });
    expect(row.name).toBe('Project folder');
    expect(row.detail).toBe('Your project folder is ready.');
    expect(plainDoctorName('vortex on PATH')).toBe('Terminal command');
    expect(plainDoctorFix('Install: Install Freebuff from freebuff.com, then run freebuff login')).toBe('Optional. Not needed to build. Use the built-in starter instead.');
    expect(plainDoctorDetail('No Tauri window or Electron fallback found, or the built app is missing.')).toBe('The desktop window is not built yet.');
    expect(plainDoctorDetail('Electron fallback window (runtime downloads on first launch), found at /workspace/app/node_modules/electron/cli.js (fallback window; Tauri window not built)')).toBe('Electron fallback window is available. The Tauri window is not built yet.');
  });

  it('every real doctor row reads plain after cleanup: no paths, no PATH, no npm, no .vortex', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
    const out = execFileSync(process.execPath, [join(root, 'bin', 'vortex.mjs'), 'doctor', '--json'], { cwd: root, encoding: 'utf8', timeout: 40000 });
    const rows = (JSON.parse(out.trim()) as Array<{ name: string; status: string; detail: string; fix: string }>).map((row) => plainDoctorRow(row));
    for (const row of rows) {
      const text = `${row.name} ${row.detail} ${row.fix}`;
      expect(text, text).not.toMatch(/\/home\/|\/workspace\/|\/usr\/|C:\\\\|\.vortex|npm |\bPATH\b|Auto-push/);
    }
    expect(rows.some((row) => row.name === 'AI model (optional)' && row.status === 'OK')).toBe(true);
  });

  it('reads local mode versus key state from the real doctor rows and never shows a secret', () => {
    expect(modelModeOf([{ name: 'Model lane or local mode', status: 'PASS', detail: 'Local mode: local rules and library, no key needed.' }])).toBe('local');
    expect(modelModeOf([{ name: 'Model lane or local mode', status: 'PASS', detail: 'Model lane key is set in the environment; local rules still work if the call fails.' }])).toBe('key');
    expect(modelStateWords('local', false).body).toBe('Local mode. Vortex uses its own rules and library. No key is needed.');
    expect(modelStateWords('key', false).body).toMatch(/never shown/i);
    const secret = 'sk-live-1234567890abcdef';
    const safe = secretSafe(`Failed with key ${secret} in the call`, [secret]);
    expect(safe).not.toContain(secret);
    expect(safe).toContain('(not shown)');
    expect(secretSafe('token sk-abcdefghijklmnop')).not.toMatch(/sk-abcdefghijklmnop/);
    const row = plainDoctorRow({ name: 'AI model (optional)', status: 'PASS', detail: `Key ${secret} is set`, fix: '' }, [secret]);
    expect(row.detail).not.toContain(secret);
  });

  it('browser checks are honest: no desktop folder means NOT SET UP, never OK', () => {
    const rows = browserDoctorRows({ voiceReady: false, folder: '' }).map((row) => plainDoctorRow(row));
    expect(rows.find((row) => row.name === 'AI model (optional)')?.status).toBe('OK');
    expect(rows.find((row) => row.name === 'Voice input')?.status).toBe('NOT SET UP');
    expect(rows.find((row) => row.name === 'Project folder')?.status).toBe('NOT SET UP');
    const withFolder = browserDoctorRows({ voiceReady: true, folder: '/tmp/project' }).map((row) => plainDoctorRow(row));
    expect(withFolder.find((row) => row.name === 'Project folder')?.status).toBe('OK');
    expect(withFolder.every((row) => !/Auto-push/.test(row.detail + row.fix))).toBe(true);
  });

  it('the real doctor --json output has plain rows and no developer prose', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
    const out = execFileSync(process.execPath, [join(root, 'bin', 'vortex.mjs'), 'doctor', '--json'], { cwd: root, encoding: 'utf8', timeout: 40000 });
    const rows = JSON.parse(out.trim()) as Array<{ name: string; status: string; detail: string; fix: string }>;
    expect(rows.length).toBeGreaterThan(3);
    expect(rows.every((row) => typeof row.name === 'string' && typeof row.status === 'string' && typeof row.detail === 'string')).toBe(true);
    expect(rows.some((row) => row.name === 'Node')).toBe(true);
    expect(rows.every((row) => !/Auto-push|session push|clipboard/.test(row.detail + row.fix))).toBe(true);
    expect(rows.filter((row) => row.status === 'OK').every((row) => row.fix === '')).toBe(true);
  });
});
