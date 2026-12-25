import { z } from 'zod';

export const STEP_IDS = ['dump', 'shape', 'look', 'decide', 'ship', 'loop'] as const;
export type StepId = (typeof STEP_IDS)[number];

export const STEP_LABELS: Record<StepId, string> = {
  dump: 'Dump',
  shape: 'Shape',
  look: 'Look',
  decide: 'Decide',
  ship: 'Ship',
  loop: 'Loop',
};

export const TOOL_IDS = ['chat', 'claude', 'opencode', 'codex', 'freebuff'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_LABELS: Record<ToolId, string> = {
  chat: 'Chat',
  claude: 'Claude Code',
  opencode: 'OpenCode',
  codex: 'Codex',
  freebuff: 'Freebuff',
};

export const PACE_IDS = ['fast', 'balanced', 'deep'] as const;
export type PaceId = (typeof PACE_IDS)[number];

export const DEPTH_IDS = ['flow', 'pro'] as const;
export type DepthId = (typeof DEPTH_IDS)[number];

export const BUCKETS = ['ask', 'probe', 'default', 'consent'] as const;
export type Bucket = (typeof BUCKETS)[number];

export const BUCKET_LABELS: Record<Bucket, string> = {
  ask: 'Ask — product choices',
  probe: 'Probe — machine facts',
  default: 'Default — technical judgment',
  consent: 'Consent — consequential',
};

/** The 12 PRD section titles, in order. Every rule maps to one of these. */
export const PRD_SECTION_TITLES = [
  'Problem',
  'Users',
  'Goal',
  'Scope',
  'Non-goals',
  'Design direction',
  'Stack & build options',
  'Data model',
  'Screens & states',
  'Rules, permissions and consent',
  'Performance & limits',
  'Acceptance checks',
] as const;

/** The 12 prompt part headings, in order. Every rule maps to one of these. */
export const PROMPT_PART_TITLES = [
  'Part 1 — Role and objective',
  'Part 2 — Product context',
  'Part 3 — Scope',
  'Part 4 — Non-goals',
  'Part 5 — Design direction',
  'Part 6 — Stack recipe',
  'Part 7 — Data model',
  'Part 8 — Screens and states',
  'Part 9 — Rules, permissions and consent',
  'Part 10 — Performance and limits',
  'Part 11 — Verification',
  'Part 12 — Delivery and response format',
] as const;


export type AnswerValue = boolean | string;

export const AnswerValueSchema = z.union([z.boolean(), z.string().max(120)]);

export const BriefSchema = z.object({
  name: z.string().max(80),
  problem: z.string().max(600),
  users: z.string().max(400),
  goal: z.string().max(400),
});
export type Brief = z.infer<typeof BriefSchema>;

export const BuildSchema = z.object({
  pace: z.enum(PACE_IDS),
  animations: z.boolean(),
  subagents: z.boolean(),
  tool: z.enum(TOOL_IDS),
});
export type BuildOptions = z.infer<typeof BuildSchema>;

export const LookSchema = z.object({
  reference: z.string().max(40),
  accentFrom: z.string().max(40).nullable(),
});
export type LookChoice = z.infer<typeof LookSchema>;

export const DecisionSchema = z.object({
  id: z.string().max(60),
  at: z.string().max(40),
  bucket: z.enum(BUCKETS),
  question: z.string().max(240),
  choice: z.string().max(240),
  why: z.string().max(400),
  source: z.enum(['default', 'user']),
  mapsTo: z.string().max(160),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const DeltaSchema = z.object({
  number: z.number().int().min(1),
  input: z.string().max(600),
  summary: z.string().max(400),
  changed: z.array(z.string().max(200)).max(20),
  added: z.array(z.string().max(200)).max(20),
  removed: z.array(z.string().max(200)).max(20),
  relint: z.string().max(240),
});
export type Delta = z.infer<typeof DeltaSchema>;

export const VersionSchema = z.object({
  id: z.string().max(20),
  at: z.string().max(40),
  label: z.string().max(200),
  snapshot: z.unknown(),
});
export type Version = z.infer<typeof VersionSchema>;

export const SessionSchema = z.object({
  version: z.literal(3),
  id: z.string().min(1).max(80),
  createdAt: z.string().max(40),
  updatedAt: z.string().max(40),
  step: z.enum(STEP_IDS),
  depth: z.enum(DEPTH_IDS),
  raw: z.string().max(20000),
  source: z.enum(['paste', 'file', 'example']),
  brief: BriefSchema,
  extracted: z.boolean(),
  functions: z.array(z.string().max(80)).max(40),
  ownAdds: z.array(z.string().max(120)).max(12),
  nonGoals: z.array(z.string().max(180)).max(16),
  look: LookSchema,
  stackId: z.string().max(40),
  answers: z.record(z.string(), AnswerValueSchema),
  consents: z.record(z.string(), z.boolean()),
  build: BuildSchema,
  stream: z.object({
    editsLeft: z.number().int().min(0).max(20),
    totalEdits: z.number().int().min(0),
    versions: z.array(VersionSchema).max(30),
    lastDelta: DeltaSchema.nullable(),
  }),
  loop: z.object({
    turnIndex: z.number().int().min(0).max(60),
    approvals: z.record(z.string(), z.enum(['approved', 'changes'])),
    checkpoints: z.number().int().min(0).max(60),
  }),
  decisions: z.array(DecisionSchema).max(120),
});
export type Session = z.infer<typeof SessionSchema>;

/** Empty, valid session in the Dump step. Local only. */
export function emptySession(now = new Date().toISOString()): Session {
  return {
    version: 3,
    id: `s-${Math.random().toString(36).slice(2, 10)}`,
    createdAt: now,
    updatedAt: now,
    step: 'dump',
    depth: 'flow',
    raw: '',
    source: 'paste',
    brief: { name: '', problem: '', users: '', goal: '' },
    extracted: false,
    functions: ['capture'],
    ownAdds: [],
    nonGoals: [],
    look: { reference: 'night-instrument', accentFrom: null },
    stackId: 'local-web',
    answers: {},
    consents: {},
    build: { pace: 'balanced', animations: false, subagents: true, tool: 'chat' },
    stream: { editsLeft: 6, totalEdits: 0, versions: [], lastDelta: null },
    loop: { turnIndex: 0, approvals: {}, checkpoints: 0 },
    decisions: [],
  };
}
