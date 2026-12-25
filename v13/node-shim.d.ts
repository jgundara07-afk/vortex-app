// Minimal Node types for V13 terminal files. The project does not ship @types/node.
declare module 'node:fs' {
  export function renameSync(oldPath: string, newPath: string): void;
  export function readFileSync(path: string): Buffer;
}

declare module 'node:path' {
  export function join(...parts: string[]): string;
}

declare module 'node:os' {
  export function homedir(): string;
  export function tmpdir(): string;
}

declare module 'node:readline' {
  export interface ReadLine {
    question(prompt: string, callback: (answer: string) => void): void;
    close(): void;
    on(event: string, listener: (...args: unknown[]) => void): ReadLine;
  }
  export function createInterface(options: { input: unknown; output: unknown }): ReadLine;
  export function emitKeypressEvents(stream: unknown): void;
}

declare module 'node:child_process' {
  export interface SpawnSyncReturns {
    status: number | null;
    stdout: string;
    stderr: string;
    error?: Error;
  }
  export function spawnSync(
    command: string,
    args?: string[],
    options?: { input?: string; timeout?: number; stdio?: unknown; encoding?: string; shell?: boolean },
  ): SpawnSyncReturns;
  export function spawn(
    command: string,
    args?: string[],
    options?: { detached?: boolean; stdio?: unknown; shell?: boolean },
  ): { unref(): void };
}

declare module 'node:fs' {
  export function copyFileSync(src: string, dest: string): void;
}

declare module 'node:zlib' {
  export function deflateSync(data: Uint8Array): Buffer;
}

declare module 'node:buffer' {
  export const Buffer: {
    alloc(size: number): Buffer;
    from(data: Uint8Array | string | number[]): Buffer;
    concat(list: Array<Buffer | Uint8Array>): Buffer;
  };
  export interface Buffer extends Uint8Array {
    subarray(start?: number, end?: number): Buffer;
    toString(encoding?: string): string;
    length: number;
  }
}
