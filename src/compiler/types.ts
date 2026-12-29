// Gate 1, slice 1: shared compiler types for the one VortexGraph.
// Architecture, Design, Prompt and Inference are views of this one graph with shared node ids.

export type AnswerId =
  | 'build'
  | 'who'
  | 'features'
  | 'look'
  | 'success'
  | 'antiVision'
  | 'skill'
  | 'time'
  | 'name'
  | 'anythingElseSpecific';

export interface RawAnswer {
  id: AnswerId;
  text: string;
  skipped: boolean;
}

export type NodeSource = 'explicit' | 'domain-pack' | 'style-pack' | 'model' | 'default' | 'repo' | 'user-edit';
export type Confidence = 'high' | 'medium' | 'low';
export type NodeStatus = 'accepted' | 'assumption' | 'rejected' | 'parked';

export interface Evidence {
  answerId: AnswerId;
  quote: string;
}

export type SignalKind =
  | 'intent'
  | 'user'
  | 'feature'
  | 'constraint'
  | 'ban'
  | 'style'
  | 'reference'
  | 'subject'
  | 'platform'
  | 'timebox'
  | 'skill'
  | 'success'
  | 'sharing'
  | 'data'
  | 'name'
  | 'specific';

export interface Signal {
  id: string;
  kind: SignalKind;
  value: string;
  normalized: string;
  hardness: 'hard' | 'soft' | 'assumption';
  confidence: Confidence;
  evidence: Evidence[];
  answerId: AnswerId;
}

export type DecisionKind =
  | 'style'
  | 'reference'
  | 'intent'
  | 'requirement'
  | 'mechanic'
  | 'screen'
  | 'entity'
  | 'system'
  | 'design'
  | 'constraint'
  | 'ban'
  | 'assumption'
  | 'nonGoal'
  | 'algorithm';

/** One decision node in the shared inference graph. */
export interface DecisionNode {
  id: string;
  kind: DecisionKind;
  label: string;
  value: string;
  source: NodeSource;
  evidence: Evidence[];
  /** Domain or style pack rule id that justifies this node. */
  packRule?: string;
  confidence: Confidence;
  affects: string[];
  editable: boolean;
  status: NodeStatus;
  /** Echo nodes restate an answer and never count as inference. */
  echo?: boolean;
  dependsOn?: string[];
  /** Set when Editing an assumption invalidates this node. */
  invalidatedBy?: string;
}

export interface ScreenSpec {
  id: string;
  name: string;
  purpose: string;
  primaryAction: string;
  states: string[];
  behavior: string;
}

export interface EntityFieldSpec {
  name: string;
  type: string;
  rules: string[];
}

export interface EntitySpec {
  name: string;
  fields: EntityFieldSpec[];
  relationships: string[];
}

export interface SystemSpec {
  id: string;
  name: string;
  responsibility: string;
  inputs: string[];
  outputs: string[];
}

export interface StateMachineSpec {
  id: string;
  states: string[];
  transitions: string[];
}

export interface AlgorithmSpec {
  id: string;
  rule: string;
  formula: string;
}

export interface StackChoice {
  name: string;
  job: string;
  why: string;
  licence: string;
  rejected: string[];
  revisit: string;
}

export interface CommandSpec {
  command: string;
  expected: string;
}

export interface AcceptanceSpec {
  id: string;
  check: string;
  command: string;
  expected: string;
  automated: boolean;
  nodes: string[];
}

export interface CheckpointSpec {
  id: string;
  name: string;
  goal: string;
  files: string[];
  detail: string;
  verify: string;
  expected: string;
}

export interface JourneySpec {
  id: string;
  steps: string[];
  failure: string;
}

export interface FileSpec {
  path: string;
  responsibility: string;
}

export interface EdgeCaseSpec {
  id: string;
  title: string;
  detail: string;
  test: string;
}

export interface Journey {
  id: string;
  steps: string[];
  failure: string;
}

export interface ConflictRecord {
  id: string;
  topic: string;
  /** Winning side, in the fixed precedence order. */
  winner: string;
  loser: string;
  resolution: string;
  resolved: boolean;
  question?: string;
  evidence?: string;
}

