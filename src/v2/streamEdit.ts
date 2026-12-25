import type { Session } from '../v3/schema.ts';

export interface DiffLine {
  type: 'add' | 'del';
  text: string;
  oldNo?: number;
  newNo?: number;
}

export interface EditOutcome {
  ok: boolean;
  session: Session;
  summary: string;
  error?: string;
  source: 'local' | 'model';
}

export interface ChangeEntry {
  id: string;
  instruction: string;
  summary: string;
  diff: DiffLine[];
  source: 'local' | 'model';
  kind: 'edit' | 'lint';
  beforeSession: Session;
  accepted: boolean;
}

/** Line-level LCS diff. Returns only changed lines with their old and new line numbers. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const n = a.length;
  const m = b.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: a[i], oldNo: i + 1 });
      i += 1;
    } else {
      out.push({ type: 'add', text: b[j], newNo: j + 1 });
      j += 1;
    }
  }
  while (i < n) {
    out.push({ type: 'del', text: a[i], oldNo: i + 1 });
    i += 1;
  }
  while (j < m) {
    out.push({ type: 'add', text: b[j], newNo: j + 1 });
    j += 1;
  }
  return out;
}

function tidy(value: string): string {
  let text = value.replace(/\s+/g, ' ').trim();
  text = text.replace(/^["'`]|["'`]$/g, '').replace(/[.!?]+$/, '').trim();
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Local stream edit rules. Always available, no key, no network.
 * Each rule edits the session, so the next compile is the only prompt that changes.
 */
export function applyLocalEdit(session: Session, instruction: string): EditOutcome {
  const text = instruction.replace(/\s+/g, ' ').trim();
  if (text.length < 2) {
    return { ok: false, session, summary: '', error: 'Type an edit in plain English first.', source: 'local' };
  }

  const rename = text.match(/^(?:rename(?:\s+(?:it|the\s+(?:app|product|site|page)))?\s+to|call\s+it|change\s+(?:the\s+)?name\s+to)\s+(.+)$/i);
  if (rename) {
    const name = tidy(rename[1]).slice(0, 80);
    if (!name) return { ok: false, session, summary: '', error: 'Add a name after the rename.', source: 'local' };
    const old = session.brief.name.trim();
    if (name === old) return { ok: true, session, summary: `The product is already called ${name}.`, source: 'local' };
    const swap = (value: string) => (old ? value.replace(new RegExp(escapeRegExp(old), 'gi'), name) : value);
    const next: Session = {
      ...session,
      brief: {
        ...session.brief,
        name,
        problem: swap(session.brief.problem),
        users: swap(session.brief.users),
        goal: swap(session.brief.goal),
      },
      ownAdds: session.ownAdds.map(swap),
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, session: next, summary: `Renamed ${old || 'the product'} to ${name}.`, source: 'local' };
  }

  const add = text.match(/^(?:add|also|include|put|make\s+sure(?:\s+to)?|remember\s+to|don'?t\s+forget(?:\s+to)?)\s+(.+)$/i);
  if (add) {
    const requirement = tidy(add[1]);
    if (!requirement) return { ok: false, session, summary: '', error: 'Add what you want after the first word.', source: 'local' };
    if (session.ownAdds.some((item) => item.toLowerCase() === requirement.toLowerCase())) {
      return { ok: false, session, summary: '', error: 'That requirement is already in Scope.', source: 'local' };
    }
    const next: Session = {
      ...session,
      ownAdds: [...session.ownAdds, requirement],
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, session: next, summary: `Added to Scope: ${requirement}.`, source: 'local' };
  }

  const remove = text.match(/^(?:remove|drop|cut|delete|stop|no\s+more|without|get\s+rid\s+of)\s+(.+)$/i);
  if (remove) {
    const target = tidy(remove[1]);
    if (!target) return { ok: false, session, summary: '', error: 'Add what you want to remove after the first word.', source: 'local' };
    if (session.nonGoals.some((item) => item.toLowerCase().includes(target.toLowerCase()))) {
      return { ok: false, session, summary: '', error: 'That is already in Non-goals.', source: 'local' };
    }
    const ownAdds = session.ownAdds.filter((item) => !item.toLowerCase().includes(target.toLowerCase()));
    const nonGoal = `No ${target.charAt(0).toLowerCase()}${target.slice(1)} in v1.`;
    const next: Session = {
      ...session,
      ownAdds,
      nonGoals: [...session.nonGoals, nonGoal],
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, session: next, summary: `Added to Non-goals: ${nonGoal}`, source: 'local' };
  }

  if (/^(?:rename|call\s+it|change\s+(?:the\s+)?name\s+to|add|also|include|remove|drop|cut|delete|stop|without)\b/i.test(text) && text.split(/\s+/).length <= 2) {
    return { ok: false, session, summary: '', error: 'Add what you want after the first word. For example: rename to Comb Studio.', source: 'local' };
  }

  // Any other plain-English edit becomes a concrete requirement in Scope.
  const requirement = tidy(text);
  if (session.ownAdds.some((item) => item.toLowerCase() === requirement.toLowerCase())) {
    return { ok: false, session, summary: '', error: 'That requirement is already in Scope.', source: 'local' };
  }
  const next: Session = {
    ...session,
    ownAdds: [...session.ownAdds, requirement],
    updatedAt: new Date().toISOString(),
  };
  return { ok: true, session: next, summary: `Added requirement to Scope: ${requirement}.`, source: 'local' };
}
