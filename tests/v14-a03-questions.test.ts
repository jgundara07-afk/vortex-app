import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QUESTIONS as V13_QUESTIONS, SECTION_SPECIFICS, TIME_OPTIONS } from '../src/v13/core.ts';
import { V14_QUESTIONS, V14_QUESTION_IDS, V14_QUESTION_HINTS, V14_SECTION_BY_QUESTION } from '../src/v14/v14Questions.ts';
import V14SpecificsDetails from '../src/v14/V14SpecificsDetails.tsx';

describe('V14-A03 exact nine questions', () => {
  it('uses the exact nine V13 question strings in order with no name or adaptive 10th question', () => {
    expect(V14_QUESTIONS).toEqual(V13_QUESTIONS);
    expect(V14_QUESTIONS).toHaveLength(9);
    expect(V14_QUESTION_IDS).toEqual(['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'specifics']);
    expect(V14_QUESTION_IDS).not.toContain('name');
    expect(V14_QUESTIONS[8]).toBe('Optional specifics, collapsed inside their sections, not at the bottom.');
    expect(V14_QUESTION_HINTS).toHaveLength(9);
    expect(TIME_OPTIONS).toEqual(['one day', 'one weekend', 'one week', 'no rush']);
  });

  it('maps the first six questions to their collapsed specifics sections and hints', () => {
    expect(Object.keys(V14_SECTION_BY_QUESTION)).toEqual(['idea', 'who', 'features', 'look', 'success', 'not']);
    expect(V14_SECTION_BY_QUESTION.look).toBe('look');
    expect(SECTION_SPECIFICS.look.hint).toContain('Links and examples');
    expect(V14_SECTION_BY_QUESTION.skill).toBeUndefined();
    expect(V14_SECTION_BY_QUESTION.time).toBeUndefined();
  });

  it('renders collapsed specifics details by default and keeps values editable', () => {
    const html = renderToStaticMarkup(
      createElement(V14SpecificsDetails, {
        value: { look: 'calm galaxy, no neon' },
        onChange: () => undefined,
        sections: ['look'],
      }),
    );
    expect(html).toContain('<details');
    expect(html).not.toMatch(/<details[^>]*\bopen\b/);
    expect(html).toContain('Look');
    expect(html).toContain('Links and examples');
    expect(html).toContain('calm galaxy, no neon');
    expect(html).toContain('aria-label="Look specifics"');
  });

  it('browser question flow uses the exact nine-question source and collapsed details', () => {
    const app = readFileSync('src/v2/Slice2App.tsx', 'utf8');
    expect(app).toContain("from '../v14/v14Questions.ts'");
    expect(app).toContain('V14_QUESTION_IDS');
    expect(app).toContain('V14_QUESTIONS[qIndex]');
    expect(app).toContain('V14SpecificsDetails');
    expect(app).toContain('data-testid="v14-question"');
    expect(app).not.toContain('qIndex === 8 ? (\n                  <div className="s2-name-question"');
  });
});
