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

interface DesktopBridge {
  idea?: string;
  cwd?: string;
  tool?: string;
  out?: string;
  shell?: string;
  canCancel?: boolean;
  cancel?: () => void;
  saveDesign?: (markdown: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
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
