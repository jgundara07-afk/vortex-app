import { describe, expect, it } from 'vitest';
import { ANSWER_DEFAULTS, TASTE_CARDS, buildDesignMd, defaultPicks, scoreRubric, type DesignPicks } from '../src/v2/designEngine.ts';
import { buildPromptText } from '../desktop/electron/build-core.mjs';
import { readbackSentence } from '../src/v2/Slice2App.tsx';

const galaxy = () => defaultPicks('a private galaxy music library');
const withTaste = (picks: DesignPicks, ids: string[]) => ({ ...picks, tasteIds: ids });

describe('slice 8 final acceptance: the plan score reacts to the plan', () => {
  it('default plans stay at 47/50 and pass the hero bar', () => {
    const rubric = scoreRubric(galaxy());
    expect(rubric.items).toHaveLength(10);
    expect(rubric.total).toBe(47);
    expect(rubric.passHero).toBe(true);
    expect(rubric.minCategory).toBeGreaterThanOrEqual(2.5);
    const barber = scoreRubric(defaultPicks('a barber booking app for a small local shop'));
    expect(barber.total).toBe(47);
    const paper = scoreRubric(defaultPicks('a bright paper-and-ink barber booking app', 'Paper and teal stamp, Archivo text'));
    expect(paper.total).toBe(47);
  });

  it('turning taste cards off lowers the score instead of leaving it at 47', () => {
    const base = galaxy();
    expect(base.tasteIds).toEqual(['unslop', 'impeccable', 'dimensional-drawing']);
    const noImpeccable = scoreRubric(withTaste(base, ['unslop', 'dimensional-drawing']));
    expect(noImpeccable.total).toBeLessThan(47);
    const noUnslop = scoreRubric(withTaste(base, ['impeccable', 'dimensional-drawing']));
    expect(noUnslop.total).toBeLessThan(47);
    const noDepth = scoreRubric(withTaste(base, ['unslop', 'impeccable']));
    expect(noDepth.total).toBe(46);
    const none = scoreRubric(withTaste(base, []));
    expect(none.total).toBeLessThanOrEqual(42);
    expect(none.passHero).toBe(false);
    expect(none.passNormal).toBe(false);
  });

  it('adding a parts or colour-mixing card, or a star-depth layer, raises the score', () => {
    const base = galaxy();
    expect(scoreRubric(withTaste(base, [...base.tasteIds, 'shadcn-ui'])).total).toBe(48);
    expect(scoreRubric(withTaste(base, [...base.tasteIds, 'spectral-js'])).total).toBe(48);
    const star = scoreRubric({ ...base, materialId: 'star-depth' });
    expect(star.total).toBe(48);
    expect(star.items.find((item) => item.label === 'Background layer')?.score).toBe(5);
    expect(star.passHero).toBe(true);
  });

  it('score and evidence come from the picks: material, font, contrast and grid', () => {
    const base = galaxy();
    const paperPicks = { ...base, paletteId: 'paper-ink', fontId: 'archivo', materialId: 'paper-ledger' };
    const rubric = scoreRubric(paperPicks);
    expect(rubric.items.find((item) => item.label === 'Type character')?.evidence).toContain('Archivo');
    expect(rubric.items.find((item) => item.label === 'Material depth')?.evidence).toContain('Paper ledger');
    expect(rubric.items.find((item) => item.label === 'Alignment')?.evidence).toContain('Left column');
    expect(rubric.items.every((item) => item.score >= 0 && item.score <= 5)).toBe(true);
    expect(rubric.total).toBe(47);
  });

  it('evidence does not claim a finished screen and stays within the 0 to 50 range', () => {
    for (const card of TASTE_CARDS) {
      const base = galaxy();
      const rubric = scoreRubric({ ...base, tasteIds: [...base.tasteIds, card.id] });
      expect(rubric.total).toBeGreaterThanOrEqual(0);
      expect(rubric.total).toBeLessThanOrEqual(50);
      const all = rubric.items.map((item) => item.evidence).join(' ');
      expect(all).not.toMatch(/is rendered|every screen shows|works end to end/);
      expect(all).toMatch(/build|plan/);
    }
  });

  it('an explicit warm, cream or amber ask gets Warm Ledger, even when the idea says daylight or bright', () => {
    const picks = defaultPicks('a bright white daylight recipe box for a small bakery', 'White ground, warm cream paper, amber accent, Fraunces headings. Light only, no dark, no purple.');
    expect(picks.paletteId).toBe('warm-ledger');
    expect(picks.fontId).toBe('fraunces');
    expect(picks.materialId).toBe('paper-ledger');
    expect(picks.paletteId).not.toBe('galaxy-night');
    // A teal stamp ask still gets Paper and Ink.
    expect(defaultPicks('a bright paper-and-ink booking app for a small hair salon', 'Bright daylight paper, warm white ground, teal stamp, Archivo text. No dark.').paletteId).toBe('paper-ink');
  });

  it('the readback sentence reads plainly with typed answers in any case', () => {
    const line = readbackSentence({ build: 'a todo app', who: 'you first', features: 'do the main job well', look: 'something calm and clear', done: 'the main task works end to end' });
    expect(line).toBe('You want to build a todo app for you first. Must do: do the main job well. Look and feel: something calm and clear. Done when: the main task works end to end.');
    const typed = readbackSentence({ build: 'Galaxy Music Library: add lossless files', who: 'Me and other collectors', features: 'Import lossless files, flag fake lossless files', look: 'Dark calm galaxy', done: 'A fake lossless file is flagged' });
    expect(typed).toContain('Must do: Import lossless files, flag fake lossless files.');
    expect(typed).toContain('Look and feel: Dark calm galaxy.');
    expect(typed).toContain('Done when: A fake lossless file is flagged.');
    expect(typed).not.toMatch(/It should [A-Z]|feel like [A-Z]|Done means [A-Z]/);
  });

  it('blank answers print the same defaults in DESIGN.md as in the readback, never "Not set yet"', () => {
    const md = buildDesignMd('a todo app', defaultPicks('a todo app'), { idea: 'a todo app', who: '', features: '', look: '', success: '', not: '', skill: 'Beginner', time: 'one weekend', specifics: '' });
    expect(md).not.toContain('Not set yet');
    expect(md).not.toContain('Not sure');
    expect(md).toContain('you first');
    expect(md).toMatch(/main things it should do\? do the main job well/);
    expect(md).toMatch(/look and feel like\? something calm and clear/);
    expect(md).toMatch(/would make this successful\? the main task works end to end/);
    expect(md).toMatch(/absolutely not be\? no filler/);
    expect(md).toMatch(/What would you like the name to be\?/);
    expect(md).toMatch(/Anything else specific to add\? Nothing else\./);
    expect(ANSWER_DEFAULTS.features).toBe('do the main job well');
  });
});