export interface ArchitectureGraph {
  productName: string;
  titleProvenance: 'explicit' | 'suggested-accepted' | 'working-title' | 'skipped';
  titleSlug: string;
  thesis: string;
  problem: string;
  usersPrimary: string;
  usersSecondary: string;
  corePromise: string;
  coreLoop: string[];
  scope: { v1: string[]; later: string[]; never: string[] };
  journeys: JourneySpec[];
  screens: ScreenSpec[];
  systems: SystemSpec[];
  entities: EntitySpec[];
  stateMachines: StateMachineSpec[];
  algorithms: AlgorithmSpec[];
  content: { model: string; seed: string[]; authoring: string; correctness: string };
  stack: { runtime: string; choices: StackChoice[]; commands: CommandSpec[]; rejected: string[] };
  files: FileSpec[];
  dataStorage: string;
  interfaces: string[];
  accessibility: string[];
  performance: string[];
  edgeCases: EdgeCaseSpec[];
  acceptance: AcceptanceSpec[];
  buildSlices: CheckpointSpec[];
  risks: string[];
  assumptions: string[];
  antiSlop: string[];
  roles: string[];
  scopeCap: string[];
  /** Present when the brief is not a software idea: a redirect block, never a fake app. */
  redirect?: string[];
}

export interface PaletteToken {
  name: string;
  hex: string;
  role: string;
}

export interface ContrastPair {
  pair: string;
  ratio: string;
  use: string;
}

export interface TypeRole {
  role: string;
  font: string;
  licence: string;
  usage: string;
  fallback: string;
}

export interface PaletteProvenance {
  name: string;
  hex: string;
  provenance: 'explicit' | 'style-pack';
  source: string;
}

export interface ReferenceSpec {
  name: string;
  role: string;
  traitsKnown: boolean;
  assumption?: string;
  doNotClone: string;
}

export interface DesignProvenanceEntry {
  id: string;
  label: string;
  source: NodeSource;
  detail: string;
}

export interface DesignPreviewAsset {
  kind: 'image' | 'procedural' | 'none';
  asset: string;
  archetype: string;
  alt: string;
}

/** A library option the user selected or locked in the design-library browser. */
export interface DesignLibrarySelection {
  id: string;
  name: string;
  category: string;
  trait: string;
  locked: boolean;
  /** Optional compiled tokens from the design flow, so the chosen motion replaces the library default. */
  overrideTokens?: string[];
}

export interface CompilerReferenceSelection {
  id: string;
  name: string;
  role: string;
  exportable: boolean;
  rightsClass: string;
}

export interface CompiledReferenceComposition {
  fields: {
    colour: string[];
    type: string[];
    layout: string[];
    material: string[];
    motion: string[];
    mood: string[];
    mechanics: string[];
  };
  weights: Record<string, number>;
  reject: string[];
  avoid: string[];
  tokens: string[];
  baseId?: string;
  accentId?: string;
  presetIdentityRequired: false;
}

export interface LockedAxisApplication {
  category: string;
  id: string;
  name: string;
  mode: 'replace' | 'merge' | 'conflict';
  rule: string;
}

export interface LockedCopyVoice {
  id: string;
  name: string;
  headline: string;
  button: string;
  error: string;
  maxWords: number;
  rules: string;
  source: 'locked-library';
}

