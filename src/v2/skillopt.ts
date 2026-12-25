/**
 * Local SkillOpt: small, plain, readable weights learned from real actions.
 * No model, no key, no network. The store lives in .vortex/skillopt.json.
 */
export interface LearningCounts {
  picks: number;
  clicks: number;
  mixes: number;
  edits: number;
  sendBacks: number;
  swaps: number;
  toolChanges: number;
}

export interface LearningEntry extends LearningCounts {
  byCategory: Record<string, LearningCounts>;
  lastAt: string;
}

export interface SkillOptState {
  version: 1;
  updatedAt: string;
  totalEvents: number;
  cards: Record<string, LearningEntry>;
  stacks: Record<string, LearningEntry>;
}

export type SkillOptEventType =
  | 'click'
  | 'pick'
  | 'mix'
  | 'summary-edit'
  | 'send-back'
  | 'stack-pick'
  | 'stack-swap'
  | 'stack-tool-remove'
  | 'stack-tool-add';

export interface SkillOptEvent {
  type: SkillOptEventType;
  cardId?: string;
  stackId?: string;
  ideaCategory?: string;
  at?: string;
}

export const SKILLOPT_EVENT_TYPES: SkillOptEventType[] = [
  'click',
  'pick',
  'mix',
  'summary-edit',
  'send-back',
  'stack-pick',
  'stack-swap',
  'stack-tool-remove',
  'stack-tool-add',
];

const COUNT_KEYS: Array<keyof LearningCounts> = ['picks', 'clicks', 'mixes', 'edits', 'sendBacks', 'swaps', 'toolChanges'];

const SIGNAL_WEIGHTS: Record<keyof LearningCounts, number> = {
  picks: 1.2,
  clicks: 0.15,
  mixes: 0.6,
  edits: 0.25,
  sendBacks: -0.45,
  swaps: 1.1,
  toolChanges: 0.6,
};

