import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const doc = readFileSync(join(ROOT, 'docs/v14/WINDOWS-LIVE-PROOF.md'), 'utf8');
const ps1 = readFileSync(join(ROOT, 'scripts/windows-live-proof.ps1'), 'utf8');

describe('R6 Windows live proof packet', () => {
  it('covers all six live rows with exact commands, expected screenshots and send-back rules', () => {
    for (const row of ['A01', 'A02', 'A09', 'A10', 'A12', 'A13']) {
      expect(doc, row).toContain(row);
      expect(ps1, row).toContain(row);
    }
    for (const shot of ['A01-window-1440x900.png', 'A01-window-768x900.png', 'A02-host-slash.png', 'A09-checkpoint.png', 'A10-live-loop.png', 'A12-galaxy-before.png', 'A12-galaxy-after.png', 'A13-doctor.png', 'A13-installed-app.png']) {
      expect(doc, shot).toContain(shot);
      expect(ps1, shot).toContain(shot);
    }
    expect(doc).toContain('.\\scripts\\windows-live-proof.ps1');
    expect(doc).toContain('SENT.md');
    expect(doc).toContain('Vortex-Setup-14.0.0.exe');
    expect(doc.toLowerCase()).toContain('no secrets');
    expect(doc).toContain('A02, A09, A10, A12, A13 stay PARTIAL');
    expect(doc).toContain('A10-live-loop.png');
  });

  it('script automates Windows steps and never asks for or records secrets', () => {
    for (const cmd of ['node', 'npm.cmd', 'git', 'doctor', 'install', '--all', 'desktop:dist:win', '"pack"', 'opencode.cmd', 'A09-SENT.md', 'Compress-Archive', 'RESULT.md']) {
      expect(ps1, cmd).toContain(cmd);
    }
    expect(ps1).toContain('electron.cmd');
    expect(ps1).toContain('--screenshot=$shot');
    expect(ps1).toContain('Copy-Item -Force $sent');
    expect(ps1).toContain('Pop-Location');
    expect(ps1).not.toMatch(/password|api[_-]?key|secret\s*=/i);
    expect(ps1).not.toContain('http://');
  });
});
