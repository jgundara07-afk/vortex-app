import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rankLibrary } from '../../src/v2/rank.ts';
import { seedTasteProfile } from '../../src/v2/taste.ts';
import {
  ANTI_SLOP,
  V13_VERSION,
  answersFromIdea,
  compileV13,
  lintPrompt,
  readbackFor,
  type V13Answers,
} from '../../src/v13/core.ts';
import { createInitialState, handleKey, render, tokenToKey } from '../../src/v13/tui.ts';
import { adapterFiles, doctorChecks, installAdapters, logSent, markCancelled, markDone, mechanismFor, nodeFix, nodeOk, pushToHost } from '../../src/v13/adapters.ts';

const BARBER = 'A barber booking app for my barber shop. Clients book a cut and pay a deposit from their phone. No ads or tracking. Done when a client books in under two minutes.';
const GALAXY =
  'build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone';

function tempDir(prefix = 'vortex13-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function typeText(text: string): string[] {
  return text.split('').map((ch) => (ch === ' ' ? 'space' : ch));
}

function galaxyAnswers(): V13Answers {
  const a = answersFromIdea(GALAXY);
  a.who = 'music lovers who want to own their music';
  a.features = 'import local audio files and allowed YouTube links into owned files, instant stream, playlists, album covers, search and sort, private metrics and all-time streams, metadata fixing';
  a.look = 'space, dark calm galaxy cluster of stars holding music that glows';
  a.success = 'easily play, add, find and sort loved music in one day, budget 1000 MP3s';
  a.not = 'piracy, public sharing, social feed, recommendation algorithm';
  a.skill = 'Beginner';
  a.time = 'one day';
  a.specifics.build = 'Windows desktop app';
  return a;
}

describe('V13 ranking fix: intent outranks taste', () => {
  it('ranks barber booking references above commerce references, even with the seeded taste profile', () => {
    const taste = seedTasteProfile();
    const ranked = rankLibrary(BARBER, ['bookings'], undefined, null, taste);
    expect(ranked.slice(0, 3).every((entry) => entry.card.category === 'booking')).toBe(true);
    const firstCommerce = ranked.findIndex((entry) => entry.card.category === 'commerce');
    const firstBooking = ranked.findIndex((entry) => entry.card.category === 'booking');
    expect(firstBooking).toBeLessThan(firstCommerce);
  });

  it('ranks Galaxy Music Library references as music references first', () => {
    const ranked = rankLibrary(GALAXY, ['music'], undefined, null, seedTasteProfile());
    expect(ranked.slice(0, 5).every((entry) => entry.card.category === 'music')).toBe(true);
    expect(ranked[0].card.category).toBe('music');
  });
});

describe('V13 Galaxy fixture', () => {
  const compiled = compileV13(galaxyAnswers(), { tool: 'opencode' });

  it('builds the full uncompressed prompt and passes the linter honestly', () => {
    expect(compiled.title).toBe('Galaxy Music Library');
    expect(compiled.category).toBe('music');
    expect(compiled.lint.pass).toBe(true);
    expect(compiled.lint.passed).toBe(compiled.lint.total);
    expect(compiled.lint.total).toBeGreaterThanOrEqual(15);
    expect(compiled.wordCount).toBeGreaterThan(1500);
    expect(compiled.promptMarkdown.startsWith('# FULL VORTEX PROMPT: Galaxy Music Library')).toBe(true);
  });

  it('contains the section 11 quality parts: PRD, developer prompt, tokens, stack, schema and anti-slop', () => {
    const p = compiled.promptMarkdown;
    expect(p).toContain('## PRD');
    expect(p).toContain('## Developer Prompt');
    expect(p).toContain(ANTI_SLOP);
    expect(p).toContain('ground #120E1E');
    expect(p).toContain('accent #7B2D8E');
    expect(p).toContain('bright #A855F7');
    expect(p).toContain('line #332A52');
    expect(p).toContain('Sidebar 240px');
    expect(p).toContain('player bar 88px');
    expect(p).toContain('content max width 1280px');
    expect(p).toContain('cards 180px');
    expect(p).toContain('Breakpoints: 375, 768, 1440px');
    expect(p).toContain('Tauri');
    expect(p).toContain('SQLite');
    expect(p).toContain('ffmpeg');
    expect(p).toContain('yt-dlp');
    expect(p).toContain('MusicBrainz');
    expect(p).toContain('confidence above 90');
    expect(p).toContain('Primary view: List Library. Galaxy Theme is an optional visual view, never the main view.');
    expect(p).toContain('Add Music');
    expect(p).toContain('List Library');
    expect(p).toContain('Metadata Editor');
    expect(p).toContain('Screens and states');
    expect(p).toContain('Acceptance tests');
    expect(p).toContain('Loop-end checkpoint');
    expect(p).not.toContain('\u2014');
    expect(compiled.acceptance.length).toBeGreaterThanOrEqual(6);
  });

  it('keeps every screen with a primary action and four states', () => {
    expect(compiled.screens.map((screen) => screen.name)).toEqual([
      'Add Music',
      'List Library',
      'Galaxy Theme',
      'Album',
      'Playlist',
      'Search',
      'Now Playing',
      'Stats',
      'Settings',
      'Metadata Editor',
    ]);
    compiled.screens.forEach((screen) => {
      expect(screen.primaryAction.length).toBeGreaterThan(3);
      expect(screen.states).toContain('empty');
      expect(screen.states).toContain('loading');
      expect(screen.states).toContain('error');
      expect(screen.states).toContain('success');
    });
  });
});

