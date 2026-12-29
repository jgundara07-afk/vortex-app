import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { defaultPicks, SAMPLE_ANSWERS, type Answers } from '../src/v2/designEngine.ts';
import {
  ReadbackV14Panel,
  V14_MAX_CLARIFY,
  clarifyQuestions,
  detectReadbackConflicts,
  v14ReadbackModel,
} from '../src/v14/v14Readback.tsx';

const ROOT = join(import.meta.dirname, '..');
const IDEA = 'a calm booking app for a barber shop';
const BOOKING: Answers = {
  ...SAMPLE_ANSWERS,
  idea: IDEA,
  who: 'Barber shop owner and clients',
  features: 'Online booking, calendar, open times',
  look: 'Warm paper barber shop',
  success: 'Book a chair and see open times',
  not: 'No ads, no login wall',
};

describe('V14-A04 readback: skipped look, conflicts, editable assumptions, clarify cap, re-rank and re-lint', () => {
  it('detects skipped look, conflicts and max three clarifying questions', () => {
    const picks = { ...defaultPicks(IDEA), paletteId: 'paper-ink' };
    const skipped: Answers = { ...SAMPLE_ANSWERS, idea: IDEA, look: '' };
    expect(v14ReadbackModel(IDEA, skipped, picks).skippedLook).toBe(true);
    expect(clarifyQuestions(skipped, []).length).toBeLessThanOrEqual(V14_MAX_CLARIFY);
    expect(clarifyQuestions(skipped, []).some((q) => /look/i.test(q))).toBe(true);

    const darkOnLight: Answers = { ...SAMPLE_ANSWERS, idea: IDEA, look: 'Dark night galaxy with neon', not: 'No purple' };
    const conflicts = detectReadbackConflicts(darkOnLight, picks);
    expect(conflicts.length).toBeGreaterThan(0);
    expect(conflicts.join(' ')).toMatch(/dark|light/i);
    expect(clarifyQuestions(darkOnLight, conflicts).length).toBeLessThanOrEqual(V14_MAX_CLARIFY);
  });

  it('editing an assumption changes ranking and prompt lint output', () => {
    const picks = defaultPicks(IDEA);
    const base = v14ReadbackModel(IDEA, BOOKING, picks);
    const edited = v14ReadbackModel(IDEA, BOOKING, picks, {
      platform: 'nice beautiful modern clean sleek private galaxy music library playlists tracks album covers player',
    });
    expect(base.ranking[0]?.category).toBe('booking');
    expect(edited.ranking[0]?.category).toBe('music');
    expect(edited.ranking.map((item) => item.id).join(',')).not.toBe(base.ranking.map((item) => item.id).join(','));
    expect(edited.lint.details.join(';')).not.toBe(base.lint.details.join(';'));
    expect(edited.lint.details.join(' ')).toMatch(/nice|beautiful|modern|clean/i);
    expect(edited.lint.pass).toBe(false);
    expect(edited.lint.checks).toBeGreaterThan(0);
  });

  it('renders the V14 readback test ids and clarification details', () => {
    const html = renderToStaticMarkup(createElement(ReadbackV14Panel, { answers: { ...BOOKING, look: 'Dark night galaxy with purple' }, idea: IDEA, picks: { ...defaultPicks(IDEA), paletteId: 'paper-ink' } }));
    for (const id of [
      'v14-readback', 'v14-readback-skipped-look', 'v14-readback-assumption', 'v14-readback-conflict',
      'v14-readback-clarify', 'v14-readback-rank', 'v14-readback-lint',
    ]) expect(html, id).toContain(`data-testid="${id}"`);
    expect(html).toContain('max 3');
  });

  it('is wired into the app readback screen and clarity is a real screen, not an alias', () => {
    const app = readFileSync(join(ROOT, 'src/v2/Slice2App.tsx'), 'utf8');
    expect(app).toContain('ReadbackV14Panel');
    expect(app).toContain('screen === \'readback\'');
    expect(app).toContain('screen === \'clarity\'');
    expect(app).not.toMatch(/const ALIASES[^\n]*clarity: 'readback'/);
  });
});
