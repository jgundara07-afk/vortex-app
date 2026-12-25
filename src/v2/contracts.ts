/** Frozen v2 slice contracts (2026-12-25). See docs/ARCHITECT.md §V2. */
import type { Brief } from '../v3/schema.ts';

export type SourceKind = 'local' | 'model';

export interface V2Question {
  id: 'name' | 'users' | 'goal' | 'scope';
  label: string;
}

/** What the free lane may return. Every field is optional and checked before use. */
export interface V2ModelPayload {
  brief?: Partial<Brief>;
  functions?: string[];
  nonGoals?: string[];
  look?: string;
  stackId?: string;
}

export interface V2InferResult {
  brief: Brief;
  functions: string[];
  ownAdds?: string[];
  nonGoals: string[];
  look: string;
  stackId: string;
  questions: V2Question[];
  source: SourceKind;
  model?: string;
}

export interface V2Compiled {
  prompt: string;
  fileName: string;
  wordCount: number;
  lintPass: boolean;
  lintChecks: number;
  lintPassed: number;
  lintFailed: string[];
  parts: number;
}