describe('V13 barber booking fixture', () => {
  const answers = answersFromIdea(BARBER);
  const compiled = compileV13(answers);

  it('recommends booking screens, rows and build pieces with at most 3 clarifying questions', () => {
    expect(compiled.category).toBe('booking');
    expect(compiled.recommendations.screens.map((screen) => screen.name)).toEqual(['Home', 'Services', 'Book', 'Confirm', 'Manage Booking']);
    expect(compiled.recommendations.color.length).toBe(3);
    expect(compiled.recommendations.inspiration.length).toBeGreaterThan(0);
    expect(compiled.recommendations.buildPieces.length).toBeGreaterThan(2);
    expect(compiled.recommendations.upgrades.length).toBeGreaterThan(0);
    expect(compiled.recommendations.references[0].card.category).toBe('booking');
    expect(compiled.readback.clarifying.length).toBeLessThanOrEqual(3);
    expect(compiled.lint.pass).toBe(true);
    expect(compiled.promptMarkdown).toContain('books a service and time');
  });

  it('ranks booking above commerce in recommendations', () => {
    const categories = compiled.recommendations.references.slice(0, 6).map((entry) => entry.card.category);
    expect(categories[0]).toBe('booking');
    expect(categories.filter((category) => category === 'commerce').length).toBe(0);
  });
});

describe('V13 readback and linter', () => {
  it('flags a skipped look answer and caps clarifying questions at 3', () => {
    const a = answersFromIdea('private galaxy music library for music lovers, playlists and albums');
    a.look = '';
    a.who = '';
    const rb = readbackFor(a);
    expect(rb.assumptions.some((item) => item.id === 'look' && item.source === 'default')).toBe(true);
    expect(rb.clarifying.length).toBeGreaterThan(0);
    expect(rb.clarifying.length).toBeLessThanOrEqual(3);
    expect(rb.clarifying[0].question).toContain('look');
    expect(rb.clarifying[0].chosen.length).toBeGreaterThan(0);
  });

  it('fails honestly when the prompt is compressed or misses the anti-slop block', () => {
    const good = compileV13(galaxyAnswers()).promptMarkdown;
    expect(lintPrompt(good).pass).toBe(true);
    const compressed = good.replace(ANTI_SLOP, '');
    const report = lintPrompt(compressed);
    expect(report.pass).toBe(false);
    expect(report.failed).toContain('Anti-slop block verbatim');
    const short = '# FULL VORTEX PROMPT: X\n\nToo short.';
    const shortReport = lintPrompt(short);
    expect(shortReport.pass).toBe(false);
    expect(shortReport.passed).toBeLessThan(shortReport.total);
    const withDash = `${good}\nA dash \u2014 here.`;
    expect(lintPrompt(withDash).failed).toContain('No em dashes');
  });
});

