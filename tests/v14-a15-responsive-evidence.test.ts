import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const shots = [
  ['docs/v14/screenshots/a15-look-1440x900.png', 1440, 900],
  ['docs/v14/screenshots/a15-look-768x900.png', 768, 900],
  ['docs/v14/screenshots/a15-look-375x812.png', 375, 812],
] as const;

describe('V14 acceptance A15: responsive screenshot evidence and accessibility hooks', () => {
  it('captures the app at 1440, 768 and 375 with exact PNG dimensions', () => {
    for (const [rel, width, height] of shots) {
      const path = join(ROOT, rel);
      expect(existsSync(path), rel).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.toString('ascii', 1, 4)).toBe('PNG');
      expect(bytes.readUInt32BE(16)).toBe(width);
      expect(bytes.readUInt32BE(20)).toBe(height);
    }
  });

  it('has reduced-motion rules, keyboard handlers and aria labels in the UI source', () => {
    const css = ['src/styles/index.css', 'src/styles/v3.css', 'src/v2/slice0.css', 'src/v2/v2.css']
      .map((file) => readFileSync(join(ROOT, file), 'utf8'))
      .join('\n');
    expect(css).toContain('prefers-reduced-motion');
    const app = readFileSync(join(ROOT, 'src/v2/App.tsx'), 'utf8');
    expect(app).toContain('aria-label=');
    expect(app).toMatch(/onKeyDown=/);
    expect(app).toMatch(/role="status"|aria-live=/);
  });
});
