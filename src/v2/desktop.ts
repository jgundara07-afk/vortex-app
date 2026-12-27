// Desktop shell context for the Vortex window (Tauri primary, Electron fallback).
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
export interface BuildEvent {
  type: string; line?: string; kind?: string; step?: string; elapsedMs?: number; filesChanged?: number;
  turn?: string; snapshotId?: string; lane?: string; labeled?: boolean; ok?: boolean; message?: string;
  diff?: { added: string[]; changed: string[]; removed: string[]; diffLines: number; filesChanged: number };
  manifest?: { turn: string; snapshotId: string; createdAt: string; files: Record<string, string>; sizes?: Record<string, number> };
  historyEntry?: BuildHistoryEntry;
}
export interface BuildHistoryEntry {
  number?: number; turn: string; snapshotId: string; lane: string; labeled: boolean; status: string;
  startedAt: string; filesChanged: number; note: string; added?: string[]; changed?: string[]; removed?: string[];
  diffLines?: number; finishedAt?: string;
}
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
  onEvent: (handler: (event: BuildEvent) => void) => () => void;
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
  build?: BuildBridge;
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