export interface DesignGraph {
  packId: string;
  packVersion: number;
  fallbackLabel: string;
  aestheticId: string;
  aestheticName: string;
  aestheticSummary: string;
  paletteName: string;
  tokens: PaletteToken[];
  contrastPairs: ContrastPair[];
  typography: TypeRole[];
  layout: string[];
  rendering: string[];
  material: string[];
  motion: string[];
  effects: string[];
  sound: string[];
  assetPipeline: string[];
  accessibility: string[];
  bans: string[];
  references: ReferenceSpec[];
  traits: string[];
  screenshotChecks: string[];
  /** Every palette value says whether it is explicit (user hex/words/image) or comes from the style pack. */
  paletteProvenance?: Array<{ name: string; hex: string; provenance: 'explicit' | 'style-pack'; source: string }>;
  paletteMode?: 'style-pack' | 'custom-hex' | 'describe' | 'extract' | 'preset' | 'custom' | 'harmony' | 'limited' | 'mix';
  /** Slice 4 palette studio state: source label, harmony, limited mode, locked roles and repair note. */
  paletteStudio?: { label: string; mode: string; harmony?: string; limited?: boolean; limitNote?: string; lockedRoles?: string[]; changedRoles?: string[]; repairNote?: string };
  /** Section 16 custom composition evidence compiled into all outputs. */
  customComposition?: CustomCompositionPayload;
  /** Hard UI colour ceiling for packs that limit the palette (e.g. Avalanche: 3 UI colours). */
  maxUiColors?: number;
  /** Known clashes with other packs or domains and which side yields. */
  compatConflicts?: string[];
  /** One reproducible eval brief for this style pack. */
  evalBrief?: { id: string; brief: string; expect: string };
  /** Slice 1 design-library state. Selected options carry provenance; unselected options stay out later. */
  selected: string[];
  locked: string[];
  rejected: string[];
  banned: string[];
  provenance: DesignProvenanceEntry[];
  conflicts: ConflictRecord[];
  previewAsset: DesignPreviewAsset | null;
  /** Slice 2 compiled library selections; empty when none were chosen. */
  librarySelections?: DesignLibrarySelection[];
  /** Slice 3 reference selections and composition; no preset identity is required. */
  referenceSelections?: CompilerReferenceSelection[];
  referenceComposition?: CompiledReferenceComposition;
  /** Locked axes applied by replacement or a named merge rule; conflicts stay visible in readback. */
  lockedAxes?: LockedAxisApplication[];
  /** Locked copy voice replacing the default copy stance. */
  copyVoice?: LockedCopyVoice;
  picks: {
    cardId: string;
    cardName: string;
    fontName: string;
    fontPairing: string;
    paletteName: string;
    materialName: string;
  };
}

export interface ScalingPlan {
  label: 'single-user' | 'multi-user';
  reason: string;
  asks: Array<{ id: string; question: string; assumed: string }>;
  cache: string[];
  jobs: string[];
  indexes: string[];
  pagination: string[];
  rateLimits: string[];
  pooling: string;
  statelessApi: string;
  objectStorage: string;
  observability: string[];
  loadTests: string[];
  costCaps: string[];
  edgeCases: EdgeCaseSpec[];
}

export interface PromptGraph {
  scaling: string[];
  title: string;
  role: string;
  roleDetail: string;
  redirect?: string[];
  phase0: {
    workspaceRule: string;
    knowns: string[];
    inferredDefaults: string[];
    assumptions: string[];
    clarifyingRule: string;
  };
  prd: {
    problem: string;
    users: string;
    goal: string;
    success: string;
    antiVision: string;
    journeys: string[];
    requirements: string[];
    nonFunctional: string[];
    out: string[];
  };
  stack: string[];
  edgeCases: string[];
  featureMatrix: string[];
  designSystem: string[];
  dataAndCommands: string[];
  antiSlop: string[];
  checkpoints: string[];
  acceptance: string[];
  report: string[];
}

export interface ClassificationLabel {
  id: string;
  confidence: Confidence;
  score: number;
  packShipped: boolean;
}

export interface Classification {
  domain: string;
  shape: string;
  confidence: Confidence;
  alternatives: ClassificationLabel[];
  domainPackIds: string[];
  stylePackIds: string[];
  genericFallback: boolean;
  fallbackLabel: string;
}

export interface NamedReferenceRule {
  value: string;
  provenance: 'explicit' | 'suggested-accepted' | 'working-title' | 'skipped';
  slug: string;
}

export interface CompiledOutputs {
  architectureMd: string;
  designMd: string;
  promptMd: string;
  inferenceJson: string;
  referencesMd: string;
  referencesJson: string;
  promptHash: string;
  architectureHash: string;
}

export interface VortexGraph {
  version: 1;
  sourceInput: CompileInput;
  edits: Record<string, string>;
  fidelity: { deterministic: true; modelLane: 'off' | 'unavailable' | 'ran' | 'fixture'; label: string };
  /** Accepted model-lane notes that are typed metadata only and never rendered as prompt prose. */
  modelLaneNotes?: string[];
  /** Run manifest for the optional model lane: cost, latency, accepted and rejected fields. */
  modelLaneRun?: {
    status: 'off' | 'unavailable' | 'ran' | 'fixture';
    provider?: string;
    model?: string;
    label: string;
    acceptedFields: string[];
    rejected: Array<{ pass: string; field: string; reason: string; valuePreview: string }>;
    defects?: Array<{ kind: string; field: string; detail: string }>;
    costUsd: number | null;
    costLabel?: string;
    latencyMs: number;
    calls: number;
    passes?: number;
    reason?: string;
  };
  answers: RawAnswer[];
  signals: Signal[];
  classification: Classification;
  domainPackIds: string[];
  stylePackIds: string[];
  stackRecipeId: string;
  name: NamedReferenceRule;
  architecture: ArchitectureGraph;
  design: DesignGraph;
  prompt: PromptGraph;
  nodes: DecisionNode[];
  assumptions: DecisionNode[];
  bans: Signal[];
  conflicts: ConflictRecord[];
  clarifyingQuestions: string[];
  scaling: ScalingPlan;
  outputs: CompiledOutputs;
}

