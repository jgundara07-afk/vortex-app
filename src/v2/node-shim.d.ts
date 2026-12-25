// Minimal Node types used by the local SkillOpt store. The project does not ship @types/node.
declare module 'node:fs' {
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
  export function readFileSync(path: string, encoding: string): string;
  export function writeFileSync(path: string, data: string, encoding: string): void;
}

declare module 'node:path' {
  export function dirname(path: string): string;
  export function resolve(...parts: string[]): string;
}

declare const process: {
  cwd(): string;
};
