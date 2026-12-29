import { QUESTIONS, SECTION_SPECIFICS, TIME_OPTIONS, type SectionKey } from '../v13/core.ts';

export const V14_QUESTION_IDS = ['idea', 'who', 'features', 'look', 'success', 'not', 'skill', 'time', 'specifics'] as const;
export type V14QuestionId = (typeof V14_QUESTION_IDS)[number];
export type V14SectionKey = SectionKey;

/** The exact nine V14 questions, in the exact wording and order from the V14 spec. */
export const V14_QUESTIONS = QUESTIONS;

export const V14_QUESTION_HINTS = [
  'One or two sentences is enough.',
  'A person or a group. Plain words.',
  'List the actions that matter most.',
  'Colours, fonts, sites, moods. Dump anything, links, examples.',
  'What done looks like for you.',
  'Bans and things it must never become.',
  'Pick one. Any answer works.',
  'Pick one. Any answer works.',
  'Open a section below to add details. Blank is fine.',
] as const;

export const V14_SECTION_BY_QUESTION: Partial<Record<V14QuestionId, V14SectionKey>> = {
  idea: 'build',
  who: 'who',
  features: 'features',
  look: 'look',
  success: 'success',
  not: 'not',
};

export const V14_SECTION_ORDER: V14SectionKey[] = ['build', 'who', 'features', 'look', 'success', 'not'];

export { SECTION_SPECIFICS, TIME_OPTIONS };
export type { SectionKey };
