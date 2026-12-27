import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { adapterFiles, doctorChecks } from '../src/v13/adapters.ts';

const ROOT = process.cwd();
const VERSION = '14.0.0';
const IDEA = 'private galaxy music library';

function tempDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function fakeWindow(dir: string, capture: string): string {
  const file = join(dir, 'fake-window.sh');
  writeFileSync(file, `#!/bin/sh\nprintf '%s\\n' "$@" > "$VORTEX_TEST_CAPTURE"\nexit 0\n`, 'utf8');
  chmodSync(file, 0o755);
  void capture;
  return file;
}

describe('V14 slice 1 desktop window launch', () => {
  it('passes the idea, folder, tool and out folder to the window binary', () => {
    const dir = tempDir('vortex-window-');
    const out = join(dir, '.vortex');
    const capture = join(dir, 'args.txt');
    const result = spawnSync(
      process.execPath,
      ['bin/vortex.mjs', 'launch', '--tool', 'opencode', '--idea', IDEA, '--out', out, '--return-file', '.vortex/VORTEX-PROMPT.md'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        env: { ...process.env, VORTEX_APP_BIN: fakeWindow(dir, capture), VORTEX_TEST_CAPTURE: capture },
        timeout: 30000,
      },
    );
    expect(result.status).toBe(0);
    const args = readFileSync(capture, 'utf8').trim().split('\n');
    expect(args).toContain(`--idea=${IDEA}`);
    expect(args).toContain(`--cwd=${ROOT}`);
    expect(args).toContain('--tool=opencode');
    expect(args).toContain(`--out=${out}`);
  });

  it('treats a window close without DONE as cancel and sends nothing', () => {
    const dir = tempDir('vortex-cancel-');
    const out = join(dir, '.vortex');
    const capture = join(dir, 'args.txt');
    // A stale DONE from an earlier run must never count as a build for this window.
    spawnSync('mkdir', ['-p', out]);
    writeFileSync(join(out, 'DONE'), '{"stale":true}\n', 'utf8');
    const result = spawnSync(
      process.execPath,
      ['bin/vortex.mjs', 'launch', '--tool', 'opencode', '--idea', IDEA, '--out', out, '--return-file', '.vortex/VORTEX-PROMPT.md'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        env: { ...process.env, VORTEX_APP_BIN: fakeWindow(dir, capture), VORTEX_TEST_CAPTURE: capture },
        timeout: 30000,
      },
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Vortex cancelled');
    expect(result.stdout).toContain('Do nothing');
    expect(existsSync(join(out, 'CANCELLED'))).toBe(true);
    expect(existsSync(join(out, 'DONE'))).toBe(false);
    expect(existsSync(join(out, 'SENT.md'))).toBe(false);
    expect(existsSync(join(out, 'VORTEX-PROMPT.md'))).toBe(false);
  });

  it('OpenCode adapter opens the same app window, not a terminal compiler', () => {
    const home = tempDir('vortex-home-');
    const project = tempDir('vortex-project-');
    const files = adapterFiles('opencode', project, true, home);
    const content = files[0].content;
    expect(content).toContain('vortex launch --tool opencode --idea "$ARGUMENTS"');
    expect(content).toContain('--return-file .vortex/VORTEX-PROMPT.md');
    expect(content).toContain('standalone Vortex app window');
    expect(content).toContain('.vortex/DONE');
    expect(content).toContain('.vortex/CANCELLED');
    expect(content).not.toContain('--stdout');
    expect(content).not.toContain('full-screen terminal app');
    const repoCommand = readFileSync(join(ROOT, 'commands', 'opencode', 'vortex.md'), 'utf8');
    expect(repoCommand).toContain('vortex launch --tool opencode --idea "$ARGUMENTS"');
  });

  it('reports 14.0.0 and the desktop shell check in doctor data', () => {
    expect(readFileSync(join(ROOT, 'package.json'), 'utf8')).toContain(`"version": "${VERSION}"`);
    const checks = doctorChecks({ cwd: tempDir('vortex-doctor-'), home: tempDir('vortex-doctor-home-') });
    expect(checks.some((check) => check.name === 'Library data present' && check.pass)).toBe(true);
  });
});
