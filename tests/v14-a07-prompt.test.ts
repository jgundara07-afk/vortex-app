import { describe, expect, it } from 'vitest';
import { ANTI_SLOP, QUESTIONS, answersFromIdea, compileV13, lintPrompt } from '../src/v13/core.ts';

describe('V14 acceptance A07: full uncompressed prompt', () => {
  it('compiles the Galaxy brief into PRD plus developer prompt with tokens, layout, references, anti-slop and linter pass count', () => {
    const answers = answersFromIdea('private galaxy music library', {
      who: 'Me first: someone who owns local music files and wants a calm library on a Windows desktop.',
      features: 'Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.',
      look: 'Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.',
      success: 'I can import ten albums, make a playlist, play a track, and restart the app without losing anything.',
      not: 'No ads, no tracking, no piracy, no login wall.',
      skill: 'Beginner',
      time: 'one day',
    });
    const compiled = compileV13(answers, { tool: 'opencode' });
    const prompt = compiled.promptMarkdown;

    // Exact 9-question wording and order lives in the shared engine.
    expect(QUESTIONS).toHaveLength(9);
    expect(QUESTIONS[0]).toBe('What do you want to build?');
    expect(QUESTIONS[3]).toBe('What should it look and feel like? Dump anything, links, colors, vibes, examples.');
    expect(QUESTIONS[8]).toBe('Optional specifics, collapsed inside their sections, not at the bottom.');

    // Prompt is full and uncompressed: PRD + developer prompt, tokens, layout numbers and references.
    expect(prompt.length).toBeGreaterThan(12000);
    expect(compiled.wordCount).toBeGreaterThan(2000);
    expect(prompt).toContain('## PRD');
    expect(prompt).toContain('## Developer Prompt');
    expect(prompt).toContain('### Anti-slop block');
    expect(prompt).toContain(ANTI_SLOP);
    expect(prompt).toContain('Reference first, named source, adapt not clone identity or logos.');
    expect(prompt).toMatch(/#[0-9A-Fa-f]{6}/);
    expect(prompt).toMatch(/Sidebar \d+px/);
    expect(prompt).toMatch(/Breakpoints: 375, 768, 1440px/);
    expect(prompt).toMatch(/public\/library\//);
    expect(prompt).toContain('npm install');
    expect(prompt).toContain('npm test');
    expect(prompt).toContain('expect exit code 0');

    // Linter result is reported honestly, and the report includes its pass count and word count fields.
    const lint = lintPrompt(prompt);
    expect(lint.total).toBeGreaterThanOrEqual(10);
    expect(compiled.lint.total).toBe(lint.total);
    expect(compiled.lint.passed).toBe(lint.passed);
    expect(compiled.lint.failed).toEqual(expect.any(Array));
    expect(Number.isInteger(compiled.wordCount)).toBe(true);

    // Acceptance commands and checks are written into the prompt.
    expect(compiled.acceptance.length).toBeGreaterThanOrEqual(6);
    expect(prompt).toContain('### Acceptance tests');
  });
});