function zeroCounts(): LearningCounts {
  return { picks: 0, clicks: 0, mixes: 0, edits: 0, sendBacks: 0, swaps: 0, toolChanges: 0 };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function countOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function normalizeCounts(input: unknown): LearningCounts {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const out = zeroCounts();
  COUNT_KEYS.forEach((key) => {
    out[key] = countOrZero(source[key]);
  });
  return out;
}

function normalizeEntry(input: unknown, fallbackAt: string): LearningEntry {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const counts = normalizeCounts(source);
  const rawBy = source.byCategory && typeof source.byCategory === 'object' ? (source.byCategory as Record<string, unknown>) : {};
  const byCategory: Record<string, LearningCounts> = {};
  Object.keys(rawBy)
    .slice(0, 64)
    .forEach((category) => {
      const local = normalizeCounts(rawBy[category]);
      const hasSignal = COUNT_KEYS.some((key) => local[key] > 0);
      if (hasSignal) byCategory[category.slice(0, 32)] = local;
    });
  const lastAt = typeof source.lastAt === 'string' && source.lastAt.length > 0 ? source.lastAt : fallbackAt;
  return { ...counts, byCategory, lastAt };
}

function normalizeBucket(input: unknown, fallbackAt: string): Record<string, LearningEntry> {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const out: Record<string, LearningEntry> = {};
  Object.keys(source)
    .slice(0, 500)
    .forEach((id) => {
      const entry = normalizeEntry(source[id], fallbackAt);
      if (entry.lastAt !== '' || COUNT_KEYS.some((key) => entry[key] > 0)) out[id.slice(0, 80)] = entry;
    });
  return out;
}

export function emptySkillOpt(): SkillOptState {
  return { version: 1, updatedAt: '', totalEvents: 0, cards: {}, stacks: {} };
}

/** Reads only plain JSON shape; bad fields fall back to zero. */
export function normalizeSkillOpt(input: unknown): SkillOptState {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const updatedAt = typeof source.updatedAt === 'string' ? source.updatedAt : '';
  return {
    version: 1,
    updatedAt,
    totalEvents: countOrZero(source.totalEvents),
    cards: normalizeBucket(source.cards, updatedAt),
    stacks: normalizeBucket(source.stacks, updatedAt),
  };
}

export function isSkillOptEvent(input: unknown): input is SkillOptEvent {
  if (!input || typeof input !== 'object') return false;
  const source = input as Record<string, unknown>;
  if (typeof source.type !== 'string' || !(SKILLOPT_EVENT_TYPES as string[]).includes(source.type)) return false;
  if (source.cardId !== undefined && (typeof source.cardId !== 'string' || source.cardId.length === 0 || source.cardId.length > 80)) return false;
  if (source.stackId !== undefined && (typeof source.stackId !== 'string' || source.stackId.length === 0 || source.stackId.length > 80)) return false;
  if (source.ideaCategory !== undefined && (typeof source.ideaCategory !== 'string' || source.ideaCategory.length > 40)) return false;
  return true;
}

function cloneEntry(entry: LearningEntry, at: string): LearningEntry {
  if (!entry) return { ...zeroCounts(), byCategory: {}, lastAt: at };
  const byCategory: Record<string, LearningCounts> = {};
  Object.entries(entry.byCategory).forEach(([key, value]) => {
    byCategory[key] = { ...value };
  });
  return { ...entry, byCategory };
}

function categoryOf(event: SkillOptEvent): string {
  const raw = (event.ideaCategory ?? 'general').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return raw.slice(0, 32) || 'general';
}

function bump(entry: LearningEntry, keys: Array<keyof LearningCounts>, category: string, at: string): void {
  keys.forEach((key) => {
    entry[key] += 1;
  });
  const local = entry.byCategory[category] ?? zeroCounts();
  keys.forEach((key) => {
    local[key] += 1;
  });
  entry.byCategory[category] = local;
  entry.lastAt = at;
}

/** Adds one real user action to the learned state. Returns a new state. */
export function applySkillOptEvent(state: SkillOptState, event: SkillOptEvent): SkillOptState {
  const at = event.at && !Number.isNaN(Date.parse(event.at)) ? event.at : new Date().toISOString();
  const category = categoryOf(event);
  const next: SkillOptState = {
    ...state,
    cards: { ...state.cards },
    stacks: { ...state.stacks },
  };
  let changed = false;
  const card = (): LearningEntry | null => {
    if (!event.cardId) return null;
    if (!next.cards[event.cardId]) next.cards[event.cardId] = cloneEntry(next.cards[event.cardId], at);
    else if (next.cards[event.cardId] === state.cards[event.cardId]) next.cards[event.cardId] = cloneEntry(state.cards[event.cardId], at);
    return next.cards[event.cardId];
  };
  const stack = (): LearningEntry | null => {
    if (!event.stackId) return null;
    if (!next.stacks[event.stackId]) next.stacks[event.stackId] = cloneEntry(next.stacks[event.stackId], at);
    else if (next.stacks[event.stackId] === state.stacks[event.stackId]) next.stacks[event.stackId] = cloneEntry(state.stacks[event.stackId], at);
    return next.stacks[event.stackId];
  };

  switch (event.type) {
    case 'click': {
      const entry = card();
      if (entry) {
        bump(entry, ['clicks'], category, at);
        changed = true;
      }
      break;
    }
    case 'pick': {
      const entry = card();
      if (entry) {
        bump(entry, ['picks', 'clicks'], category, at);
        changed = true;
      }
      break;
    }
    case 'mix': {
      const entry = card();
      if (entry) {
        bump(entry, ['mixes'], category, at);
        changed = true;
      }
      break;
    }
    case 'summary-edit': {
      const cardEntry = card();
      if (cardEntry) {
        bump(cardEntry, ['edits'], category, at);
        changed = true;
      }
      const stackEntry = stack();
      if (stackEntry) {
        bump(stackEntry, ['edits'], category, at);
        changed = true;
      }
      break;
    }
    case 'send-back': {
      const cardEntry = card();
      if (cardEntry) {
        bump(cardEntry, ['sendBacks'], category, at);
        changed = true;
      }
      const stackEntry = stack();
      if (stackEntry) {
        bump(stackEntry, ['sendBacks'], category, at);
        changed = true;
      }
      break;
    }
    case 'stack-pick': {
      const entry = stack();
      if (entry) {
        bump(entry, ['picks'], category, at);
        changed = true;
      }
      break;
    }
    case 'stack-swap': {
      const entry = stack();
      if (entry) {
        bump(entry, ['swaps'], category, at);
        changed = true;
      }
      break;
    }
    case 'stack-tool-remove':
    case 'stack-tool-add': {
      const entry = stack();
      if (entry) {
        bump(entry, ['toolChanges'], category, at);
        changed = true;
      }
      break;
    }
    default:
      break;
  }

  if (!changed) return state;
  next.totalEvents = state.totalEvents + 1;
  next.updatedAt = at;
  return next;
}

function weightedSignal(counts: LearningCounts): number {
  let total = 0;
  COUNT_KEYS.forEach((key) => {
    total += counts[key] * SIGNAL_WEIGHTS[key];
  });
  return round2(total);
}

function scoreEntry(entry: LearningEntry | undefined, category: string): number {
  if (!entry) return 0;
  const local = entry.byCategory[category] ?? zeroCounts();
  return round2(weightedSignal(local) * 1.3 + weightedSignal(entry) * 0.35);
}

/** Learned score added on top of idea-match score. Zero means no history yet. */
export function cardLearnedScore(state: SkillOptState | null | undefined, cardId: string, category: string): number {
  if (!state) return 0;
  return scoreEntry(state.cards[cardId], category);
}

export function stackLearnedScore(state: SkillOptState | null | undefined, stackId: string, category: string): number {
  if (!state) return 0;
  return scoreEntry(state.stacks[stackId], category);
}

function times(count: number): string {
  if (count === 1) return 'once';
  if (count === 2) return 'twice';
  return `${count} times`;
}

function cardReasonFrom(counts: LearningCounts, suffix: string): string {
  if (counts.picks > 0) return `picked ${times(counts.picks)} ${suffix}`;
  if (counts.mixes > 0) return `mixed in ${times(counts.mixes)} ${suffix}`;
  if (counts.edits > 0) return `summary edited ${times(counts.edits)} ${suffix}`;
  if (counts.clicks > 0) return `clicked ${times(counts.clicks)} ${suffix}`;
  if (counts.sendBacks > 0) return `sent back ${times(counts.sendBacks)} ${suffix}`;
  return '';
}

function stackReasonFrom(counts: LearningCounts, suffix: string): string {
  if (counts.picks > 0) return `chosen ${times(counts.picks)} ${suffix}`;
  if (counts.swaps > 0) return `swapped in ${times(counts.swaps)} ${suffix}`;
  if (counts.toolChanges > 0) return `tools changed ${times(counts.toolChanges)} ${suffix}`;
  if (counts.edits > 0) return `summary edited ${times(counts.edits)} ${suffix}`;
  if (counts.sendBacks > 0) return `sent back ${times(counts.sendBacks)} ${suffix}`;
  return '';
}

/** Short plain reason that names the real signal. Empty when there is no history. */
export function cardLearnedReason(state: SkillOptState | null | undefined, cardId: string, category: string): string {
  const entry = state?.cards[cardId];
  if (!entry) return '';
  const local = entry.byCategory[category];
  if (local) {
    const localReason = cardReasonFrom(local, `for ${category} ideas`);
    if (localReason) return localReason;
  }
  return cardReasonFrom(entry, 'across ideas');
}

export function stackLearnedReason(state: SkillOptState | null | undefined, stackId: string, category: string): string {
  const entry = state?.stacks[stackId];
  if (!entry) return '';
  const local = entry.byCategory[category];
  if (local) {
    const localReason = stackReasonFrom(local, `for ${category} ideas`);
    if (localReason) return localReason;
  }
  return stackReasonFrom(entry, 'across ideas');
}

/** Best learned stack for this idea when it has a real positive score; null keeps the rule pick. */
export function bestLearnedStack(
  state: SkillOptState | null | undefined,
  category: string,
  stackIds: string[],
): { id: string; score: number } | null {
  if (!state) return null;
  let best: { id: string; score: number } | null = null;
  stackIds.forEach((id) => {
    const score = stackLearnedScore(state, id, category);
    if (score >= 1.5 && (!best || score > best.score)) best = { id, score };
  });
  return best;
}

export function hasLearning(state: SkillOptState | null | undefined): boolean {
  return Boolean(state && state.totalEvents > 0);
}
