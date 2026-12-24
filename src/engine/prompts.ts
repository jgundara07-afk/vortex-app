import type { AgentId, AgentWorker } from '../types';

/**
 * The seven engine roles from the master context (2026-12-23).
 * The loop is a local stub for now; these names match the real engine team.
 */
export const WORKERS: AgentWorker[] = [
  {
    id: 'interviewer',
    name: 'Interviewer',
    job: 'Asks the quick yes/no questions and writes the answers into the spec.',
    writes: ['Quick answers'],
  },
  {
    id: 'references',
    name: 'Reference hunter',
    job: 'Names the real visual references behind the chosen look and where to see them.',
    writes: ['Design references'],
  },
  {
    id: 'design',
    name: 'Design researcher',
    job: 'Turns the chosen reference into exact colour, type, spacing and motion rules.',
    writes: ['Design direction'],
  },
  {
    id: 'architect',
    name: 'Architect',
    job: 'Plans the stack, data, screens, files and build order for the first build.',
    writes: ['Architecture for the first build'],
  },
  {
    id: 'spec',
    name: 'Spec writer',
    job: 'Writes the words, labels and states people will read.',
    writes: ['Words and states'],
  },
  {
    id: 'critic',
    name: 'Critic',
    job: 'Tests the plan against every must-have and the done line. Finds gaps. Never edits the work it checks.',
    writes: ['Checks before launch'],
  },
  {
    id: 'conflicts',
    name: 'Conflict detector',
    job: 'Finds answers that fight each other and records how each one was settled.',
    writes: ['Conflicts settled'],
  },
];

export function workerFor(id: AgentId): AgentWorker {
  return WORKERS.find((worker) => worker.id === id) ?? WORKERS[0];
}

/** The subagent delegation packet (charter v2, Part 2), stored as the one brief format. */
export const SUBAGENT_PACKET = `ROLE: You are a subagent ([WORKER_ID]).
DO NOT reply to the user directly. DO NOT modify files outside your lease.
DO NOT modify shared contracts without halting and escalating.

OBJECTIVE: [One concrete outcome sentence.]

LEASE (WRITE ACCESS): [exact glob, e.g., src/screens/**]
READ-ONLY INPUTS:
- docs/ARCHITECT.md (sections: [exact headings])
- src/types/contracts.ts (types: [exact type names])

BANNED PATTERNS (DESIGN/CODE FENCES):
- [e.g., No generic SaaS gradients, no placeholder/slop copy, no unapproved deps, no \`any\` types]

VERIFICATION COMMANDS (RUN BEFORE RETURNING):
- [e.g., npx tsc --noEmit]
- [e.g., npm run build]

DONE CRITERIA:
- [Testable bullet 1]
- [Testable bullet 2]

RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):
{
  "taskId": "",
  "worker": "",
  "status": "PASS | RETRY | BLOCKED",
  "failureClass": "NONE | SYNTAX | LOGIC | CONTRACT | FENCE | ENV",
  "filesChanged": [],
  "checks": { "typecheck": "", "lint": "", "tests": "", "build": "", "runtime": "" },
  "diffSummary": "<= 2 sentences",
  "openRisks": []
}`;

export interface SubagentBriefInput {
  workerId: string;
  objective: string;
  lease: string;
  readOnly: string[];
  banned: string[];
  commands: string[];
  done: string[];
}

/** Fills the packet with one concrete task. */
export function buildSubagentBrief(input: SubagentBriefInput): string {
  const lines = [
    `ROLE: You are a subagent (${input.workerId}).`,
    'DO NOT reply to the user directly. DO NOT modify files outside your lease.',
    'DO NOT modify shared contracts without halting and escalating.',
    '',
    `OBJECTIVE: ${input.objective}`,
    '',
    `LEASE (WRITE ACCESS): ${input.lease}`,
    'READ-ONLY INPUTS:',
    ...input.readOnly.map((item) => `- ${item}`),
    '',
    'BANNED PATTERNS (DESIGN/CODE FENCES):',
    ...input.banned.map((item) => `- ${item}`),
    '',
    'VERIFICATION COMMANDS (RUN BEFORE RETURNING):',
    ...input.commands.map((item) => `- ${item}`),
    '',
    'DONE CRITERIA:',
    ...input.done.map((item) => `- ${item}`),
    '',
    'RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):',
    '{',
    '  "taskId": "",',
    `  "worker": "${input.workerId}",`,
    '  "status": "PASS | RETRY | BLOCKED",',
    '  "failureClass": "NONE | SYNTAX | LOGIC | CONTRACT | FENCE | ENV",',
    '  "filesChanged": [],',
    '  "checks": { "typecheck": "", "lint": "", "tests": "", "build": "", "runtime": "" },',
    '  "diffSummary": "<= 2 sentences",',
    '  "openRisks": []',
    '}',
  ];
  return lines.join('\n');
}
