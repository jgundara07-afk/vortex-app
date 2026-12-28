// Types for the slice 3 build core (plain ESM that runs in Electron main, tests and proofs).
export interface LaneInfo {
  id: string; name: string; command: string; installed: boolean; live: boolean; labeled: boolean;
  version: string; path: string; install: string; argsPreview: string;
}
export interface SnapshotManifest {
  turn: string; snapshotId: string; createdAt: string; files: Record<string, string>;
  sizes?: Record<string, number>; lane?: string; idea?: string;
}
export interface BuildDiff { added: string[]; changed: string[]; removed: string[]; diffLines: number; filesChanged: number }
export interface BuildEvent {
  type: string; line?: string; kind?: string; step?: string; elapsedMs?: number; filesChanged?: number;
  turn?: string; snapshotId?: string; lane?: string; labeled?: boolean; ok?: boolean; message?: string;
  diff?: BuildDiff; manifest?: SnapshotManifest; historyEntry?: HistoryEntry;
}
export interface HistoryEntry {
  number?: number; turn: string; snapshotId: string; lane: string; labeled: boolean; status: string;
  startedAt: string; filesChanged: number; note: string; added?: string[]; changed?: string[]; removed?: string[];
  diffLines?: number; finishedAt?: string; exitCode?: number;
  editTurn?: boolean; dump?: string; delta?: string[]; sentPath?: string; screenshots?: string;
}
export interface RestoreResult {
  ok: boolean; turn: string; snapshotId?: string; restored: number; removed: number; verified: number;
  mismatches: string[]; files?: number; error?: string;
}
export interface BuildCtx {
  idea?: string; answers?: Record<string, string>; readback?: string; clarity?: { clear?: string; vague?: string; missing?: string };
  designMd?: string; selectedTaste?: Array<{ name: string; source: string; licence: string; does: string; cost: string }>;
  rubric?: { total?: number; items?: Array<{ label: string; score: number; evidence: string }> };
  plan?: string; nextSteps?: string[]; nextMove?: string; sentPrompt?: string; editTurn?: boolean;
  compiled?: { prompt: string; architectureMd: string; designMd: string; inferenceJson: string; promptHash: string; architectureHash: string };
}
export interface BuildResult {
  ok: boolean; stopped?: boolean; refused?: boolean; failed?: boolean; message?: string; lane?: string; labeled?: boolean;
  projectDir?: string; manifest?: SnapshotManifest; diff?: BuildDiff; historyEntry?: HistoryEntry; elapsedMs?: number; exitCode?: number;
}
export const LANES: Record<string, { id: string; name: string; command: string; label: string; args: ((instruction: string) => string[]) | null; install: string }>;
export const LANE_ORDER: string[];
export const PROMPT_FILE: string;
export const INSTRUCTION: string;
export function detectLanes(customCommand?: string): Record<string, LaneInfo>;
export function laneRefusal(laneId: string, lanes?: Record<string, LaneInfo>): string;
export function hashProject(projectDir: string): Record<string, string>;
export function snapshotProject(projectDir: string, meta?: { lane?: string; idea?: string }): SnapshotManifest;
export function loadSnapshot(projectDir: string, turn: string): SnapshotManifest | null;
export function listSnapshots(projectDir: string): SnapshotManifest[];
export function diffSnapshot(projectDir: string, manifest: SnapshotManifest): BuildDiff;
export function restoreSnapshot(projectDir: string, turn: string): RestoreResult;
export function readHistory(projectDir: string): HistoryEntry[];
export function writeHistory(projectDir: string, turns: HistoryEntry[]): void;
export function appendHistory(projectDir: string, entry: Omit<HistoryEntry, 'number'>): HistoryEntry;
export function buildPromptText(ctx: BuildCtx): string;
export function writePromptFile(projectDir: string, ctx: BuildCtx): { ok: boolean; path: string; relativePath: string; content: string };
export function plainEventLine(raw: string): string;
export function killTree(child: unknown): void;
export function runBuild(options: {
  projectDir: string; lane?: string; customCommand?: string; ctx?: BuildCtx;
  onEvent?: (event: BuildEvent) => void; signal?: AbortSignal; delayMs?: number;
  edit?: { dump?: string; delta?: string[] } | null;
}): Promise<BuildResult>;
export function exportForTool(options: { projectDir: string; tool: string; ctx?: BuildCtx }): {
  ok: boolean; tool?: string; file?: string; path?: string; command?: string; purpose?: string; content?: string; error?: string;
};
export function exportTargets(): Record<string, { tool: string; file: string; command: string; purpose: string }>;
export function finishedSummary(options: { projectDir: string; lane?: string }): {
  ok: boolean; projectDir: string; files: string[]; history: HistoryEntry[]; lane: string; nextCommand: string; nextCommandLabel: string;
};
export type AgentState = 'waiting' | 'working' | 'done' | 'failed' | 'skipped';
export interface AgentRow { id: string; name: string; state: AgentState; line: string; evidence: string }
export interface AgentBoard {
  ok: boolean; folder: string; files: string[]; fileCount: number; agents: AgentRow[]; lastWrite: string;
  counts: Record<string, number>; error?: string;
}
export interface NextMove {
  rank: number; id: string; gap: string; title: string; why: string; promptLine: string; priority?: number;
}
export interface EditPart { id: string; index: number; text: string; title: string }
export type EditReaction = 'keep' | 'bigger' | 'calmer' | 'different' | 'drop';
export interface DeltaCard {
  partId: string; part: string; reaction: EditReaction; change: string; targetFile: string; targetValues: string[];
  targetValue: string; targetLabel: string; unchanged: string;
}
export interface LinterCheck { claim: string; target: string; values: string[]; ok: boolean; reason: string }
export interface LinterResult { ok: boolean; total: number; passed: number; failures: LinterCheck[]; checks: LinterCheck[]; summary: string }
export interface SentComposeResult {
  ok: boolean; error?: string; parts: EditPart[]; selected: EditPart[]; deltas: DeltaCard[]; prompt: string;
  content?: string; linter: LinterResult | null; path: string;
}
export const AGENT_NAMES: string[];
export const REACTIONS: EditReaction[];
export const SENT_FILE: string;
export const NEXT_FILE: string;
export const EXAMPLE_DUMP: string;
export const EXAMPLE_REACTIONS: Record<string, EditReaction>;
export function deriveAgentBoard(options: { projectDir: string; ctx?: BuildCtx; active?: string }): AgentBoard;
export function nextMoves(options: { projectDir: string; ctx?: BuildCtx }): { ok: boolean; folder?: string; moves: NextMove[]; error?: string };
export function queueNextMove(projectDir: string, move: NextMove | string): { ok: boolean; path?: string; line?: string; error?: string };
export function splitDump(text: string): EditPart[];
export function buildDeltas(options: { projectDir: string; parts?: EditPart[]; reactions?: Record<string, EditReaction> }): { ok: boolean; deltas: DeltaCard[] };
export function lintSentPrompt(projectDir: string, promptText: string): LinterResult;
export function composeSentPrompt(options: { projectDir: string; dump?: string; selectedIds?: string[]; reactions?: Record<string, EditReaction> }): SentComposeResult;
export function readSentPrompt(projectDir: string): { ok: boolean; path: string; content: string; linter: LinterResult | null };
export function walk(projectDir: string): string[];
export function inside(projectDir: string, relPath: string): string;
export function isInside(root: string, target: string): boolean;
