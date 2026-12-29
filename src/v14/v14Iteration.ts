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

export interface ChangeMarker {
  id: string;
  mark: '+' | '~' | '-';
  kind: 'added' | 'changed' | 'removed' | 'kept';
  label: string;
}

/** Change markers for the before/after view: each marker says what the edit turn changes. */
export function buildChangeMarkers(state: IterationState): ChangeMarker[] {
  const markers: ChangeMarker[] = [];
  const text = `${state.dump} ${state.chips.join(' ')} ${state.ask}`.toLowerCase();
  const has = (needle: string) => text.includes(needle) || state.chips.some((chip) => chip.toLowerCase().includes(needle));
  if (has('purple')) markers.push({ id: 'kept-purple', mark: '~', kind: 'kept', label: 'Keep the purple accent' });
  if (has('search')) markers.push({ id: 'added-search', mark: '+', kind: 'added', label: 'Add a search box on the first screen' });
  if (has('bigger') || has('heading') || has('hero')) markers.push({ id: 'changed-hero', mark: '~', kind: 'changed', label: 'Make the hero heading larger' });
  if (has('calmer') || has('spacing')) markers.push({ id: 'changed-spacing', mark: '~', kind: 'changed', label: 'Make the spacing calmer' });
  if (has('drop') || has('sample') || has('panel')) markers.push({ id: 'removed-panel', mark: '-', kind: 'removed', label: 'Drop the sample panel paragraph' });
  if (state.ask.trim()) markers.push({ id: 'ask', mark: '~', kind: 'changed', label: `One-line ask: ${state.ask.trim().slice(0, 80)}` });
  return markers;
}

export interface PreviewFlags {
  biggerHeading: boolean;
  searchBox: boolean;
  dropPanel: boolean;
  purpleAccent: boolean;
}

/** Visual flags for the local before/after mock. No live host turn is implied. */
export function previewFlags(state: IterationState): PreviewFlags {
  const text = `${state.dump} ${state.chips.join(' ')} ${state.ask}`.toLowerCase();
  const has = (needle: string) => text.includes(needle) || state.chips.some((chip) => chip.toLowerCase().includes(needle));
  return {
    biggerHeading: has('bigger') || has('heading') || has('hero'),
    searchBox: has('search'),
    dropPanel: has('drop') || has('sample') || has('panel'),
    purpleAccent: has('purple'),
  };
}
