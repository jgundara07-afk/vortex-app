import { SessionSchema, type Session } from '../v3/schema.ts';
import type { SourceKind, V2Question } from './contracts.ts';

export const V2_STORAGE_KEY = 'vortex.v2.state';

export interface V2Saved {
  raw: string;
  session: Session;
  dial: number;
  ready: boolean;
  scopeText: string;
  source: { kind: SourceKind; model?: string };
  questions: V2Question[];
}

export function loadV2(): V2Saved | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const text = window.localStorage.getItem(V2_STORAGE_KEY);
    if (!text) return null;
    const data = JSON.parse(text) as Partial<V2Saved>;
    const session = SessionSchema.safeParse(data.session);
    if (!session.success || typeof data.raw !== 'string') return null;
    return {
      raw: data.raw.slice(0, 20000),
      session: session.data,
      dial: typeof data.dial === 'number' ? Math.min(10, Math.max(0, Math.round(data.dial))) : 4,
      ready: Boolean(data.ready),
      scopeText: typeof data.scopeText === 'string' ? data.scopeText : '',
      source: data.source && data.source.kind === 'model' ? { kind: 'model', model: data.source.model } : { kind: 'local' },
      questions: Array.isArray(data.questions) ? data.questions.filter((q) => q && (q.id === 'name' || q.id === 'users' || q.id === 'goal' || q.id === 'scope')).slice(0, 3) : [],
    };
  } catch {
    return null;
  }
}

export function saveV2(saved: V2Saved): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(saved));
    }
  } catch {
    // Storage blocked: the screen still works in memory.
  }
}
