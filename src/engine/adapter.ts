import type { Answers } from '../types';
import { buildLoop, type LoopPlan } from './loop';

/** The one boundary between the app and the engine team. */
export interface LoopAdapter {
  readonly kind: 'local-stub' | 'model';
  plan(answers: Answers): LoopPlan;
}

/** Local rules, no network, no key. This is the only adapter in this build. */
export function createLocalStubAdapter(): LoopAdapter {
  return { kind: 'local-stub', plan: (answers) => buildLoop(answers) };
}

// REAL LLM PLUG POINT: replace this single line with a model-backed LoopAdapter that
// returns the same LoopPlan shape. No other file reads a key or calls a network.
export const orchestratorAdapter: LoopAdapter = createLocalStubAdapter(); // ADAPTER LINE
