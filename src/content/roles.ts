import type { AgentId } from '../types';

/** Two-line node labels for the loop map. Kept short so they fit inside each node in both layouts. */
export const AGENT_SHORT_WORDS: Record<AgentId, string[]> = {
  interviewer: ['Interviewer'],
  references: ['Reference', 'hunter'],
  design: ['Design', 'researcher'],
  architect: ['Architect'],
  spec: ['Spec', 'writer'],
  critic: ['Critic'],
  conflicts: ['Conflict', 'detector'],
};