export interface CompilePicks {
  cardId?: string;
  cardName?: string;
  fontId?: string;
  fontName?: string;
  fontPairing?: string;
  paletteId?: string;
  paletteName?: string;
  materialName?: string;
  compositionId?: string;
  motionId?: string;
  tasteIds?: string[];
}

import type { ReferenceRecord } from '../designLibrary/slice3References.ts';

export interface ComposedBasePayload {
  aestheticName: string;
  paletteName: string;
  paletteSource: string;
  startingSuggestion: string;
  tokens: PaletteToken[];
  typography: TypeRole[];
  layout: string[];
  material: string[];
  motion: string[];
  effects: string[];
  axisSources?: Record<string, string>;
}

export interface CustomCompositionPayload {
  origin: string;
  creationPath?: string;
  influences: Array<{ name: string; weight: number }>;
  referenceTraitAssignments?: Array<{ referenceId: string; role: string; fields: string[] }>;
  customValues: Array<{ axis: string; value: string; provenance: string }>;
  /** Choices the user said no to, carried so the compiled output never offers them. */
  rejectedChoices?: string[];
  closestStartingPoint?: string;
  customAestheticId?: string;
  novelComposition?: boolean;
  composedBase?: ComposedBasePayload;
  provenance?: string[];
}

export interface CompileInput {
  /** Idea line, the same text as the build answer when both are present. */
  idea?: string;
  /** User edits keyed by editable assumption node id. */
  edits?: Record<string, string>;
  answers: Partial<Record<AnswerId | 'idea' | 'not' | 'specifics', string>> & { name?: string };
  name?: { value?: string; status?: 'explicit' | 'suggested-accepted' | 'working-title' | 'skipped' };
  picks?: CompilePicks;
  /** Dump-first free text, links and image notes. Parsed before the nine questions. */
  dump?: string;
  /** A direction the user picked from the three coherent directions. */
  stylePackId?: string;
  /** Palette given one of three ways: custom hex, described words, or pixels extracted from an image. */
  paletteInput?: { mode: 'custom-hex' | 'describe' | 'extract'; value: string | number[]; imageName?: string };
  /** Slice 2 design-library options chosen or locked in the browser. */
  librarySelections?: DesignLibrarySelection[];
  /** Slice 3 reference options by id and role. */
  referenceSelections?: Array<{ id: string; role: string }>;
  /** Local user-added references (upload/described/named) available to this compile only. */
  customReferences?: ReferenceRecord[];
  /** Slice 4 palette studio: preset id or explicit six role colours; locked roles stay exact. */
  palettePresetId?: string;
  paletteColors?: Record<string, string>;
  paletteStudioLabel?: string;
  paletteStudioMode?: string;
  paletteHarmony?: string;
  paletteLimited?: boolean;
  paletteLockedRoles?: string[];
  /** More/Less weights for Gate 2 directions, keyed by style-pack id. */
  rankingWeights?: Record<string, number>;
  /** Section 16 custom composition: origin, weighted influences, reference roles, custom values and provenance. */
  customComposition?: CustomCompositionPayload;
}

export interface LintCheck {
  id: string;
  label: string;
  pass: boolean;
  blocking: boolean;
  detail: string;
}

export interface LintResult {
  pass: boolean;
  checks: LintCheck[];
  passed: number;
  total: number;
  blockingFailures: string[];
  metrics: {
    architectureWords: number;
    promptWords: number;
    sections: number;
    inferenceNodes: number;
    nonEchoNodes: number;
    echoRatio: number;
    tokenCount: number;
    screens: number;
    entities: number;
    systems: number;
    acceptance: number;
    automatedCommands: number;
  };
}
