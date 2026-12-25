import { CATALOG, catalogItem } from '../v3/catalog.ts';
import { ensureConsents, syncDecisions } from '../v3/linter.ts';
import { recommendStack } from '../v3/stacks.ts';
import { resolveTeamStack, type TeamStandards } from './team.ts';
import type { Session } from '../v3/schema.ts';

/** One editable line for Scope, built from the chosen functions and own adds. */
const SHORT_LABELS: Record<string, string> = { capture: 'Main capture' };

export function scopeFromFunctions(functionIds: string[], ownAdds: string[] = []): string {
  // Capture is always on, so it is not listed as its own scope item.
  const labels = functionIds.filter((id) => id !== 'capture').map((id) => SHORT_LABELS[id] ?? catalogItem(id)?.label ?? id).filter(Boolean);
  return [...labels, ...ownAdds].join(', ');
}

function matchFunction(token: string): string | null {
  const text = token.trim().toLowerCase();
  if (!text) return null;
  if (text === 'main capture') return 'capture';
  const exact = CATALOG.find((item) => item.label.toLowerCase() === text || item.id === text);
  if (exact) return exact.id;
  const keyword = CATALOG.filter((item) => !item.always).find((item) => item.keywords.test(text));
  return keyword ? keyword.id : null;
}

/**
 * Turns the edited Scope line back into functions and own adds.
 * Unknown phrases are kept word for word as own adds. Capture is always on.
 */
export function applyScope(session: Session, textRaw: string, team?: TeamStandards | null): Session {
  const tokens = textRaw
    .split(/[,;\n·]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 24);
  const functions = new Set<string>(['capture']);
  const ownAdds: string[] = [];
  tokens.forEach((token) => {
    const id = matchFunction(token);
    if (id) functions.add(id);
    else if (token.length >= 3 && ownAdds.length < 12 && !ownAdds.some((entry) => entry.toLowerCase() === token.toLowerCase())) {
      ownAdds.push(token.replace(/\s+/g, ' ').slice(0, 120));
    }
  });
  const functionIds = [...functions];
  const current = resolveTeamStack(session.stackId, team).base;
  const needsCli = functionIds.includes('cli');
  const needsServer = CATALOG.some((item) => functionIds.includes(item.id) && item.needsServer);
  const stackId = (needsCli && !current.caps.cli) || (needsServer && !current.caps.server) ? recommendStack(functionIds, session.raw) : session.stackId;
  return syncDecisions(ensureConsents({ ...session, functions: functionIds, ownAdds, stackId, updatedAt: new Date().toISOString() }));
}
