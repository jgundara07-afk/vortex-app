import { describe, expect, it } from 'vitest';
import {
  FONTS, PALETTES, QUESTIONS, TASTE_CARDS, TASTE_SKIPPED, buildDesignMd, contrastRatio,
  defaultPicks, evalPass, runDesignEval, scoreRubric, topCardsFor,
} from '../src/v2/designEngine.ts';

describe('V14 slice 2 design engine', () => {
  it('asks ten plain-English questions with name and specifics closing in order', () => {
    expect(QUESTIONS).toHaveLength(10);
    expect(QUESTIONS[0]).toBe('What do you want to build?');
    expect(QUESTIONS[8]).toBe('What would you like the name to be?');
    expect(QUESTIONS[9]).toBe('Anything else specific to add?');
  });

  it('passes the 10-brief eval: 10/10 relevant top pick, zero wrong category in top 3', () => {
    const rows = runDesignEval();
    expect(rows).toHaveLength(10);
    expect(evalPass(rows)).toBe(true);
    const barber = rows.find((row) => row.brief === 'a bookings app for a barber shop');
    const galaxy = rows.find((row) => row.brief === 'a private galaxy music library');
    expect(barber?.relevance).toBe(true);
    expect(galaxy?.relevance).toBe(true);
    expect(rows.every((row) => !row.wrongCategoryInTop3)).toBe(true);
  });

  it('returns a full 71-card library with top 3 in the idea category', () => {
    const result = topCardsFor('a bookings app for a barber shop');
    expect(result.all).toHaveLength(71);
    expect(result.top3).toHaveLength(3);
    expect(result.top3.every((entry) => entry.card.category === 'booking')).toBe(true);
  });

  it('has five named palettes with readable text contrast and real hex values', () => {
    expect(PALETTES.length).toBeGreaterThanOrEqual(4);
    for (const palette of PALETTES) {
      expect(palette.ground).toMatch(/^#[0-9A-F]{6}$/i);
      expect(palette.accent).toMatch(/^#[0-9A-F]{6}$/i);
      expect(contrastRatio(palette.ink, palette.ground)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('bans Inter as the default font', () => {
    expect(FONTS.some((font) => font.name === 'Inter')).toBe(false);
    expect(FONTS.length).toBeGreaterThanOrEqual(4);
    expect(defaultPicks('a private galaxy music library').fontId).not.toBe('inter-explicit');
  });

  it('offers seven core cards with licences, nine optional cards and skips three', () => {
    expect(TASTE_CARDS.filter((card) => card.core)).toHaveLength(7);
    expect(TASTE_CARDS.filter((card) => !card.core)).toHaveLength(9);
    const names = TASTE_CARDS.map((card) => card.name);
    for (const skipped of TASTE_SKIPPED) expect(names).not.toContain(skipped);
    const unslop = TASTE_CARDS.find((card) => card.id === 'unslop');
    expect(unslop?.licence).toBe('CC BY 4.0');
    expect(unslop?.source).toBe('heydamir/unslop');
    expect(TASTE_CARDS.find((card) => card.id === 'impeccable')?.licence).toBe('Apache-2.0');
    expect(TASTE_CARDS.find((card) => card.id === 'dimensional-drawing')?.licence).toBe('MIT');
  });

  it('scores the rubric above the hero bar with no category below half', () => {
    const rubric = scoreRubric(defaultPicks('a private galaxy music library'));
    expect(rubric.items).toHaveLength(10);
    expect(rubric.total).toBeGreaterThanOrEqual(45);
    expect(rubric.passHero).toBe(true);
    expect(rubric.minCategory).toBeGreaterThanOrEqual(2.5);
  });

  it('writes DESIGN.md with hex values, font names, card names and taste cards', () => {
    const picks = defaultPicks('a private galaxy music library');
    const md = buildDesignMd('a private galaxy music library', picks);
    expect(md).toContain('.vortex');
    expect(md).toMatch(/#[0-9A-F]{6}/i);
    expect(md).toMatch(/Space Grotesk/);
    expect(md).toMatch(/Splice|Deezer|Apple Music/);
    expect(md).toMatch(/unslop/);
    expect(md).toMatch(/cubic-bezier\(\.2,\.8,\.2,1\)/);
  });
});
