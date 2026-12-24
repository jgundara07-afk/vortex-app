import type { CompiledSpec } from '../compile.ts';
import type { EvalResult } from '../linter.ts';
import type { Session, StepId } from '../schema.ts';

export interface ScreenProps {
  session: Session;
  compiled: CompiledSpec;
  evaluation: EvalResult;
  onSession: (next: Session) => void;
  go: (step: StepId) => void;
  notify: (message: string) => void;
  openChange: () => void;
}
