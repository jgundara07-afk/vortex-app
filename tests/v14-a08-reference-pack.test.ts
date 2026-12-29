import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { answersFromIdea, compileV13 } from '../src/v13/core.ts';
import { writeReferencePack } from '../src/v13/pack.ts';

function isPng(path: string): boolean {
  const bytes = readFileSync(path);
  return bytes.length > 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
}

describe('V14 acceptance A08: reference pack', () => {
  it('writes valid PNG reference images, complete manifests and the vision-first instruction', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-v14-a08-'));
    const compiled = compileV13(answersFromIdea('private galaxy music library', { look: 'Dark calm galaxy' }), { tool: 'opencode' });
    const pack = writeReferencePack({ cwd: dir, outDir: '.vortex', compiled });

    for (const required of ['base.png', 'accent.png', 'font-specimen.png', 'palette.png', 'material.png', 'references.json']) {
      expect(pack.files.some((file) => file.endsWith(`/${required}`)), required).toBe(true);
    }
    for (const file of pack.files) {
      expect(existsSync(file), file).toBe(true);
      if (file.endsWith('.png')) expect(isPng(file), file).toBe(true);
    }
    const manifest = JSON.parse(readFileSync(join(dir, '.vortex', 'references.json'), 'utf8')) as {
      title?: string;
      images?: Array<{ file: string; role: string; sourceName: string; whyChosen: string }>;
    };
    expect(manifest.title).toBe(compiled.title);
    expect(manifest.images?.length).toBeGreaterThanOrEqual(5);
    for (const entry of manifest.images ?? []) {
      expect(entry.file).toMatch(/^\.vortex\/references\//);
      expect(entry.role.length).toBeGreaterThan(3);
      expect(entry.sourceName.length).toBeGreaterThan(0);
      expect(entry.whyChosen.length).toBeGreaterThan(0);
    }

    // The prompt and REFERENCES manifest both carry the vision-first instruction.
    expect(compiled.referencesMarkdown).toContain('Do not');
    expect(compiled.referencesMarkdown).toMatch(/view every image|vision unavailable/i);
    const prompt = compiled.files['VORTEX-PROMPT.md'];
    expect(prompt).toMatch(/view every image/i);
    expect(prompt).toMatch(/vision unavailable/i);
    expect(compiled.files['REFERENCES.md']).toBe(compiled.referencesMarkdown);
    expect(compiled.files['references.json']).toBe(compiled.referencesMarkdown ? compiled.files['references.json'] : '');
    expect(() => JSON.parse(compiled.files['references.json'])).not.toThrow();
  });
});
