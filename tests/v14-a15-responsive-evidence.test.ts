import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCREENS = ['home', 'idea', 'question', 'readback', 'clarity', 'look', 'plan', 'iteration', 'build', 'delta'] as const;
const VIEWPORTS = [[1440, 900], [768, 900], [375, 812]] as const;
const shot = (screen: string, width: number, height: number) => `docs/v14/screenshots/a15-${screen}-${width}x${height}.png`;

describe('V14 acceptance A15: responsive screenshot evidence and accessibility hooks', () => {
  it('captures every primary screen at 1440, 768 and 375 with exact PNG dimensions', () => {
    for (const screen of SCREENS) {
      for (const [width, height] of VIEWPORTS) {
        const rel = shot(screen, width, height);
        const path = join(ROOT, rel);
        expect(existsSync(path), rel).toBe(true);
        const bytes = readFileSync(path);
        expect(bytes.toString('ascii', 1, 4)).toBe('PNG');
        expect(bytes.readUInt32BE(16)).toBe(width);
        expect(bytes.readUInt32BE(20)).toBe(height);
      }
    }
  });

  it('has reduced-motion and focus-visible rules, keyboard handlers, aria labels and alt text in the UI source', () => {
    const css = ['src/styles/index.css', 'src/styles/v3.css', 'src/v2/slice0.css', 'src/v2/v2.css']
      .map((file) => readFileSync(join(ROOT, file), 'utf8'))
      .join('\n');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain(':focus-visible');
    const app = readFileSync(join(ROOT, 'src/v2/App.tsx'), 'utf8');
    expect(app).toContain('aria-label=');
    expect(app).toMatch(/onKeyDown=/);
    expect(app).toMatch(/role="status"|aria-live=/);
    const v14Files = ['src/v2/Slice2App.tsx', ...readdirSync(join(ROOT, 'src/v14')).filter((file) => file.endsWith('.tsx')).map((file) => `src/v14/${file}`)];
    const v14 = v14Files.map((file) => readFileSync(join(ROOT, file), 'utf8')).join('\n');
    expect(v14).toContain('aria-label=');
    expect(v14).toContain('alt=');
    expect(v14).toContain('aria-pressed=');
  });
});
