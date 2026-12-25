/**
 * Shared contracts for Vortex (charter v2, section 1.1).
 * These types are frozen for this wave. Change them only with a new dated note in docs/ARCHITECT.md.
 */

export type ReferenceId = 'quiet-paper' | 'swiss-grid' | 'warm-ledger' | 'night-instrument';

/** The seven engine roles named in the master context. */
export type AgentId = 'interviewer' | 'references' | 'design' | 'architect' | 'spec' | 'critic' | 'conflicts';

export type SectionId = 'clarify' | 'references' | 'design' | 'architecture' | 'copy' | 'conflicts' | 'checks';

export type HouseRuleId =
  | 'plain-words'
  | 'no-invented-facts'
  | 'reference-first'
  | 'numbers-not-adjectives'
  | 'freeze-contract'
  | 'one-owner'
  | 'separate-verifier'
  | 'check-order'
  | 'retry-caps'
  | 'ask-before'
  | 'status-every-turn'
  | 'screenshot-check'
  | 'decision-log'
  | 'no-secrets';

export type StepId = 'name' | 'look' | 'purpose' | 'audience' | 'must' | 'never' | 'done' | 'clarify' | 'rules' | 'review';

export type LoopMode = 'auto' | 'manual';
export type View = 'wizard' | 'loop' | 'interop';
export type ToolId = 'any' | 'agents' | 'claude' | 'gemini' | 'copilot';
export type Theme = 'dark' | 'light';
export type BuildPace = 'fast' | 'balanced' | 'careful';
export type Travel = 'o-to-a' | 'a-to-o' | 'at-agent' | 'at-orchestrator';

export type TurnKind =
  | 'ask'
  | 'work'
  | 'handback'
  | 'verdict'
  | 'fix-ask'
  | 'fix-work'
  | 'fix-back'
  | 'fix-verdict'
  | 'care-ask'
  | 'care-work'
  | 'care-back'
  | 'care-verdict';

export interface BuildOptions {
  pace: BuildPace;
  animations: boolean;
}

/** Everything the wizard collects. Built-in picks use ids; custom picks keep a `custom:` prefix. */
export interface ProjectBrief {
  name: string;
  look: ReferenceId | null;
  purpose: string;
  audience: string;
  mustHaves: string[];
  mustNots: string[];
  done: string;
  rules: HouseRuleId[];
  /** Answers to the rapid yes/no questions. A missing key means the suggested answer stands. */
  clarify: Record<string, boolean>;
  build: BuildOptions;
}

/** A hard design rule written into the spec. */
export interface DesignFence {
  id: string;
  kind: 'required' | 'banned';
  rule: string;
}

/** A data-home option the Architect weighs for the first build. */
export interface BackendOption {
  id: 'on-device' | 'hosted';
  name: string;
  summary: string;
  speed: string;
  cost: string;
  lockIn: string;
  recommended: boolean;
  reason: string;
}

/** Summary of the finished spec file, used by the review ticket and the file screen. */
export interface SpecContract {
  title: string;
  date: string;
  sections: string[];
  openItems: string[];
  words: number;
  turns: number;
  stub: boolean;
}

/** One ordered step in the first build. */
export interface DagNode {
  id: string;
  title: string;
  owner: AgentId;
  after: string[];
  files: string[];
  summary: string;
}

/** A rapid yes/no item. Conflicts use the same shape and are marked by kind. */
export interface DecisionItem {
  id: string;
  question: string;
  why: string;
  suggested: boolean;
  kind: 'clarify' | 'conflict';
  /** Plain line that says what happens when the answer is yes. */
  yes: string;
  /** Plain line that says what happens when the answer is no. */
  no: string;
}

/** A member of the engine team. */
export interface AgentWorker {
  id: AgentId;
  name: string;
  job: string;
  writes: string[];
}

/** One check the build must pass before handover. */
export interface VerificationCheck {
  id: string;
  label: string;
  command?: string;
}

/** The JSON receipt every subagent returns (charter v2, Part 2). */
export interface HandoffReceipt {
  taskId: string;
  worker: string;
  status: 'PASS' | 'RETRY' | 'BLOCKED';
  failureClass: 'NONE' | 'SYNTAX' | 'LOGIC' | 'CONTRACT' | 'FENCE' | 'ENV';
  filesChanged: string[];
  checks: { typecheck: string; lint: string; tests: string; build: string; runtime: string };
  diffSummary: string;
  openRisks: string[];
}

/** One turn in the loop: who worked, what happened, and what the packet did. */
export interface LoopEvent {
  id: string;
  agent: AgentId;
  kind: TurnKind;
  eyebrow: string;
  entry: string;
  now: string;
  travel: Travel;
  unlocks?: SectionId;
  revises?: SectionId;
}

/** A request to send one helper back to fix one panel. Reserved for the real runner phase. */
export interface PinFixRequest {
  id: string;
  section: SectionId;
  note: string;
}

/** A restorable point in a real run. Reserved for the real runner phase. */
export interface CheckpointSnapshot {
  id: string;
  label: string;
  turnIndex: number;
}
