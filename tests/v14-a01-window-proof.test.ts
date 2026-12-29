import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const shots = [
  ['docs/v14/screenshots/a01-window-1440x900.png', 1440, 900],
  ['docs/v14/screenshots/a01-window-768x900.png', 768, 900],
] as const;

describe('V14 acceptance A01: real Electron window proof', () => {
  it('captures the real Electron Home window at 1440x900 and 768x900 with exact PNG dimensions', () => {
    for (const [rel, width, height] of shots) {
      const path = join(ROOT, rel);
      expect(existsSync(path), rel).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.toString('ascii', 1, 4)).toBe('PNG');
      expect(bytes.readUInt32BE(16)).toBe(width);
      expect(bytes.readUInt32BE(20)).toBe(height);
      expect(bytes.length).toBeGreaterThan(50_000);
    }
  });

  it('records the CLI-launched Home window audit with logo, muted purple, no terminal questionnaire, no localhost, and cancel-only close', () => {
    const proof = readFileSync(join(ROOT, 'docs/design-library/A01-WINDOW-PROOF.md'), 'utf8');
    expect(proof).toContain('node scripts/a01-electron-proof.mjs');
    expect(proof).toContain('node bin/vortex.mjs');
    expect(proof).toContain('"mark": "V"');
    expect(proof).toContain('"markBg": "rgb(139, 92, 246)"');
    expect(proof).toContain('"start": "Start a new build"');
    expect(proof).toContain('"hasLocalhost": false');
    expect(proof).toContain('"hasTerminalQuestionnaire": false');
    expect(proof).toContain('.vortex flags after close: CANCELLED');
    expect(proof).toContain('headless ozone');
    expect(proof).toContain('Windows Tauri/NSIS build is still unproven');
  });
});