describe('V13 terminal flow', () => {
  it('walks the nine questions, readback, six recommendation rows, plan and loop with keyboard keys', () => {
    const dir = tempDir();
    let state = createInitialState({ cwd: dir, width: 100, height: 40, color: false, tool: 'opencode', launched: true });
    const answers = ['private galaxy music library', 'music lovers who own their music', 'import files, playlists, album covers, stats', 'space dark galaxy cluster of stars that glows', 'play and find music easily in one day', 'piracy, public sharing, social feed'];
    let guard = 0;
    while (state.stage !== 'done' && guard < 200) {
      guard += 1;
      if (state.stage === 'idea' && state.qIndex <= 5) {
        typeText(answers[state.qIndex]).forEach((token) => {
          state = handleKey(state, tokenToKey(token), {});
        });
        state = handleKey(state, { name: 'enter' }, {});
      } else if (state.stage === 'recs') {
        state = handleKey(state, { name: 'a', ch: 'a' }, {});
      } else if (state.stage === 'plan') {
        state = handleKey(state, state.wroteFiles ? { name: 'b', ch: 'b' } : { name: 'w', ch: 'w' }, {});
      } else {
        state = handleKey(state, { name: 'enter' }, {});
      }
    }
    expect(state.stage).toBe('done');
    expect(existsSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'VORTEX-SPEC.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'REFERENCES.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'DONE'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'SENT.md'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'vortex-session.json'))).toBe(true);
    const prompt = readFileSync(join(dir, '.vortex', 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt.length).toBeGreaterThan(10000);
    expect(prompt).not.toContain('\u2014');
  });

  it('renders every stage at narrow 60 and wide 120 without lines wider than the terminal', () => {
    const dir = tempDir();
    const runFlow = (cwd: string) => {
      let state = createInitialState({ cwd, width: 60, height: 40, color: false });
      let guard = 0;
      while (state.stage !== 'loop' && guard < 200) {
        guard += 1;
        if (state.stage === 'idea' && state.qIndex <= 5) {
          typeText(['barber booking app', 'barbers and clients', 'show services, book, confirm', 'dark warm', 'book in two minutes', 'no ads, tracking'][state.qIndex]).forEach((token) => {
            state = handleKey(state, tokenToKey(token), {});
          });
          state = handleKey(state, { name: 'enter' }, {});
        } else if (state.stage === 'recs') {
          state = handleKey(state, { name: 'a', ch: 'a' }, {});
        } else if (state.stage === 'plan') {
          state = handleKey(state, { name: 'b', ch: 'b' }, {});
        } else {
          state = handleKey(state, { name: 'enter' }, {});
        }
      }
      return state;
    };
    const frames: string[][] = [];
    let state = createInitialState({ cwd: dir, width: 60, height: 40, color: false });
    let guard = 0;
    while (state.stage !== 'loop' && guard < 200) {
      guard += 1;
      frames.push(render(state, { color: false, width: 60 }));
      if (state.stage === 'idea' && state.qIndex <= 5) {
        typeText(['barber booking app', 'barbers and clients', 'show services, book, confirm', 'dark warm', 'book in two minutes', 'no ads, tracking'][state.qIndex]).forEach((token) => {
          state = handleKey(state, tokenToKey(token), {});
        });
        state = handleKey(state, { name: 'enter' }, {});
      } else if (state.stage === 'recs') {
        state = handleKey(state, { name: 'a', ch: 'a' }, {});
      } else if (state.stage === 'plan') {
        state = handleKey(state, { name: 'b', ch: 'b' }, {});
      } else {
        state = handleKey(state, { name: 'enter' }, {});
      }
    }
    frames.push(render(state, { color: false, width: 60 }));
    frames.forEach((frame) => {
      frame.forEach((line) => {
        const clean = line.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g'), '');
        expect(clean.length).toBeLessThanOrEqual(62);
      });
    });
    // Narrow loop stacks the log; wide loop shows a side column divider.
    const narrow = frames;
    const wideDir = tempDir();
    const wideState = runFlow(wideDir);
    const wide = [render(wideState, { color: false, width: 120 })];
    const wideLines = wide[0];
    const narrowLoop = narrow[narrow.length - 1].join('\n');
    const wideLoop = wideLines.join('\n');
    expect(wideLoop).toContain('Orchestrator');
    expect(wideLoop).toContain('Interviewer');
    expect(wideLoop).toContain('Reference hunter');
    expect(wideLoop).toContain('Architect');
    expect(wideLoop).toContain('Design');
    expect(wideLoop).toContain('Spec writer');
    expect(wideLoop).toContain('Critic');
    expect(wideLoop).toContain('local demo scripted from your prompt. No model configured.');
    expect(narrowLoop).toContain('Turn log (newest first)');
    expect(narrowLoop).not.toContain('| Turn log (newest first)');
    expect(wideLoop).toContain('| Turn log (newest first)');
  });

  it('writes CANCELLED and sends nothing when the user cancels with Ctrl+C twice', () => {
    const dir = tempDir();
    let state = createInitialState({ cwd: dir, width: 80, color: false });
    state = handleKey(state, { name: 'c', ctrl: true }, {});
    expect(state.confirmCancel).toBe(true);
    state = handleKey(state, { name: 'c', ctrl: true }, {});
    expect(state.cancelled).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'CANCELLED'))).toBe(true);
    expect(existsSync(join(dir, '.vortex', 'DONE'))).toBe(false);
    expect(existsSync(join(dir, '.vortex', 'SENT.md'))).toBe(false);
    const out = render(state, { color: false, width: 80 }).join('\n');
    expect(out).toContain('Cancelled');
  });

  it('supports back navigation and keeps answers', () => {
    let state = createInitialState({ cwd: tempDir(), width: 80, color: false });
    state = handleKey(state, tokenToKey('h'), {});
    state = handleKey(state, tokenToKey('i'), {});
    state = handleKey(state, { name: 'enter' }, {});
    expect(state.stage).toBe('specifics');
    state = handleKey(state, { name: 'escape' }, {});
    expect(state.stage).toBe('idea');
    state = handleKey(state, { name: 'enter' }, {});
    expect(state.stage).toBe('specifics');
    state = handleKey(state, { name: 'enter' }, {});
    expect(state.qIndex).toBe(1);
    state = handleKey(state, { name: 'escape' }, {});
    expect(state.qIndex).toBe(0);
    expect(state.answers.idea).toBe('hi');
  });
});

