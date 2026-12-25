import { REFERENCES, suggestReference } from '../content/references.ts';
import { CATALOG, type CatalogItem } from './catalog.ts';
import { compileSession } from './compile.ts';
import { evaluate, syncDecisions } from './linter.ts';
import { SessionSchema, TOOL_LABELS, type Delta, type Session } from './schema.ts';
import { snapshot } from './storage.ts';

export const EDIT_BUDGET = 6;

export const EDIT_HINTS =
  'Try: add payments · drop accounts · rename to Ledger · use Warm ledger · accent from Swiss grid · for OpenCode · make it faster · never send email';

export interface EditSuccess {
  ok: true;
  session: Session;
  delta: Delta;
}

export interface EditFailure {
  ok: false;
  error: string;
  hint: string;
}

export type EditResult = EditSuccess | EditFailure;

function cleanInput(input: string): string {
  return input.replace(/\s+/g, ' ').trim().slice(0, 300);
}

function cleanName(raw: string): string {
  const name = raw
    .replace(/^["'“‘]|["'”’.!?]+$/g, '')
    .replace(/[.,;:!?]+$/, '')
    .trim()
    .slice(0, 60);
  if (!name) return '';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function matchItems(text: string): CatalogItem[] {
  const lower = text.toLowerCase();
  return CATALOG.filter((item) => !item.always && item.keywords.test(lower));
}

function itemDelta(item: CatalogItem, verb: 'add' | 'remove'): string[] {
  if (verb === 'add') {
    const lines = [`Function: ${item.label}`];
    if (item.screens.length > 0) lines.push(`Screen: ${item.screens[0]}`);
    return lines;
  }
  const lines = [`Function: ${item.label}`];
  if (item.screens.length > 0) lines.push(`Screen: ${item.screens[0]} (delete it)`);
  if (item.entity) lines.push(`Data noun: ${item.entity.name} (delete it)`);
  lines.push(`Check for ${item.label} (delete it)`);
  return lines;
}

function cleanNonGoal(clause: string): string {
  let text = clause
    .replace(/\b(?:any|more|real|third[- ]party)\s+/i, '')
    .replace(/[.!?,;:]+$/, '')
    .trim();
  if (!text) return '';
  if (/\b(e-?mails?|reminders?|notifications?)\b/i.test(text) && /\b(send|sending|emails?|reminders?|notifications?)\b/i.test(text)) {
    return 'No email or push reminders in v1.';
  }
  if (/\bpayments?\b|\bcharge\b/i.test(text) && /\b(charge|charges|payments?|pay)\b/i.test(text)) return 'No payments or checkout in v1.';
  text = text.replace(/^(?:send|sending|store|storing|allow|allowing|have|having|use|using|add|adding)\s+/i, '');
  text = text.charAt(0).toUpperCase() + text.slice(1);
  return `No ${text} in v1.`;
}

function stripForSnapshot(session: Session): Session {
  const copy = snapshot(session);
  return { ...copy, stream: { ...copy.stream, versions: [], lastDelta: null } };
}

/**
 * Stream edit: maps one plain sentence to local changes, keeps a version checkpoint,
 * builds a delta prompt with a delete list, and re-runs the linter.
 */
export function applyStreamEdit(session: Session, inputRaw: string): EditResult {
  const input = cleanInput(inputRaw);
  if (input.length < 3) return { ok: false, error: 'Type what you want to change.', hint: EDIT_HINTS };
  if (session.stream.editsLeft <= 0) {
    return {
      ok: false,
      error: `Edit budget reached (${EDIT_BUDGET} edits). Revert a version or start a new session.`,
      hint: 'Revert one version in History to get its edit slot back.',
    };
  }

  const next = snapshot(session);
  const lower = input.toLowerCase();
  const changed: string[] = [];
  const added: string[] = [];
  const removed: string[] = [];
  const actions: string[] = [];
  const has = (id: string) => next.functions.includes(id);

  // 1. Rename.
  const rename = input.match(/^(?:rename|call|name)\b.*?\b(?:to|it)\s+(.+)$/i);
  if (rename) {
    const name = cleanName(rename[1]);
    if (name && name !== next.brief.name) {
      changed.push(`Name: ${next.brief.name || 'Untitled'} → ${name}`);
      actions.push(`renamed to ${name}`);
      next.brief.name = name;
    }
  }

  // 2. Design reference, accent mix, accent drop.
  const accentMatch = lower.match(/accent\s+(?:from|of)\s+([a-z ]+)/);
  const refsMentioned = REFERENCES.filter((ref) => lower.includes(ref.name.toLowerCase()));
  if (refsMentioned.length > 0) {
    if (accentMatch) {
      const accentRef = refsMentioned.find((ref) => accentMatch[1].includes(ref.name.toLowerCase()));
      if (accentRef && next.look.accentFrom !== accentRef.id) {
        changed.push(`Accent: ${next.look.accentFrom ? REFERENCES.find((ref) => ref.id === next.look.accentFrom)?.name : 'own'} → ${accentRef.name}`);
        actions.push(`accent from ${accentRef.name}`);
        next.look.accentFrom = accentRef.id;
      }
      const base = refsMentioned.find((ref) => ref.id !== accentRef?.id);
      if (base && base.id !== next.look.reference) {
        const old = REFERENCES.find((ref) => ref.id === next.look.reference)?.name ?? next.look.reference;
        changed.push(`Look: ${old} → ${base.name}`);
        actions.push(`look ${base.name}`);
        next.look.reference = base.id;
      }
    } else if (/\baccent\b/.test(lower)) {
      const accentRef = refsMentioned[0];
      if (next.look.accentFrom !== accentRef.id) {
        changed.push(`Accent: → ${accentRef.name}`);
        actions.push(`accent from ${accentRef.name}`);
        next.look.accentFrom = accentRef.id;
      }
    } else {
      const ref = refsMentioned[0];
      if (ref.id !== next.look.reference) {
        const old = REFERENCES.find((item) => item.id === next.look.reference)?.name ?? next.look.reference;
        changed.push(`Look: ${old} → ${ref.name}`);
        actions.push(`look ${ref.name}`);
        next.look.reference = ref.id;
        if (next.look.accentFrom === ref.id) next.look.accentFrom = null;
      }
    }
  } else if (/\b(?:drop|remove|clear|own)\s+(?:the\s+)?accent\b|\bno accent mix\b/.test(lower)) {
    if (next.look.accentFrom) {
      changed.push(`Accent: dropped ${REFERENCES.find((ref) => ref.id === next.look.accentFrom)?.name ?? ''}`);
      actions.push('own accent');
      next.look.accentFrom = null;
    }
  } else if (/\b(?:look|style|design|feel)\b/.test(lower) && !rename && !/\b(simpler|smaller)\b/.test(lower)) {
    const suggested = suggestReference(lower);
    if (suggested !== next.look.reference) {
      const old = REFERENCES.find((ref) => ref.id === next.look.reference)?.name ?? next.look.reference;
      const ref = REFERENCES.find((item) => item.id === suggested);
      if (ref) {
        changed.push(`Look: ${old} → ${ref.name}`);
        actions.push(`look ${ref.name}`);
        next.look.reference = ref.id;
      }
    }
  }

  // 3. Target tool.
  const toolMatch = lower.match(/\b(?:for|in|use|to)\s+(chatgpt|chat|claude(?:\s+code)?|opencode|codex|freebuff)\b/);
  if (toolMatch) {
    const raw = toolMatch[1].replace(/\s+/g, ' ');
    const tool = raw === 'chatgpt' || raw === 'chat' ? 'chat' : raw.startsWith('claude') ? 'claude' : (raw as Session['build']['tool']);
    if (tool !== next.build.tool) {
      changed.push(`Tool: ${TOOL_LABELS[next.build.tool]} → ${TOOL_LABELS[tool]}`);
      actions.push(`tool ${TOOL_LABELS[tool]}`);
      next.build.tool = tool;
    }
  }

  // 4. Pace and animations.
  if (/\b(?:faster|fast|cheaper|fewer tokens|quick pass)\b/.test(lower) && next.build.pace !== 'fast') {
    changed.push(`Pace: ${next.build.pace} → fast`);
    actions.push('pace fast');
    next.build.pace = 'fast';
  } else if (/\b(?:deeper|deep|thorough|careful|second review)\b/.test(lower) && next.build.pace !== 'deep') {
    changed.push(`Pace: ${next.build.pace} → deep`);
    actions.push('pace deep');
    next.build.pace = 'deep';
  } else if (/\bbalanced\b/.test(lower) && next.build.pace !== 'balanced') {
    changed.push(`Pace: ${next.build.pace} → balanced`);
    actions.push('pace balanced');
    next.build.pace = 'balanced';
  }
  if (/\b(?:no|off|without)\s+(?:extra\s+)?animations?\b/.test(lower) && next.build.animations) {
    changed.push('Animations: on → off');
    actions.push('animations off');
    next.build.animations = false;
  } else if (/\b(?:extra|more|add|on|with)\s+(?:extra\s+)?animations?\b/.test(lower) && !next.build.animations) {
    changed.push('Animations: off → on');
    actions.push('animations on');
    next.build.animations = true;
  }

  // 5. Remove functions first, so "drop payments" never lands as a non-goal.
  const removeVerb = /\b(?:remove|drop|cut|skip|without|no more|stop|delete|get rid of)\b/i.test(lower);
  const addVerb = /\b(?:add|also|include|allow|need|needs|want|with|support)\b/i.test(lower);
  const matched = matchItems(lower);
  if (removeVerb) {
    matched.forEach((item) => {
      if (!has(item.id)) return;
      next.functions = next.functions.filter((id) => id !== item.id);
      removed.push(...itemDelta(item, 'remove'));
      actions.push(`dropped ${item.label}`);
    });
  } else if (addVerb && matched.length > 0) {
    matched.forEach((item) => {
      if (has(item.id)) return;
      next.functions.push(item.id);
      added.push(...itemDelta(item, 'add'));
      added.push(`Check: ${item.check}`);
      actions.push(`added ${item.label}`);
    });
  }

  // 6. "Make it simpler" drops optional functions.
  if (/\b(?:simpler|smaller|trim|cut scope|less scope|mvp|minimal)\b/i.test(lower)) {
    const optional = next.functions.filter((id) => id !== 'capture');
    optional.forEach((id) => {
      const item = CATALOG.find((entry) => entry.id === id);
      if (!item) return;
      next.functions = next.functions.filter((entry) => entry !== id);
      removed.push(...itemDelta(item, 'remove'));
      actions.push(`dropped ${item.label}`);
    });
  }

  // 7. Non-goals ("never send email", "no ads").
  const nonGoalMatch = input.match(/\b(?:never|no|must not|should not|don'?t)\s+(.{3,90})/i);
  if (nonGoalMatch && !(removeVerb && matched.length > 0) && !/\b(?:animations?|accent)\b/i.test(nonGoalMatch[1])) {
    const line = cleanNonGoal(nonGoalMatch[1]);
    if (line && !next.nonGoals.some((goal) => goal.toLowerCase() === line.toLowerCase())) {
      next.nonGoals.push(line);
      added.push(`Non-goal: ${line}`);
      actions.push(`non-goal “${line}”`);
    }
  }

  // 8. Fallback: own add.
  const ownMatch = input.match(/^(?:add|also add|include)\s+(.{3,90})$/i);
  if (ownMatch && matched.length === 0 && actions.length === 0) {
    const text = ownMatch[1].replace(/[.!?]+$/, '').trim();
    if (next.ownAdds.length >= 12) return { ok: false, error: 'Own adds are full (12). Remove one in Shape first.', hint: EDIT_HINTS };
    if (text.length >= 3 && !next.ownAdds.some((entry) => entry.toLowerCase() === text.toLowerCase())) {
      next.ownAdds.push(text);
      added.push(`Own add: ${text}`);
      added.push(`Check: Own add — ${text}: a person can finish this end to end.`);
      actions.push(`own add “${text}”`);
    }
  }

  if (!next.functions.includes('capture')) next.functions.unshift('capture');

  if (changed.length + added.length + removed.length === 0) {
    return { ok: false, error: 'I could not map that edit, so nothing changed and no edit was used.', hint: EDIT_HINTS };
  }

  const number = session.stream.totalEdits + 1;
  const version = {
    id: `v${number}`,
    at: new Date().toISOString(),
    label: `v${number} — before “${input.slice(0, 60)}”`,
    snapshot: stripForSnapshot(session),
  };
  const synced = syncDecisions(next);
  const ev = evaluate(synced);
  const compiled = compileSession(synced);
  const lintFails = compiled.lint.filter((check) => !check.pass);
  const relint =
    ev.conflicts.length > 0
      ? `Re-lint: ${ev.conflicts.length} conflict(s) between Scope and Non-goals. Resolve in Decide.`
      : ev.gaps === 0 && lintFails.length === 0
        ? 'Re-lint: pass — 0 open questions, 10 of 10 linter checks pass.'
        : `Re-lint: ${ev.gaps} open question(s), ${lintFails.length} linter check(s) failing.`;

  const delta: Delta = {
    number,
    input,
    summary: `Edit ${number}: ${actions.join('; ')}.`,
    changed,
    added: [...new Set(added)],
    removed: [...new Set(removed)],
    relint,
  };
  const updated: Session = {
    ...synced,
    updatedAt: new Date().toISOString(),
    stream: {
      editsLeft: session.stream.editsLeft - 1,
      totalEdits: number,
      versions: [...session.stream.versions, version].slice(-30),
      lastDelta: delta,
    },
  };
  return { ok: true, session: updated, delta };
}

/** Restores the snapshot saved before an edit. The edit slot comes back. */
export function revertToVersion(session: Session, versionId: string): Session {
  const version = session.stream.versions.find((entry) => entry.id === versionId);
  if (!version) return session;
  const parsed = SessionSchema.safeParse(version.snapshot);
  if (!parsed.success) return session;
  const restored = parsed.data;
  return {
    ...restored,
    updatedAt: new Date().toISOString(),
    stream: {
      ...restored.stream,
      editsLeft: Math.min(EDIT_BUDGET, restored.stream.editsLeft),
      totalEdits: session.stream.totalEdits,
      versions: session.stream.versions,
      lastDelta: null,
    },
  };
}

/** The delta prompt shown after an edit. It always carries a delete list. */
export function deltaPromptText(session: Session): string {
  const delta = session.stream.lastDelta;
  if (!delta) return '';
  const compiled = compileSession(session);
  const wrapper = TOOL_LABELS[session.build.tool];
  const del = delta.removed.length > 0 ? delta.removed.map((line) => `- ${line}`) : ['- Nothing is deleted in this edit.'];
  return [
    `# Delta prompt — ${compiled.title} (edit ${delta.number})`,
    '',
    `> Target tool: ${wrapper}. Apply only this change to the existing build. Do not rebuild what already works.`,
    `> Source: “${delta.input}”`,
    '',
    '## Delete list',
    ...del,
    '',
    '## Add',
    ...(delta.added.length > 0 ? delta.added.map((line) => `- ${line}`) : ['- Nothing new is added.']),
    '',
    '## Change',
    ...(delta.changed.length > 0 ? delta.changed.map((line) => `- ${line}`) : ['- No existing lines change.']),
    '',
    '## Re-lint',
    delta.relint,
    '',
    '## After the change',
    'Run the checks in Part 11 of the current prompt again. Reply with files changed, commands and exit codes, and which acceptance checks pass.',
  ].join('\n');
}

export { compileSession };
