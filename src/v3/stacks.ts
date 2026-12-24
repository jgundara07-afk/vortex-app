import { needsServer } from './catalog.ts';

export interface StackLib {
  name: string;
  version: string;
  why: string;
}

export interface StackCaps {
  server: boolean;
  local: boolean;
  offline: boolean;
  cli: boolean;
}

export interface StackRecipe {
  id: string;
  name: string;
  line: string;
  /** Plain words about who it fits. */
  fit: string;
  why: string;
  cost: string;
  caps: StackCaps;
  libs: StackLib[];
  commands: string[];
  seedNote: string;
}

/**
 * Curated recipe boxes: libraries, versions and why each one is there.
 * Versions are the curated seed (2026-12-24). Eval scores come from the local eval harness (eval.ts).
 */
export const STACKS: StackRecipe[] = [
  {
    id: 'local-web',
    name: 'Local web app',
    line: 'React and Vite in the browser. Data stays in localStorage.',
    fit: 'Best when nothing needs accounts, payments or a server.',
    why: 'No server to host and no monthly cost. The whole app is static files.',
    cost: 'Free. Deploy static files anywhere.',
    caps: { server: false, local: true, offline: true, cli: false },
    libs: [
      { name: 'react', version: '18.3.1', why: 'Screens as components.' },
      { name: 'typescript', version: '5.6.3', why: 'Types catch broken data shapes at build time.' },
      { name: 'vite', version: '5.4.11', why: 'Dev server and static build.' },
      { name: 'tailwindcss', version: '3.4.17', why: 'Token utilities for the design rules.' },
      { name: 'zod', version: '3.24.1', why: 'Validates stored records on load.' },
      { name: 'vitest', version: '2.1.9', why: 'Unit checks for the data rules.' },
    ],
    commands: ['npm install', 'npm run typecheck', 'npm run build', 'npm test'],
    seedNote: 'Curated seed 2026-12-24. Run `npm outdated` before installing.',
  },
  {
    id: 'hosted-web',
    name: 'Hosted Next.js app',
    line: 'Next.js with one hosted database and server routes.',
    fit: 'Needed when accounts, payments, email or an admin view must be shared.',
    why: 'One codebase for pages and server routes. The database holds shared records.',
    cost: 'Free tier to start, then hosting and database fees.',
    caps: { server: true, local: true, offline: false, cli: false },
    libs: [
      { name: 'next', version: '15.1.0', why: 'Pages and server routes together.' },
      { name: 'react', version: '19.0.0', why: 'UI runtime for Next 15.' },
      { name: 'typescript', version: '5.6.3', why: 'Typed routes and data.' },
      { name: 'tailwindcss', version: '3.4.17', why: 'Token utilities for the design rules.' },
      { name: 'prisma', version: '6.1.0', why: 'Typed database schema and queries.' },
      { name: 'zod', version: '3.24.1', why: 'Validates every request body.' },
      { name: 'vitest', version: '2.1.9', why: 'Unit checks for server rules.' },
    ],
    commands: ['npm install', 'npx prisma migrate dev', 'npm run typecheck', 'npm run build', 'npm test'],
    seedNote: 'Curated seed 2026-12-24. Database: PostgreSQL 16. Run `npm outdated` before installing.',
  },
  {
    id: 'cli-node',
    name: 'Node CLI tool',
    line: 'One Node command with typed arguments and JSON files.',
    fit: 'Best for tools that run in a terminal, not in a browser.',
    why: 'No UI to build. One command, clear output, files on disk.',
    cost: 'Free. Runs where Node runs.',
    caps: { server: false, local: true, offline: true, cli: true },
    libs: [
      { name: 'node', version: '22 LTS', why: 'Runtime.' },
      { name: 'typescript', version: '5.6.3', why: 'Typed commands and data.' },
      { name: 'commander', version: '12.1.0', why: 'Flags, usage and `--help`.' },
      { name: 'zod', version: '3.24.1', why: 'Validates input and saved files.' },
      { name: 'vitest', version: '2.1.9', why: 'Unit checks for command output.' },
    ],
    commands: ['npm install', 'npm run typecheck', 'npm run build', 'npm test', 'node dist/index.js --help'],
    seedNote: 'Curated seed 2026-12-24. Run `npm outdated` before installing.',
  },
];

export function stackById(id: string): StackRecipe {
  return STACKS.find((stack) => stack.id === id) ?? STACKS[0];
}

/** Local rule: pick the stack that fits the accepted functions and the brief words. */
export function recommendStack(functionIds: string[], _raw = ''): string {
  if (functionIds.includes('cli')) return 'cli-node';
  if (needsServer(functionIds)) return 'hosted-web';
  return 'local-web';
}
