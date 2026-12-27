import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const BARBER =
  'A booking page for my barber shop called Chair & Comb. Clients book a cut and pay a deposit from their phone so they stop texting back and forth. The barber gets a reminder before each booking. No ads or tracking. Done when a client books and pays in under two minutes.';
const GALAXY =
  'build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone';

function run(args: string[], input = '') {
  return spawnSync(process.execPath, ['bin/vortex.mjs', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    timeout: 30000,
  });
}

function tempOut(): string {
  return mkdtempSync(join(tmpdir(), 'vortex-cli-'));
}

describe('Vortex /vortex CLI (app window, run, doctor, launch)', () => {
  it('prints help and version without any localhost or browser instruction', () => {
    const help = run(['--help']);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('vortex 14.0.0');
    expect(help.stdout).toContain('vortex run');
    expect(help.stdout).toContain('vortex doctor');
    expect(help.stdout).toContain('vortex install --all');
    expect(help.stdout).not.toContain('http://localhost');
    expect(help.stdout).not.toContain('browser app');
    const version = run(['--version']);
    expect(version.status).toBe(0);
    expect(version.stdout.trim()).toBe('14.0.0');
  });

  it('compiles the Galaxy idea for OpenCode and writes the V13 files', () => {
    const out = tempOut();
    const result = run([GALAXY, '--tool', 'opencode', '--out', out, '--no-paste', '--json']);
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as {
      title: string;
      category: string;
      tool: string;
      lintPass: boolean;
      lintPassed: number;
      lintTotal: number;
      words: number;
      files: string[];
      defaultsUsed: string[];
    };
    expect(summary.title).toBe('Galaxy Music Library');
    expect(summary.category).toBe('music');
    expect(summary.tool).toBe('opencode');
    expect(summary.lintPass).toBe(true);
    expect(summary.lintPassed).toBe(summary.lintTotal);
    expect(summary.words).toBeGreaterThan(1500);
    expect(summary.defaultsUsed.length).toBeGreaterThan(0);
    expect(existsSync(join(out, 'VORTEX-SPEC.md'))).toBe(true);
    expect(existsSync(join(out, 'VORTEX-PROMPT.md'))).toBe(true);
    expect(existsSync(join(out, 'AGENTS.md'))).toBe(true);
    expect(existsSync(join(out, 'REFERENCES.md'))).toBe(true);
    expect(existsSync(join(out, 'vortex-session.json'))).toBe(true);
    const prompt = readFileSync(join(out, 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt.startsWith('# FULL VORTEX PROMPT: Galaxy Music Library')).toBe(true);
    expect(prompt).toContain('## PRD');
    expect(prompt).toContain('## Developer Prompt');
    expect(prompt).toContain('### Anti-slop block');
  });

  it('prints only the prompt on --stdout and a summary on stderr, and reads --file or stdin', () => {
    const out = tempOut();
    const stdout = run(['run', BARBER, '--tool', 'claude', '--out', out, '--no-paste', '--stdout']);
    expect(stdout.status).toBe(0);
    expect(stdout.stdout.startsWith('# FULL VORTEX PROMPT:')).toBe(true);
    expect(stdout.stdout).toContain('### Loop-end checkpoint');
    expect(stdout.stderr).toContain('vortex:');
    expect(stdout.stderr).toContain('claude');
    expect(existsSync(join(out, 'CLAUDE.md'))).toBe(true);

    const out2 = tempOut();
    const fromStdin = run(['run', '--tool', 'opencode', '--out', out2, '--no-paste', '--json'], 'barber booking app for my shop');
    expect(fromStdin.status).toBe(0);
    expect(JSON.parse(fromStdin.stdout).category).toBe('booking');

    const out3 = tempOut();
    const fromFile = run(['run', '--file', join(ROOT, 'package.json'), '--tool', 'codex', '--out', out3, '--no-paste', '--json'], '');
    expect(fromFile.status).toBe(0);
    expect(existsSync(join(out3, 'AGENTS.md'))).toBe(true);
  });

  it('applies --edit, answers flags and uses the requested tool', () => {
    const out = tempOut();
    const result = run([
      'run',
      BARBER,
      '--tool',
      'codex',
      '--who',
      'a barber with one chair',
      '--features',
      'pick a cut, book a slot, pay a deposit',
      '--look-stream',
      'warm, calm, dark',
      '--success',
      'a client books in under two minutes',
      '--not',
      'ads, tracking',
      '--skill',
      'builder',
      '--time',
      'one weekend',
      '--edit',
      'rename the shop to Bright Chair',
      '--out',
      out,
      '--no-paste',
      '--json',
    ]);
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as { title: string; tool: string; ready: boolean; words: number };
    expect(summary.tool).toBe('codex');
    expect(summary.ready).toBe(true);
    const prompt = readFileSync(join(out, 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt).toContain('rename the shop to Bright Chair');
    expect(prompt).toContain('Skill: Builder');
    expect(prompt).toContain('Time: one weekend');
    expect(prompt).toContain('not ads, tracking');
    expect(existsSync(join(out, 'AGENTS.md'))).toBe(true);
  });

  it('rejects missing ideas and bad options with exit code 2', () => {
    const none = run(['run', '--no-paste'], '');
    expect(none.status).toBe(2);
    expect(none.stderr).toContain('no idea given');
    const badTool = run(['run', BARBER, '--tool', 'notepad', '--no-paste'], '');
    expect(badTool.status).toBe(2);
    expect(badTool.stderr).toContain('--tool must be one of');
    const unknown = run(['run', BARBER, '--frobnicate'], '');
    expect(unknown.status).toBe(2);
    expect(unknown.stderr).toContain('unknown option');
    const badInstall = run(['install'], '');
    expect(badInstall.status).toBe(2);
    expect(badInstall.stderr).toContain('pick an adapter');
  });

  it('runs the headless launcher to DONE and writes SENT.md', () => {
    const out = join(tempOut(), '.vortex');
    const result = run(['launch', '--tool', 'opencode', '--idea', 'barber booking app', '--out', out, '--headless', '--auto-build']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Vortex finished');
    expect(result.stdout).toContain('Read');
    expect(result.stdout).toContain('Do not compress or summarize the prompt.');
    expect(existsSync(join(out, 'DONE'))).toBe(true);
    expect(existsSync(join(out, 'SENT.md'))).toBe(true);
    expect(existsSync(join(out, 'VORTEX-PROMPT.md'))).toBe(true);
    const done = JSON.parse(readFileSync(join(out, 'DONE'), 'utf8')) as { tool: string; linter: { pass: boolean } };
    expect(done.tool).toBe('opencode');
    expect(done.linter.pass).toBe(true);
  });
});