describe('slice 8 final acceptance: blank answers print the readback defaults in the prompt', () => {
  const ctx = (answers: Record<string, string>) => ({
    idea: 'a barber booking app for a small local shop',
    answers,
    readback: 'You want to build a barber booking app for a small local shop for you first. It should do the main job well. You want it to feel like something calm and clear. Done means the main task works end to end.',
    designMd: '# Vortex design',
    clarity: { clear: 'Build a barber booking app.', vague: 'a calm dark interface with one accent', missing: 'the main task works end to end and data survives a restart' },
    plan: 'Build the first working screen for a barber booking app for a small local shop.',
    selectedTaste: [],
    rubric: { total: 47, items: [] },
  });

  it('no "Not sure" and the same defaults as the readback', () => {
    const prompt = buildPromptText(ctx({ idea: 'a barber booking app for a small local shop', who: '', features: '', look: '', success: '', not: '', skill: 'Beginner', time: 'one weekend', specifics: '' }));
    expect(prompt).not.toContain('Not sure');
    expect(prompt).toContain('- Who is it for? you first');
    expect(prompt).toContain('- What are the main things it should do? do the main job well');
    expect(prompt).toContain('- Look and feel: something calm and clear');
    expect(prompt).toContain('- Done means: the main task works end to end');
    expect(prompt).toContain('- Never: no filler');
    expect(prompt).toContain('- Skill: Beginner');
    expect(prompt).toContain('- Time: one weekend');
    expect(prompt).not.toContain('- Optional specifics:');
    expect(prompt).toContain('- Specifics transformed: 0 typed items; raw dump not echoed.');
  });

  it('real answers are kept as written', () => {
    const prompt = buildPromptText(ctx({ idea: 'a private galaxy music library', who: 'Me first', features: 'Import local audio, make playlists', look: 'Dark calm galaxy', success: 'Ten albums round-trip', not: 'No ads', skill: 'Builder', time: 'one day', specifics: 'Windows desktop first.' }));
    expect(prompt).toContain('- Who is it for? Me first');
    expect(prompt).toContain('- Look and feel: Dark calm galaxy');
    expect(prompt).not.toContain('- Optional specifics:');
    expect(prompt).toContain('Windows desktop first');
    expect(prompt).toContain('source: specifics-dump');
    expect(prompt).toMatch(/- Specifics transformed \(1 typed item, 0 parked assumptions; raw dump not echoed\):/);
  });
});
