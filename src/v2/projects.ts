import { deriveNameFromIdea } from './infer.ts';
import type { Answers, DesignPicks } from './designEngine.ts';

/** Recent projects on this device only. Nothing is sent anywhere. */
export const PROJECTS_KEY = 'vortex.projects.recent';
export const PROJECT_LIMIT = 8;

export interface RecentProject {
  id: string;
  name: string;
  idea: string;
  folder: string;
  screen: string;
  answers: Answers;
  picks: DesignPicks;
  updatedAt: string;
}

type ProjectStore = Pick<Storage, 'getItem' | 'setItem'>;

function storeOf(storage?: ProjectStore): ProjectStore | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Storage can be blocked. Home then shows the empty state for this session.
  }
  return null;
}

/** Plain project name read from the idea. Never a technical label. */
export function projectNameFromIdea(idea: string): string {
  const text = String(idea ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return 'New idea';
  const derived = deriveNameFromIdea(text);
  if (derived && derived.length >= 2 && !/^(i want|i need|an app|app|my app|website|site|new idea|build)\b/i.test(derived)) {
    return derived.slice(0, 60);
  }
  const bare = text
    .replace(/^(?:i\s+(?:want|need|would like|'d like)\s+to\s+(?:build|make|create|have)\s+|i\s+(?:want|need)\s+(?:an?\s+)?(?:app|site|website|tool|page)?\s*|(?:please\s+)?(?:build|make|create)\s+(?:me\s+)?(?:an?\s+)?(?:app|site|website|tool|page)?\s*)/i, '')
    .replace(/^for\s+/i, '')
    .replace(/\b(?:that|which|where|who)\b.*$/i, '')
    .replace(/[.!?]+$/, '')
    .trim();
  const words = (bare || text).split(' ').slice(0, 6).join(' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`.slice(0, 60);
}

export function projectIdFor(idea: string, folder: string): string {
  return `${folder || 'browser'}:${String(idea ?? '').trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

/** Plain words for when a project was last touched. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return 'recently';
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  const date = new Date(then);
  const day = date.getDate();
  const month = date.toLocaleDateString('en-GB', { month: 'short' });
  return `on ${day} ${month}`;
}

function isProject(value: unknown): value is RecentProject {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<RecentProject>;
  return typeof item.id === 'string' && typeof item.idea === 'string' && typeof item.updatedAt === 'string'
    && Boolean(item.answers && typeof item.answers === 'object')
    && Boolean(item.picks && typeof item.picks === 'object');
}

export function readRecentProjects(storage?: ProjectStore): RecentProject[] {
  const store = storeOf(storage);
  if (!store) return [];
  try {
    const parsed = JSON.parse(store.getItem(PROJECTS_KEY) ?? '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isProject).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, PROJECT_LIMIT);
  } catch {
    return [];
  }
}

export function saveRecentProject(project: Omit<RecentProject, 'updatedAt'> & { updatedAt?: string }, storage?: ProjectStore): RecentProject[] {
  const store = storeOf(storage);
  const list = readRecentProjects(storage);
  const entry: RecentProject = { ...project, updatedAt: project.updatedAt ?? new Date().toISOString() };
  const next = [entry, ...list.filter((item) => item.id !== entry.id)]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, PROJECT_LIMIT);
  if (store) {
    try { store.setItem(PROJECTS_KEY, JSON.stringify(next)); } catch { /* storage blocked: list stays in memory for this turn */ }
  }
  return next;
}

export function removeRecentProject(id: string, storage?: ProjectStore): RecentProject[] {
  const store = storeOf(storage);
  const next = readRecentProjects(storage).filter((item) => item.id !== id);
  if (store) {
    try { store.setItem(PROJECTS_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  return next;
}

/** Screens a saved project can reopen on. Anything else opens on the review screen. */
const REOPEN_SCREENS = new Set(['question', 'readback', 'look', 'plan', 'build', 'ending', 'dump']);
export function reopenScreen(screen: string): string {
  return REOPEN_SCREENS.has(screen) ? screen : 'readback';
}
