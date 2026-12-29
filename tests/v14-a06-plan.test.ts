import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSpecText, streamDelta } from '../src/v14/v14Plan.ts';

const source = readFileSync(join(process.cwd(), 'src/v2/Slice2App.tsx'), 'utf8');

describe('V14-A06 plan screen', () => {
  it('has stream edit box, Write spec, Copy prompt, Export primary and collapsed Pro tweaks', () => {
    expect(source).toContain('data-testid="v14-plan"');
    expect(source).toContain('data-testid="v14-plan-stream-edit"');
    expect(source).toContain('data-testid="v14-plan-stream-delta"');
    expect(source).toContain('data-testid="v14-plan-write-spec"');
    expect(source).toContain('data-testid="v14-plan-copy-prompt"');
    expect(source).toContain('data-testid="v14-plan-export"');
    expect(source).toContain('data-testid="v14-plan-pro-tweaks"');
    expect(source).not.toMatch(/data-testid="v14-plan-pro-tweaks"[^>]*\sopen\b/);
  });

  it('computes a checked stream delta', () => {
    const delta = streamDelta('line one\nline two\n', 'line one\nline two changed\nline three\n');
    expect(delta.added).toBe(2);
    expect(delta.removed).toBe(1);
    expect(delta.changed).toBe(true);
    expect(streamDelta('same', 'same')).toMatchObject({ added: 0, removed: 0, changed: false });
  });

  it('builds an honest spec document', () => {
    const spec = buildSpecText({ title: 'Barber booking', idea: 'a calm booking app', prompt: 'FULL PROMPT', designMd: 'DESIGN', architectureMd: 'ARCH' });
    expect(spec).toContain('# VORTEX-SPEC: Barber booking');
    expect(spec).toContain('FULL PROMPT');
    expect(spec).toContain('DESIGN');
    expect(spec).toContain('ARCH');
  });
});
