// Desktop shell context for the Vortex window (Tauri primary, Electron fallback).
import type { AppShot } from './annotate.ts';
import type { HistoryProject } from './localHistory.ts';
// The CLI passes idea, folder, tool and out folder at launch. Nothing is sent from here.

export type DesktopShell = 'tauri' | 'electron-fallback' | 'browser';

export interface DesktopContext {
  idea: string;
  cwd: string;
  tool: string;
  out: string;
  shell: DesktopShell;
  canCancel: boolean;
}

export interface LaneInfo {
  id: string; name: string; command: string; installed: boolean; live: boolean; labeled: boolean;
  version: string; path: string; install: string; argsPreview: string;
}
export interface FolderCheck {
  ok: boolean; path: string; exists: boolean; writable: boolean; dirty: boolean; fileCount: number; slug: string; error?: string;
}
export interface BuildEvent {
  type: string; line?: string; kind?: string; step?: string; elapsedMs?: number; filesChanged?: number;
  checks?: Array<{ name: string; ok: boolean }>; percent?: number | null; tokens?: number | null; costUsd?: number | null; provenance?: string;
  turn?: string; snapshotId?: string; lane?: string; labeled?: boolean; ok?: boolean; message?: string;
  diff?: { added: string[]; changed: string[]; removed: string[]; diffLines: number; filesChanged: number };
  manifest?: { turn: string; snapshotId: string; createdAt: string; files: Record<string, string>; sizes?: Record<string, number> };
  historyEntry?: BuildHistoryEntry;
}
export interface BuildHistoryEntry {
  number?: number; turn: string; snapshotId: string; lane: string; labeled: boolean; status: string;
  startedAt: string; filesChanged: number; note: string; added?: string[]; changed?: string[]; removed?: string[];
  diffLines?: number; finishedAt?: string; exitCode?: number;
  editTurn?: boolean; dump?: string; delta?: string[]; sentPath?: string; screenshots?: string;
}
export type AgentState = 'waiting' | 'working' | 'done' | 'failed' | 'skipped';
export interface AgentRow { id: string; name: string; state: AgentState; line: string; evidence: string }
export interface AgentBoard {
  ok: boolean; folder: string; files: string[]; fileCount: number; agents: AgentRow[]; lastWrite: string;
  counts: Record<string, number>; error?: string;
}
export interface NextMove { rank: number; id: string; gap: string; title: string; why: string; promptLine: string }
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
export interface AgentsResponse { ok: boolean; board?: AgentBoard; error?: string }
export interface NextMovesResponse { ok: boolean; moves: NextMove[]; error?: string }
export interface RestoreResult {
  ok: boolean; turn: string; snapshotId?: string; restored: number; removed: number; verified: number;
  mismatches: string[]; files?: number; error?: string;
}
export interface BuildResult extends BuildEvent {
  stopped?: boolean; refused?: boolean; failed?: boolean; projectDir?: string; elapsedMs?: number; exitCode?: number;
}
export interface BuildBridge {
  lanes: (customCommand?: string) => Promise<{ ok: boolean; lanes: Record<string, LaneInfo> }>;
  start: (request: Record<string, unknown>) => Promise<BuildResult>;
  stop: () => Promise<{ ok: boolean; stopped: boolean }>;
  restore: (projectDir: string, turn: string) => Promise<RestoreResult>;
  history: (projectDir: string) => Promise<{ ok: boolean; turns: BuildHistoryEntry[]; snapshots?: unknown[] }>;
  exportAgent: (request: Record<string, unknown>) => Promise<{ ok: boolean; tool?: string; file?: string; path?: string; command?: string; purpose?: string; content?: string; error?: string }>;
  finished: (projectDir: string, lane: string) => Promise<{ ok: boolean; projectDir: string; files: string[]; history: BuildHistoryEntry[]; lane: string; nextCommand: string; nextCommandLabel: string }>;
  readDesign: (projectDir: string) => Promise<{ ok: boolean; content: string; path: string }>;
  agents: (request: { projectDir: string; ctx?: Record<string, unknown>; active?: string }) => Promise<AgentsResponse>;
  nextMoves: (request: { projectDir: string; ctx?: Record<string, unknown> }) => Promise<NextMovesResponse>;
  queueMove: (request: { projectDir: string; move: NextMove | string }) => Promise<{ ok: boolean; path?: string; line?: string; error?: string }>;
  composeEdit: (request: { projectDir: string; dump: string; selectedIds: string[]; reactions: Record<string, EditReaction> }) => Promise<SentComposeResult>;
  readSent: (projectDir: string) => Promise<{ ok: boolean; path: string; content: string; linter: LinterResult | null }>;
  onEvent: (handler: (event: BuildEvent) => void) => () => void;
}

