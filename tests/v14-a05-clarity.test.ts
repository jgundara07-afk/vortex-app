import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { defaultPicks, SAMPLE_ANSWERS } from '../src/v2/designEngine.ts';
import {
  CLARITY_GROUP_ORDER,
  ClarityBoardV14,
  clarityBudget,
  clarityGroupsFor,
  defaultSelections,
  visibleClarityGroups,
} from '../src/v14/v14Clarity.tsx';

const ROOT = join(import.meta.dirname, '..');
const IDEA = 'a calm booking app for a barber shop';

describe('V14-A05 clarity board: groups, budgets, actions and reference image grid', () => {
  it('uses named budgets and shows a maximum of 3 choices per group', () => {
    expect(clarityBudget('Beginner')).toBe(6);
    expect(clarityBudget('Builder')).toBe(8);
    expect(clarityBudget('Pro')).toBe(9);
    const groups = clarityGroupsFor(IDEA, { ...SAMPLE_ANSWERS, idea: IDEA });
    expect(groups.map((group) => group.id)).toEqual(CLARITY_GROUP_ORDER);
    expect(visibleClarityGroups(groups, 'Beginner', false)).toHaveLength(6);
    expect(visibleClarityGroups(groups, 'Builder', false)).toHaveLength(8);
    expect(visibleClarityGroups(groups, 'Pro', false)).toHaveLength(9);
    expect(visibleClarityGroups(groups, 'Beginner', true)).toHaveLength(9);
    const html = renderToStaticMarkup(createElement(ClarityBoardV14, {
      answers: { ...SAMPLE_ANSWERS, idea: IDEA, skill: 'Beginner' },
      idea: IDEA,
      picks: defaultPicks(IDEA),
    }));
    expect((html.match(/data-testid="v14-clarity-group"/g) ?? []).length).toBe(6);
    expect((html.match(/data-testid="v14-clarity-choice"/g) ?? []).length).toBe(6 * 3);
    expect(html).toContain('See all 9 groups');
    expect(html).toContain('Accept all');
    expect(html).toContain('Skip all');
    expect(html).toContain('data-testid="v14-clarity-change"');
  });

  it('shows selected groups collapsed and unclear groups expanded', () => {
    const base = { ...SAMPLE_ANSWERS, idea: IDEA, look: 'Warm paper barber shop', skill: 'Builder' };
    const groups = clarityGroupsFor(IDEA, base);
    expect(groups.find((group) => group.id === 'look')?.unclear).toBe(false);
    expect(defaultSelections(groups, defaultPicks(IDEA)).look).toBeTruthy();
    const folded = renderToStaticMarkup(createElement(ClarityBoardV14, { answers: base, idea: IDEA, picks: defaultPicks(IDEA) }));
    const unclear = renderToStaticMarkup(createElement(ClarityBoardV14, { answers: { ...base, look: '' }, idea: IDEA, picks: defaultPicks(IDEA) }));
    const lookTag = (html: string) => html.match(/<details[^>]*data-group="look"[^>]*>/)?.[0] ?? '';
    expect(lookTag(folded)).not.toContain(' open=""');
    expect(lookTag(unclear)).toContain(' open=""');
  });

  it('renders the reference image grid, font specimens, palette on surface and material recipe', () => {
    const html = renderToStaticMarkup(createElement(ClarityBoardV14, {
      answers: { ...SAMPLE_ANSWERS, idea: IDEA, skill: 'Pro' },
      idea: IDEA,
      picks: defaultPicks(IDEA),
    }));
    expect(html).toContain('data-testid="v14-clarity-board"');
    expect(html).toContain('data-testid="v14-clarity-references"');
    expect(html).toMatch(/<img[^>]+src="\/library\/[^"]+"[^>]+alt="[^"]+ reference preview"/);
    expect(html).toContain('s2-clarity-font');
    expect(html).toContain('s2-clarity-palette');
    expect(html).toMatch(/data-recipe="Surface #/);
  });

  it('is wired as a real clarity screen, not an alias to readback', () => {
    const app = readFileSync(join(ROOT, 'src/v2/Slice2App.tsx'), 'utf8');
    expect(app).toContain('ClarityBoardV14');
    expect(app).toContain("screen === 'clarity'");
    expect(app).not.toMatch(/const ALIASES[^\n]*clarity: 'readback'/);
  });
});
