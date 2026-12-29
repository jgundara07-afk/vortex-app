// V14-A03 questions (live-verdict redesign): ten visible questions in exact order, name Q9, specifics Q10 and last.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SECTION_SPECIFICS, TIME_OPTIONS } from '../src/v13/core.ts';
import { V14_QUESTIONS, V14_QUESTION_IDS, V14_QUESTION_HINTS, V14_SECTION_BY_QUESTION } from '../src/v14/v14Questions.ts';
import V14SpecificsDetails from '../src/v14/V14SpecificsDetails.tsx';

describe('V14-A03 exact ten questions in order', () => {
  it('uses the ten delta questions with name Q9 and anything-else-specific Q10 last', () => {
    expect(V14_QUESTION_IDS).toEqual(['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'name', 'specifics']);
    expect(V14_QUESTIONS).toHaveLength(10);
    expect(V14_QUESTIONS).toEqual([
      'What do you want to build?',
      'Who is it for?',
      'What are the main things it should do?',
      'What should it look and feel like?',
      'What would make this successful?',
      'What should this absolutely not be?',
      'How technical are you?',
      'How much time do you want to spend building?',
      'What would you like the name to be?',
      'Anything else specific to add?',
    ]);
    expect(V14_QUESTION_HINTS).toHaveLength(10);
    expect(TIME_OPTIONS).toEqual(['one day', 'one weekend', 'one week', 'no rush']);
  });

  it('maps the first six questions to their collapsed specifics sections and hints', () => {
    expect(Object.keys(V14_SECTION_BY_QUESTION)).toEqual(['idea', 'who', 'features', 'look', 'success', 'not']);
    expect(V14_SECTION_BY_QUESTION.look).toBe('look');
    expect(SECTION_SPECIFICS.look.hint).toContain('Links and examples');
    expect(V14_SECTION_BY_QUESTION.skill).toBeUndefined();
    expect(V14_SECTION_BY_QUESTION.time).toBeUndefined();
    expect(V14_SECTION_BY_QUESTION.name).toBeUndefined();
    expect(V14_SECTION_BY_QUESTION.specifics).toBeUndefined();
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

  it('browser question flow renders name at index 8, specifics at index 9 and nothing after specifics', () => {
    const app = readFileSync('src/v2/Slice2App.tsx', 'utf8');
    expect(app).toContain("from '../v14/v14Questions.ts'");
    expect(app).toContain('V14_QUESTION_IDS');
    expect(app).toContain('V14_QUESTIONS[qIndex]');
    expect(app).toContain('V14SpecificsDetails');
    expect(app).toContain('data-testid="v14-question"');
    expect(app).toContain('data-testid="v14-question-name"');
    expect(app).toContain('data-testid="v14-question-specifics"');
    expect(app).not.toContain('Filled by dump, not asked again');
    expect(app).not.toContain('Evidence quote');
    expect(app).not.toContain('gates pass now');
    const nameIndex = app.indexOf('qIndex === 8 ?');
    const specificsIndex = app.indexOf('qIndex === 9 ?');
    expect(nameIndex).toBeGreaterThan(0);
    expect(specificsIndex).toBeGreaterThan(nameIndex);
    const specificsBlock = app.slice(specificsIndex, app.indexOf(') : qIndex === 0 ?', specificsIndex));
    expect(specificsBlock).toContain('id="v14-answer-other"');
    expect(specificsBlock.indexOf('V14SpecificsDetails')).toBeGreaterThan(specificsBlock.indexOf('id="v14-answer-other"'));
  });

  it('idea typed on the idea screen prefills Q1 and all ten questions still show in order', () => {
    const app = readFileSync('src/v2/Slice2App.tsx', 'utf8');
    // Repair row 9: all ten questions must be visible in order, so start on Q1 with the prefilled value.
    expect(app).toContain('Exact ten questions: always start on the idea question');
    expect(app).toMatch(/setQIndex\(0\);/);
    expect(app).toContain('Exact ten questions in order: never skip a question');
  });
});