export interface DoctorResponse {
  ok: boolean;
  rows: Array<{ name: string; status: string; detail: string; fix?: string }>;
  error?: string;
}

interface DesktopBridge {
  idea?: string;
  cwd?: string;
  tool?: string;
  out?: string;
  shell?: string;
  canCancel?: boolean;
  cancel?: () => void;
  saveDesign?: (markdown: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
  /** Plain doctor rows for the Settings screen (desktop window only). */
  doctor?: () => Promise<DoctorResponse>;
  /** Screenshot of the built app plus its real element boxes (desktop window only). */
  appShot?: (projectDir: string) => Promise<AppShot>;
  /** Gate 6 local compiled-project history folder (.vortex/history). Electron fallback only. */
  listHistory?: () => Promise<{ ok: boolean; folder?: string; projects?: HistoryProject[]; error?: string }>;
  saveHistory?: (project: HistoryProject) => Promise<{ ok: boolean; project?: HistoryProject; error?: string }>;
  readHistory?: (id: string) => Promise<{ ok: boolean; project?: HistoryProject; error?: string }>;
  build?: BuildBridge;
  /** Lane D folder step: native picker, new folder, and honest folder checks. */
  folder?: {
    check: (dir: string) => Promise<FolderCheck>;
    choose: () => Promise<FolderCheck & { cancelled?: boolean }>;
    create: (parentDir: string, name: string) => Promise<FolderCheck>;
  };
  /** Lane D provider sign-in: opens the provider's own login flow in a visible terminal. */
  providers?: {
    signIn: (id: string) => Promise<{ ok: boolean; command?: string; message: string }>;
  };
}

declare global {
  interface Window {
    vortexDesktop?: DesktopBridge;
    __TAURI__?: { core?: { invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown> } };
  }
}

function shellName(value: string | undefined): DesktopShell {
  if (value === 'tauri') return 'tauri';
  if (value === 'electron-fallback') return 'electron-fallback';
  return 'browser';
}

/** Reads the launch context once. Browser query params exist only for preview and proof runs. */
export function readDesktopContext(): DesktopContext | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.vortexDesktop;
  if (bridge) {
    return {
      idea: typeof bridge.idea === 'string' ? bridge.idea : '',
      cwd: typeof bridge.cwd === 'string' ? bridge.cwd : '',
      tool: typeof bridge.tool === 'string' ? bridge.tool : 'chat',
      out: typeof bridge.out === 'string' ? bridge.out : '.vortex',
      shell: shellName(bridge.shell),
      canCancel: Boolean(bridge.canCancel),
    };
  }
  const params = new URLSearchParams(window.location.search);
  if (params.has('shell') || params.has('idea')) {
    return {
      idea: params.get('idea') ?? '',
      cwd: params.get('cwd') ?? '',
      tool: params.get('tool') ?? 'chat',
      out: params.get('out') ?? '.vortex',
      shell: shellName(params.get('shell') ?? undefined),
      canCancel: false,
    };
  }
  return null;
}

/** Cancel closes the window and writes .vortex/CANCELLED. No build starts and nothing is sent. */
export function cancelDesktop(context: DesktopContext | null): boolean {
  if (!context?.canCancel) return false;
  if (window.vortexDesktop?.cancel) {
    window.vortexDesktop.cancel();
    return true;
  }
  if (window.__TAURI__?.core?.invoke) {
    void window.__TAURI__.core.invoke('cancel_launch');
    return true;
  }
  return false;
}
