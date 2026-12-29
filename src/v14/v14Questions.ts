import { QUESTION_IDS } from '../v2/designEngine.ts';
import { SECTION_SPECIFICS, TIME_OPTIONS, type SectionKey } from '../v13/core.ts';

/** The exact ten visible questions, in order. Name is Q9, anything-else-specific is Q10 and last. */
export const V14_QUESTION_IDS = QUESTION_IDS;
export type V14QuestionId = (typeof V14_QUESTION_IDS)[number];
export type V14SectionKey = SectionKey;

export const V14_QUESTIONS = [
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
] as const;

export const V14_QUESTION_HINTS = [
  'One or two sentences is enough.',
  'A person or a group. Plain words.',
  'List the actions that matter most.',
  'Colours, fonts, sites, moods. Dump anything, links, examples.',
  'What done looks like for you.',
  'Bans and things it must never become.',
  'Pick one. Any answer works.',
  'Pick one. Any answer works.',
  'Type a name, use the suggestion, or skip for a working title.',
  'One box for anything else. Open a section below only if you want to add detail.',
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