describe('V13 adapters, doctor and push', () => {
  it('writes small launcher shims at exact adapter paths', () => {
    const home = tempDir('vortex-home-');
    const project = tempDir('vortex-proj-');
    expect(adapterFiles('opencode', project, true, home).map((file) => file.path)).toEqual([
      join(home, '.config', 'opencode', 'commands', 'vortex.md'),
      join(project, '.opencode', 'commands', 'vortex.md'),
    ]);
    expect(adapterFiles('claude', project, true, home).map((file) => file.path)).toEqual([
      join(home, '.claude', 'skills', 'vortex', 'SKILL.md'),
      join(project, '.claude', 'skills', 'vortex', 'SKILL.md'),
    ]);
    expect(adapterFiles('codex', project, true, home).map((file) => file.path)).toEqual([
      join(home, '.agents', 'skills', 'vortex', 'SKILL.md'),
      join(project, '.agents', 'skills', 'vortex', 'SKILL.md'),
    ]);
    expect(adapterFiles('freebuff', project, true, home).map((file) => file.path)).toEqual([
      join(home, '.agents', 'skills', 'vortex', 'SKILL.md'),
      join(project, '.agents', 'skills', 'vortex', 'SKILL.md'),
    ]);
    const result = installAdapters({ tools: ['opencode', 'claude', 'codex'], projectRoot: project, project: true, home });
    expect(result.written.length).toBe(6);
    adapterFiles('codex', project, true, home).forEach((file) => {
      const content = readFileSync(file.path, 'utf8');
      expect(content.length).toBeLessThan(2600);
      expect(content).toContain('vortex launch --tool codex');
      expect(content).toContain('.vortex/DONE');
      expect(content).toContain('Do not compress');
      expect(content).toContain('$vortex');
      expect(content).not.toContain('## PRD');
      expect(content).not.toContain('What do you want to build?');
    });
    const claudeContent = readFileSync(join(home, '.claude', 'skills', 'vortex', 'SKILL.md'), 'utf8');
    expect(claudeContent).toContain('name: vortex');
    expect(claudeContent).toContain('description:');
    expect(claudeContent).toContain('$ARGUMENTS');
  });

  it('never overwrites a differing adapter without confirm, and keeps a timestamped backup on confirm', () => {
    const home = tempDir('vortex-home-');
    const project = tempDir('vortex-proj-');
    const path = join(home, '.config', 'opencode', 'commands', 'vortex.md');
    installAdapters({ tools: ['opencode'], projectRoot: project, home });
    writeFileSync(path, 'my own command\n', 'utf8');
    const skipped = installAdapters({ tools: ['opencode'], projectRoot: project, home });
    expect(skipped.skipped.length).toBe(1);
    expect(readFileSync(path, 'utf8')).toBe('my own command\n');
    const confirmed = installAdapters({ tools: ['opencode'], projectRoot: project, home, yes: true, stamp: '2026-12-25T10-00-00' });
    expect(confirmed.backups[0]).toContain('vortex.md.bak-2026-12-25T10-00-00');
    expect(readFileSync(confirmed.backups[0], 'utf8')).toBe('my own command\n');
    expect(existsSync(path)).toBe(true);
  });

  it('doctor reports fixes for Node mismatch and adapter presence', () => {
    expect(nodeOk('v22.18.0')).toBe(true);
    expect(nodeOk('v24.22.1')).toBe(true);
    expect(nodeOk('v22.17.9')).toBe(false);
    expect(nodeOk('v20.11.0')).toBe(false);
    expect(nodeFix('v20.11.0')).toContain('Node 22.18 or newer');
    expect(nodeFix('v20.11.0')).toContain('git clone https://github.com/jgundara07-afk/vortex-app.git');
    const home = tempDir('vortex-home-');
    const cwd = tempDir('vortex-cwd-');
    const checks = doctorChecks({ cwd, home, version: 'v20.11.0' });
    expect(checks[0].pass).toBe(false);
    expect(checks[0].fix).toContain('Node 22.18 or newer');
    expect(checks.some((check) => check.name === 'Library data present' && check.pass)).toBe(true);
    expect(checks.some((check) => check.name === 'Taste file path' && check.pass)).toBe(true);
    expect(checks.some((check) => check.name.includes('OpenCode adapter') && !check.pass)).toBe(true);
    installAdapters({ tools: ['opencode'], projectRoot: cwd, project: true, home });
    const after = doctorChecks({ cwd, home, version: 'v24.22.1' });
    expect(after.some((check) => check.name.includes('OpenCode adapter') && check.pass)).toBe(true);
  });

  it('labels the auto-push mechanism per tool and only auto-sends to a known session', () => {
    expect(mechanismFor('opencode').kind).toBe('same-turn');
    expect(mechanismFor('claude').label).toContain('claude -p --resume');
    expect(mechanismFor('codex').label).toContain('codex exec resume');
    expect(mechanismFor('chat').kind).toBe('fallback');
    const dir = tempDir();
    const sameTurn = pushToHost({ tool: 'opencode', cwd: dir, outDir: join(dir, '.vortex'), waitSameTurn: true, sessionId: 'ses_1' });
    expect(sameTurn.mechanism).toBe('same-turn');
    expect(sameTurn.sent).toBe(true);
    expect(readFileSync(join(dir, '.vortex', 'SENT.md'), 'utf8')).toContain('ses_1');
    const session = pushToHost({ tool: 'claude', cwd: dir, outDir: join(dir, '.vortex'), waitSameTurn: false, sessionId: 'abc123', mechanism: 'session' });
    expect(session.mechanism).toBe('session-push');
    expect(session.command).toContain('claude -p --resume abc123');
    expect(session.command).toContain('Build from .vortex/VORTEX-PROMPT.md.');
    const noSession = pushToHost({ tool: 'codex', cwd: dir, outDir: join(dir, '.vortex'), waitSameTurn: false, sessionId: null });
    expect(noSession.sent).toBe(false);
    expect(noSession.mechanism).toBe('fallback');
    expect(noSession.note).toContain('No session ID');
    const chat = pushToHost({ tool: 'chat', cwd: dir, outDir: join(dir, '.vortex'), waitSameTurn: false });
    expect(chat.mechanism).toBe('fallback');
    const done = markDone(join(dir, '.vortex'), 'opencode', '.vortex/VORTEX-PROMPT.md', { pass: true, passed: 20, total: 20 });
    expect(JSON.parse(readFileSync(done, 'utf8')).tool).toBe('opencode');
    const cancelled = markCancelled(join(dir, '.vortex'), 'opencode');
    expect(JSON.parse(readFileSync(cancelled, 'utf8')).tool).toBe('opencode');
    const logged = logSent(join(dir, '.vortex'), { tool: 'opencode', cwd: dir, mechanism: 'same-turn', text: 'Build from .vortex/VORTEX-PROMPT.md.' });
    expect(readFileSync(logged, 'utf8')).toContain('folder: ' + dir);
  });
});

void V13_VERSION;
