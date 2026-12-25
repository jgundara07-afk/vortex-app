import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import { compileV2 } from '../../src/v2/compileV2.ts';
import { inferLocal, sessionFromInfer } from '../../src/v2/infer.ts';
import { fixSessionForRule, lintPrompt } from '../../src/v2/lint.ts';
import { rankLibrary } from '../../src/v2/rank.ts';
import {
  addTasteLine,
  emptyTasteProfile,
  formatTasteMarkdown,
  normalizeTasteProfile,
  parseTasteMarkdown,
  removeTasteLine,
  seedTasteProfile,
  tasteAcceptanceLines,
  tasteCardMatch,
  tasteOfferLine,
  tasteStackLine,
  tasteToneLine,
  TASTE_LIMIT,
} from '../../src/v2/taste.ts';
import { addTaste, loadTaste, removeTaste, tasteFilePath } from '../../src/v2/tasteStore.ts';

const BARBER = EXAMPLES[0].text;
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';

describe('v7 taste memory: local .vortex/taste.md', () => {
  it('seeds plain Markdown with one line per preference and a source on each line', () => {
    const profile = seedTasteProfile();
    expect(profile.lines.length).toBe(10);
    expect(profile.lines.every((line) => line.source === 'seed')).toBe(true);
    expect(profile.lines.some((line) => /Dark interfaces only/.test(line.text))).toBe(true);
    expect(profile.lines.some((line) => /Simple English, short sentences, active voice/.test(line.text))).toBe(true);
    expect(profile.lines.some((line) => /React, Vite or Next/.test(line.text))).toBe(true);
    const markdown = formatTasteMarkdown(profile);
    expect(markdown.startsWith('# Taste profile')).toBe(true);
    expect(markdown).not.toContain('\u2014');
    expect(markdown).not.toContain('http');
    const lines = markdown.split('\n').filter((line) => line.includes('(seed)'));
    expect(lines.length).toBe(10);
    const parsed = parseTasteMarkdown(markdown);
    expect(parsed.lines).toEqual(profile.lines);
    expect(normalizeTasteProfile(parsed)).toEqual(parsed);
  });

  it('seeds a missing file, saves adds with the date source, removes lines and caps at 40', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vortex-taste-test-'));
    const file = tasteFilePath(dir);
    try {
      const loaded = loadTaste(file);
      expect(loaded.lines.length).toBe(10);
      const text = readFileSync(file, 'utf8');
      expect(text).toContain('(seed)');
      expect(text).toContain('Dark interfaces only.');
      expect(text.split('\n').filter((line) => line.includes('(seed)')).length).toBe(10);

      const added = addTaste('Use square corners on cards.', 'you told me on 2026-12-25', file);
      expect(added.added).toBe(true);
      expect(added.profile.lines[added.profile.lines.length - 1].source).toBe('you told me on 2026-12-25');
      const afterAdd = readFileSync(file, 'utf8');
      expect(afterAdd).toContain('Use square corners on cards. (you told me on 2026-12-25)');
      expect(loadTaste(file).lines.length).toBe(11);

      const duplicate = addTaste('use square corners on cards.', 'you told me on 2026-12-25', file);
      expect(duplicate.added).toBe(false);
      expect(duplicate.reason).toBe('duplicate');

      const removed = removeTaste(10, file);
      expect(removed.removed).toBe(true);
      expect(readFileSync(file, 'utf8')).not.toContain('Use square corners on cards.');
      expect(loadTaste(file).lines.length).toBe(10);

      let capped = seedTasteProfile();
      const seedCount = capped.lines.length;
      for (let i = 0; i < TASTE_LIMIT - seedCount; i += 1) {
        capped = addTasteLine(capped, `Extra taste line number ${i + 1}.`).profile;
      }
      expect(capped.lines.length).toBe(TASTE_LIMIT);
      const full = addTasteLine(capped, 'One line too many.');
      expect(full.added).toBe(false);
      expect(full.reason).toBe('full');
      expect(full.full).toBe(true);
      expect(full.profile.lines.length).toBe(TASTE_LIMIT);
      expect(removeTasteLine(capped, 0)).toMatchObject({ removed: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('offers a taste line only for tone, style or constraint edits and never adds silently', () => {
    expect(tasteOfferLine('users', 'Barbers', 'Barbers who want a calm tone')).toBe('Barbers who want a calm tone');
    expect(tasteOfferLine('goal', 'Book a cut', 'Book a cut with no accounts and no gradients')).toBe(
      'Book a cut with no accounts and no gradients',
    );
    expect(tasteOfferLine('users', 'Barbers', 'Small shop owners')).toBe('');
    expect(tasteOfferLine('name', 'Barber', 'Barber Calm')).toBe('');
    expect(tasteOfferLine('goal', 'Book a cut', 'Book a cut')).toBe('');
  });
});

describe('v7 taste memory: ranking, compiled defaults and linter', () => {
  it('adds taste fit to card ranking and puts cards that fit the profile first', () => {
    const local = inferLocal(BARBER);
    const plain = rankLibrary(BARBER, local.functions);
    const withTaste = rankLibrary(BARBER, local.functions, undefined, null, seedTasteProfile());
    const top = withTaste[0];
    expect(top.tasteReason.length).toBeGreaterThan(0);
    expect(top.reasons[0]).toBe(top.tasteReason);
    const match = tasteCardMatch(top.card, seedTasteProfile());
    expect(match.reason).toBe(top.tasteReason);
    const darkLuma = (hex: string) => {
      const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
      return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
    };
    expect(darkLuma(top.card.tokens.ground)).toBeLessThan(90);
    expect(plain[0].card.id).not.toBe(top.card.id);

    // Removing the dark line removes the strong dark preference from the same profile.
    const withoutDark = { lines: seedTasteProfile().lines.filter((line) => !/dark interfaces/i.test(line.text)) };
    const lightTop = rankLibrary(BARBER, local.functions, undefined, null, withoutDark);
    expect(lightTop[0].tasteReason).not.toContain('dark ground');
    expect(top.score).toBeGreaterThan(lightTop[0].score - 100);

    const music = rankLibrary(MUSIC, inferLocal(MUSIC).functions, undefined, null, seedTasteProfile());
    expect(music[0].card.category).toBe('music');
    expect(music[0].tasteReason).toContain('fits your taste');
  });

  it('starts screen 3 defaults from the profile: stack line, tone and acceptance checks', () => {
    const session = sessionFromInfer(BARBER, inferLocal(BARBER));
    const profile = seedTasteProfile();
    expect(tasteStackLine(profile)).toContain('React, Vite or Next');
    expect(tasteToneLine(profile)).toBe('Simple English, short sentences, active voice.');
    expect(tasteAcceptanceLines(profile)).toContain('No emoji in UI copy.');
    expect(tasteAcceptanceLines(profile)).toContain('No em dashes in copy.');
    expect(tasteAcceptanceLines(profile)).toContain('No fake metrics or invented numbers.');

    const withTaste = compileV2(session, 4, profile);
    expect(withTaste.prompt).toContain('- Stack taste: Builds with React, Vite or Next, Tailwind, shadcn/ui and Motion.');
    expect(withTaste.prompt).toContain('- Tone: Simple English, short sentences, active voice.');
    expect(withTaste.prompt).toContain('- [ ] Taste: No emoji in UI copy.');
    expect(withTaste.prompt).toContain('- [ ] Taste: No fake metrics or invented numbers.');
    expect(withTaste.lintChecks).toBe(13);
    expect(withTaste.lintPassed).toBe(13);

    const withoutTaste = compileV2(session, 4, emptyTasteProfile());
    expect(withoutTaste.prompt).not.toContain('- Stack taste:');
    expect(withoutTaste.prompt).not.toContain('- Tone:');
    expect(withoutTaste.prompt).not.toContain('- [ ] Taste:');
    expect(withoutTaste.prompt).not.toBe(withTaste.prompt);
    expect(withoutTaste.lintChecks).toBe(13);
  });

  it('flags emoji, em dashes and fake metrics by rule name', () => {
    const session = sessionFromInfer(BARBER, inferLocal(BARBER));
    const prompt = compileV2(session, 4, seedTasteProfile()).prompt;
    const check = (line: string) => lintPrompt(prompt.replace('## Assumptions', `${line}\n## Assumptions`), {});
    const emoji = check('- Play a track 🎵');
    expect(emoji.failed).toContain('no-emoji');
    expect(emoji.rules.find((rule) => rule.id === 'no-emoji')?.name).toBe('No emoji in UI copy');
    expect(emoji.rules.find((rule) => rule.id === 'no-emoji')?.pass).toBe(false);

    const dash = check('- Book a cut — fast.');
    expect(dash.failed).toContain('no-em-dash');
    expect(dash.rules.find((rule) => rule.id === 'no-em-dash')?.name).toBe('No em dashes');

    const metric = check('- Trusted by 10,000 happy users.');
    expect(metric.failed).toContain('no-fake-metrics');
    expect(metric.rules.find((rule) => rule.id === 'no-fake-metrics')?.name).toBe('No fake metrics');
    expect(metric.rules.find((rule) => rule.id === 'no-fake-metrics')?.pass).toBe(false);

    const clean = check('- Book a cut from a phone.');
    expect(clean.failed).not.toContain('no-emoji');
    expect(clean.failed).not.toContain('no-fake-metrics');
    expect(clean.failed).not.toContain('no-em-dash');

    const emojiSession = { ...session, brief: { ...session.brief, users: 'Barbers 🚀' } };
    const fixed = fixSessionForRule(emojiSession, 'no-emoji', {
      ground: '#0B0B10',
      surface: '#14141C',
      ink: '#F2F0EA',
      soft: '#A7A5AE',
      accent: '#7B2D8E',
      line: '#262633',
      radius: 4,
    });
    expect(fixed.changed).toBe(true);
    expect(fixed.session.brief.users).not.toContain('🚀');
  });
});
