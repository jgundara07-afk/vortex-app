import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const BARBER =
  'A booking page for my barber shop called Chair & Comb. Clients book a cut and pay a deposit from their phone so they stop texting back and forth. The barber gets a reminder before each booking. No ads or tracking. Done when a client books and pays in under two minutes.';

function run(args: string[], input = '') {
  return spawnSync(process.execPath, ['bin/vortex.mjs', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
    timeout: 20000,
  });
}

function tempOut(): string {
  return mkdtempSync(join(tmpdir(), 'vortex-cli-'));
}

describe('/vortex CLI wrapper (local rules, no key)', () => {
  it('prints help and version', () => {
    const help = run(['--help']);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('Usage:');
    expect(help.stdout).toContain('--no-paste');
    expect(help.stdout).toContain('--edit "<sentence>"');
    const version = run(['--version']);
    expect(version.status).toBe(0);
    expect(version.stdout.trim()).toBe('0.3.0');
  });

  it('compiles an idea for OpenCode and writes all five files', () => {
    const out = tempOut();
    const result = run([BARBER, '--tool', 'opencode', '--out', out, '--no-paste', '--json']);
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as {
      name: string;
      completeness: number;
      words: number;
      parts: number;
      acceptance: number;
      lintPass: boolean;
      gaps: number;
      conflicts: number;
      tool: string;
      stack: string;
      out: string;
      files: string[];
      pasted: string | null;
      ready: boolean;
    };
    expect(summary.name).toBe('Chair & Comb');
    expect(summary.completeness).toBe(100);
    expect(summary.parts).toBe(12);
    expect(summary.acceptance).toBeGreaterThanOrEqual(6);
    expect(summary.lintPass).toBe(true);
    expect(summary.gaps).toBe(0);
    expect(summary.conflicts).toBe(0);
    expect(summary.tool).toBe('opencode');
    expect(summary.stack).toBe('hosted-web');
    expect(summary.words).toBeGreaterThan(900);
    expect(summary.pasted).toBeNull();
    expect(summary.ready).toBe(true);
    expect(summary.files).toHaveLength(5);
    for (const file of summary.files) expect(existsSync(file)).toBe(true);
    const agents = readFileSync(join(out, 'AGENTS.md'), 'utf8');
    expect(agents).toContain('# AGENTS.md — Chair & Comb');
    expect(agents).toContain('## Part 1 — Role and objective');
    expect(agents).toContain('## Part 12 — Delivery and response format');
    expect(agents).toContain('Consent record:');
    const spec = readFileSync(join(out, 'VORTEX-SPEC.md'), 'utf8');
    expect(spec).toContain('# Chair & Comb — PRD');
    expect(spec).toContain('## Acceptance checks');
    const prompt = readFileSync(join(out, 'VORTEX-PROMPT.md'), 'utf8');
    expect(prompt).toContain('# Chair & Comb — developer prompt');
    expect(existsSync(join(out, 'REFERENCES.md'))).toBe(true);
    const saved = JSON.parse(readFileSync(join(out, 'vortex-session.json'), 'utf8')) as { version: number; step: string; build: { tool: string } };
    expect(saved.version).toBe(3);
    expect(saved.step).toBe('ship');
    expect(saved.build.tool).toBe('opencode');
  });

  it('prints only the prompt on --stdout and a summary on stderr', () => {
    const out = tempOut();
    const result = run([BARBER, '--tool', 'claude', '--out', out, '--no-paste', '--stdout']);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith('# CLAUDE.md — Chair & Comb')).toBe(true);
    expect(result.stdout).toContain('## Part 12 — Delivery and response format');
    expect(result.stderr).toContain('vortex: Chair & Comb');
    expect(result.stderr).toContain('claude');
    expect(existsSync(join(out, 'CLAUDE.md'))).toBe(true);
  });

  it('applies --edit, reports the delta in the summary and uses the requested tool and look', () => {
    const out = tempOut();
    const result = run([BARBER, '--tool', 'codex', '--look', 'quiet-paper', '--edit', 'rename to Bright Chair', '--out', out, '--no-paste', '--json']);
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as { name: string; reference: string; toolLabel: string; ready: boolean };
    expect(summary.name).toBe('Bright Chair');
    expect(summary.reference).toBe('quiet-paper');
    expect(summary.toolLabel).toBe('Codex');
    expect(summary.ready).toBe(true);
    const agents = readFileSync(join(out, 'AGENTS.md'), 'utf8');
    expect(agents).toContain('# AGENTS.md — Bright Chair');
    const saved = JSON.parse(readFileSync(join(out, 'vortex-session.json'), 'utf8')) as {
      stream: { editsLeft: number; lastDelta: { summary: string; removed: string[] } };
    };
    expect(saved.stream.editsLeft).toBe(5);
    expect(saved.stream.lastDelta.summary).toContain('renamed to Bright Chair');
    const text = run([BARBER, '--tool', 'codex', '--out', out, '--no-paste', '--edit', 'rename to Bright Chair']);
    expect(text.status).toBe(0);
    expect(text.stdout).toContain('Delete list: nothing');
  });

  it('exits 3 with a not-ready build when an edit leaves a conflict', () => {
    const out = tempOut();
    const result = run([BARBER, '--edit', 'never send email', '--out', out, '--no-paste', '--json']);
    expect(result.status).toBe(3);
    const summary = JSON.parse(result.stdout) as { ready: boolean; conflicts: number; lintPass: boolean };
    expect(summary.ready).toBe(false);
    expect(summary.conflicts).toBeGreaterThan(0);
    expect(summary.lintPass).toBe(false);
  });

  it('rejects missing ideas and bad options with exit code 2', () => {
    const none = run(['--no-paste'], '');
    expect(none.status).toBe(2);
    expect(none.stderr).toContain('no idea given');
    const badTool = run([BARBER, '--tool', 'notepad', '--no-paste'], '');
    expect(badTool.status).toBe(2);
    expect(badTool.stderr).toContain('--tool must be one of');
    const badLook = run([BARBER, '--look', 'neon', '--no-paste'], '');
    expect(badLook.status).toBe(2);
    expect(badLook.stderr).toContain('--look must be one of');
    const unknown = run([BARBER, '--frobnicate'], '');
    expect(unknown.status).toBe(2);
    expect(unknown.stderr).toContain('unknown option');
  });

  it('exits 3 when the idea leaves a brief line empty', () => {
    const out = tempOut();
    const result = run(['something cool for people', '--out', out, '--no-paste', '--json']);
    expect(result.status).toBe(3);
    const summary = JSON.parse(result.stdout) as { ready: boolean; briefComplete: boolean; briefMissing: string[] };
    expect(summary.ready).toBe(false);
    expect(summary.briefComplete).toBe(false);
    expect(summary.briefMissing).toContain('goal');
  });
});
