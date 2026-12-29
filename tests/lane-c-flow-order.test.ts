// Lane C contracts: exact flow order, Q9 name, Q10 specifics, plain readback, beginner clarity cap.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { QUESTION_IDS } from '../src/v2/designEngine.ts';
import { V14_QUESTIONS, V14_QUESTION_IDS } from '../src/v14/v14Questions.ts';
import { clarityBudget, clarityGroupsFor, visibleClarityGroups } from '../src/v14/v14Clarity.tsx';

const root = join(import.meta.dirname, '..');
const source = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('Lane C: flow order and plain beginner copy', () => {
  it('has exactly 10 visible questions in the delta order', () => {
    expect([...V14_QUESTION_IDS]).toEqual(['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'name', 'specifics']);
    expect([...QUESTION_IDS]).toEqual([...V14_QUESTION_IDS]);
    expect(V14_QUESTIONS).toHaveLength(10);
    expect(V14_QUESTION_IDS[8]).toBe('name');
    expect(V14_QUESTION_IDS[9]).toBe('specifics');
    expect(V14_QUESTIONS[8]).toMatch(/name/i);
    expect(V14_QUESTIONS[9]).toMatch(/anything else specific/i);
  });

  it('question screens do not expose dump machinery or gate counts in beginner copy', () => {
    const app = source('src/v2/Slice2App.tsx');
    const questionSection = app.slice(app.indexOf("screen === 'question' && ("), app.indexOf("screen === 'readback' && ("));
    expect(questionSection).not.toMatch(/Evidence quote|Filled by dump|Rule:|dump-filled/i);
    expect(questionSection).not.toMatch(/gate|INFERENCE|denominator|slice|taxonomy/i);
    const readback = app.slice(app.indexOf("screen === 'readback' && ("), app.indexOf("screen === 'clarity' && ("));
    expect(readback).toContain('Here is what I heard');
    expect(readback).not.toMatch(/gates pass|Signal readback/);
  });

  it('name question supports typed, suggested and skipped working title', () => {
    const app = source('src/v2/Slice2App.tsx');
    const nameBlock = app.slice(app.indexOf('qIndex === 8 ?'), app.indexOf('qIndex === 9 ?'));
    expect(nameBlock).toContain('setAnswer(\'name\'');
    expect(nameBlock).toContain('suggested-accepted');
    expect(nameBlock).toContain('working-title');
    expect(nameBlock).toContain('projectNameFromIdea');
  });

  it('specifics is one open box first with collapsed sections under it and nothing after it', () => {
    const app = source('src/v2/Slice2App.tsx');
    const specificsBlock = app.slice(app.indexOf('qIndex === 9 ?'), app.indexOf(') : qIndex === 0 ?'));
    expect(specificsBlock).toContain('v14OtherSpecifics');
    expect(specificsBlock).toContain('V14SpecificsDetails');
    expect(specificsBlock.indexOf('v14-answer-other')).toBeLessThan(specificsBlock.indexOf('<V14SpecificsDetails'));
    expect(app.indexOf('qIndex === 9 ?')).toBeGreaterThan(app.indexOf('qIndex === 8 ?'));
  });

  it('beginner clarity board caps groups at the beginner budget with three choices per group', () => {
    const groups = clarityGroupsFor('a calm booking app for a barber shop', {
      idea: 'a calm booking app for a barber shop', who: 'people', features: 'book', look: 'calm', success: 'booked', not: 'no clutter', skill: 'Beginner', time: 'one day', name: '', specifics: '',
    } as never);
    expect(clarityBudget('Beginner')).toBe(6);
    expect(clarityBudget('Builder')).toBe(8);
    expect(groups.length).toBeGreaterThan(6);
    expect(visibleClarityGroups(groups, 'Beginner', false)).toHaveLength(6);
    expect(visibleClarityGroups(groups, 'Beginner', true)).toHaveLength(groups.length);
    const clarity = source('src/v14/v14Clarity.tsx');
    expect(clarity).toContain('visibleGroups.map');
    expect(clarity).toContain('group.choices.slice(0, 3)');
  });

  it('readback panel copy is plain English without provenance machinery words', () => {
    const readback = source('src/v14/v14Readback.tsx');
    expect(readback).toContain('Here is what I heard');
    expect(readback).toContain('What I assumed');
    expect(readback).not.toMatch(/Readback and assumptions|max three clarifying/);
  });
});
