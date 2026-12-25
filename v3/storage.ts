import { emptySession, SessionSchema, type Session } from './schema.ts';

export const STORAGE_KEY = 'vortex.v3.session';

function store(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Blocked storage: the session stays in memory.
  }
  return null;
}

/** Reads and validates the saved session. Bad or old data falls back to a fresh session. */
export function loadSession(): Session {
  const raw = store()?.getItem(STORAGE_KEY);
  if (!raw) return emptySession();
  try {
    const parsed = SessionSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall through to a fresh session.
  }
  return emptySession();
}

export function saveSession(session: Session): void {
  try {
    store()?.setItem(STORAGE_KEY, JSON.stringify({ ...session, updatedAt: new Date().toISOString() }));
  } catch {
    // Storage full or blocked: the in-memory session still works.
  }
}

export function clearSession(): void {
  try {
    store()?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Local JSON export for portability. No network, no secrets. */
export function exportSessionJson(session: Session): string {
  return `${JSON.stringify(session, null, 2)}\n`;
}

export function importSessionJson(text: string): { ok: true; session: Session } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const parsed = SessionSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: 'That file is not a Vortex v3 session.' };
  }
  return { ok: true, session: parsed.data };
}

export function snapshot(session: Session): Session {
  return JSON.parse(JSON.stringify(session)) as Session;
}
