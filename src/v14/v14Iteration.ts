export interface IterationHistoryEntry {
  number: number;
  label: string;
  status: 'kept' | 'sent-back' | 'undo';
}

export interface IterationState {
  dump: string;
  chips: string[];
  ask: string;
  history: IterationHistoryEntry[];
}

export interface DeltaCards {
  now: string[];
  next: string[];
  later: string[];
}

export const ITERATION_CHIPS = [
  'Keep the purple accent',
  'Bigger hero heading',
  'Calmer spacing',
  'Add search box',
  'Drop sample panel',
];

export const ITERATION_VISUAL_PICKS = ['Galaxy Night purple', 'Space Grotesk', 'Soft round cards'];

export function initialIterationState(): IterationState {
  return {
    dump: 'Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Add a search box on the first screen. Drop the sample panel paragraph.',
    chips: ['Keep the purple accent', 'Bigger hero heading', 'Add search box'],
    ask: 'Make the list calmer and add a search box.',
    history: [{ number: 1, label: 'Starting build', status: 'kept' }],
  };
}

export function buildDeltaCards(state: IterationState): DeltaCards {
  const text = `${state.dump} ${state.chips.join(' ')}`.toLowerCase();
  const now: string[] = [];
  const next: string[] = [];
  const later: string[] = [];
  if (text.includes('purple') || text.includes('font') || text.includes('space grotesk')) {
    now.push('Keep the purple accent and Space Grotesk typography');
  }
  if (text.includes('search')) {
    now.push('Add a search box on the first screen');
  }
  if (text.includes('bigger') || text.includes('heading') || text.includes('hero')) {
    next.push('Make the hero heading larger');
  }
  if (text.includes('calmer') || text.includes('spacing')) {
    next.push('Make the spacing calmer');
  }
  if (text.includes('drop') || text.includes('sample') || text.includes('panel')) {
    later.push('Drop the sample panel paragraph');
  }
  if (now.length === 0) now.push('Apply the one-line ask to the next edit turn');
  if (next.length === 0) next.push('Check spacing and hierarchy after the first change');
  if (later.length === 0) later.push('Review optional polish after the core change works');
  return { now, next, later };
}
