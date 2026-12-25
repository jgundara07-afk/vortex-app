// Minimal Node types used by the local SkillOpt store. The project does not ship @types/node.
declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
  export function readFileSync(path: string, encoding: string): string;
  export function readdirSync(path: string): string[];
  export function rmSync(path: string, options?: { force?: boolean; recursive?: boolean }): void;
  export function writeFileSync(path: string, data: string | Uint8Array, options?: string | { encoding?: string; flag?: string }): void;
  export function readSync(fd: number, buffer: Uint8Array, offset: number, length: number, position: number | null): number;
  export function renameSync(oldPath: string, newPath: string): void;
}

declare module 'node:path' {
  export function dirname(path: string): string;
  export function resolve(...parts: string[]): string;
  export function join(...parts: string[]): string;
}

declare const process: {
  cwd(): string;
  argv: string[];
  platform: string;
  version: string;
  execPath: string;
  env: Record<string, string | undefined>;
  stdin: { isTTY: boolean; setRawMode(mode: boolean): void; resume(): void; pause(): void; setEncoding(encoding: string): void; on(event: string, listener: (...args: unknown[]) => void): void };
  stdout: { isTTY: boolean; columns: number; rows: number; write(text: string): boolean; on(event: string, listener: (...args: unknown[]) => void): void };
  exit(code?: number): never;
};
