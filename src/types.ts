import type { LoopEvent, ProjectBrief, Theme, View } from './types/contracts';

export * from './types/contracts';

/** Every answer the wizard collects. See types/contracts.ts. */
export type Answers = ProjectBrief;

export interface LoopState {
  /** Number of finished turns, from 0 to the total. */
  turnIndex: number;
  mode: 'auto' | 'manual';
}

export interface AppState {
  view: View;
  /** Wizard step index. */
  step: number;
  answers: Answers;
  loop: LoopState | null;
  theme: Theme;
}

export type LoopTurn = LoopEvent;
