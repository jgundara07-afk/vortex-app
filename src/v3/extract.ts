import { suggestReference } from '../content/references.ts';
import { CATALOG, deriveObject, proposedNonGoals } from './catalog.ts';
import { recommendStack } from './stacks.ts';
import type { Brief, Session } from './schema.ts';

export const RAW_LIMIT = 20000;

export interface ExtractResult {
  brief: Brief;
  functions: string[];
  nonGoals: string[];
  look: string;
  object: string;
  found: string[];
  truncated: boolean;
}

export const EXAMPLES: Array<{ id: string; label: string; line: string; text: string }> = [
  {
    id: 'barber',
    label: 'Chair & Comb',
    line: 'One-chair barber booking with deposits',
    text:
      'I want to build a booking page for my barber shop, Chair & Comb. It has one chair. Clients should book a cut and pay a deposit from their phone so they stop texting back and forth. The barber needs to see the day in one list and get a reminder before each booking. No ads or tracking. Warm, friendly look. Done when a client books and pays in under two minutes.',
  },
  {
    id: 'ledger',
    label: 'Ledger',
    line: 'Freelance expense tracker with CSV export',
    text:
      'A small expense tracker called Ledger for freelancers to log receipts from their phone. They add an expense, attach a photo of the receipt, search past ones, and export a CSV for tax time. No accounts, no bank connections, no ads. Clean paper look. Done when a freelancer logs a receipt in 20 seconds and exports the month.',
  },
  {
    id: 'noteclip',
    label: 'Noteclip',
    line: 'Terminal command for quick notes',
    text:
      'A command line tool called Noteclip for developers who live in the terminal. One command saves a note from the shell and another lists or searches notes. It runs offline and stores notes as plain markdown files. No cloud, no accounts, no telemetry. Dark instrument look. Done when `noteclip "ship it"` saves a line and `noteclip list` shows it.',
  },
];

function stripMarkdown(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/(\*\*|__|`)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function cap(text: string): string {
  const t = oneLine(text).replace(/^[\s•*\-–—:]+/, '');
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function sentence(text: string): string {
  const t = cap(text).replace(/[,;:\s]+$/, '');
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > max * 0.6 ? space : max).replace(/[,;:.\s]+$/, '')}…`;
}

function labelled(text: string, labels: string[]): string {
  const pattern = new RegExp(`^(?:${labels.join('|')})\\s*[:–—-]\\s*(.+)$`, 'im');
  const match = text.match(pattern);
  return match ? oneLine(match[1]).replace(/^[\s•*-]+/, '') : '';
}

function leadVerb(text: string): string {
  return oneLine(text).replace(
    /^(?:i\s+(?:want|need|would like|'d like)\s+to\s+(?:build|make|create|have)\s+|(?:please\s+)?(?:build|make|create|design)\s+(?:me\s+)?)/i,
    '',
  );
}

export function findName(raw: string, text: string): string {
  const heading = raw.match(/^#\s+(.+?)\s*$/m);
  if (heading) {
    const cleaned = heading[1].replace(/\s*[—–-]\s*(?:product\s+)?(?:spec|brief|idea|notes?|overview)\s*$/i, '').trim();
    if (cleaned.length >= 2 && !/^(brief|idea|project|notes?|spec|overview|untitled)$/i.test(cleaned)) return clip(cleaned, 60);
  }
  const called = text.match(/\b(?:called|named)\s+["'“]?([A-Za-z0-9][A-Za-z0-9&'’ -]{1,38}?)(?=["'”.,!?\n]|\s+(?:is|for|that|which|to)\b|$)/i);
  if (called) {
    const name = oneLine(called[1]).replace(/[.,;:!?]+$/, '');
    if (name.length >= 2 && !/^(it|this|that|my|a|an|the)$/i.test(name)) return clip(cap(name), 60);
  }
  // Appositive name: "for my barber shop, Chair & Comb." or "an app for my studio, North Light."
  const appositive = text.match(
    /\b(?:shop|store|studio|salon|practice|app|site|tool|service|brand|page|tracker|planner|journal|club),\s+([A-Z][A-Za-z0-9&'’ -]{1,38}?)(?=[.!?\n]|,\s|\s+(?:is|for|that|which)\b)/,
  );
  if (appositive) {
    const name = oneLine(appositive[1]).replace(/[.,;:!?]+$/, '');
    if (name.length >= 2 && !/^(?:a|an|the|my|our|this|that|it)$/i.test(name)) return clip(name, 60);
  }
  // Name right after the shop/business word, no comma: "my barber shop Chair & Comb, clients..."
  const afterShop = text.match(
    /\b(?:shop|salon|studio|store|clinic|practice|cafe|bar|gym|club|business)\s+([A-Z][A-Za-z0-9&'’]*(?:\s+(?:&|[A-Z][A-Za-z0-9&'’]*)){0,3})(?=[,.\n]|\s+(?:is|for|that|which|and|where|clients?|customers?)\b)/,
  );
  if (afterShop) {
    const name = oneLine(afterShop[1]).replace(/[.,;:!?]+$/, '');
    if (name.length >= 2 && !/^(?:a|an|the|my|our|this|that|it)$/i.test(name)) return clip(name, 60);
  }
  const isA = text.match(/^([A-Z][A-Za-z0-9&'’ -]{1,34}?)\s+(?:is|helps|lets)\s+/m);
  if (isA) return clip(oneLine(isA[1]), 60);
  return '';
}

function findProblem(text: string): string {
  const labelledProblem = labelled(text, ['problem', 'purpose', 'what it is for', 'the idea', 'summary']);
  if (labelledProblem.length >= 10) return sentence(clip(leadVerb(labelledProblem), 300));
  const pieces: string[] = [];
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .forEach((line) => {
      line
        .split(/(?<=[.!?])\s+/)
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => pieces.push(part));
    });
  const noise = /^(?:users?|who it is for|audience|never|non-?goals?|done|goal|constraints?)\b/i;
  const negative = /^(?:no|never|without|not|don'?t|do not)\b/i;
  const first = pieces.find((part) => part.length >= 10 && !noise.test(part) && !negative.test(part));
  if (!first) return '';
  let out = cap(leadVerb(first));
  // "A booking page ... so clients can ..." keeps the whole sentence as the problem; the goal comes from the "so" clause.
  if (out.length < 40 && pieces.length > 0 && pieces.indexOf(first) + 1 < pieces.length) {
    const next = pieces[pieces.indexOf(first) + 1];
    if (next && next.length < 160 && !negative.test(next) && !noise.test(next)) out = `${out.replace(/[.!?]?$/, '.')} ${cap(leadVerb(next))}`;
  }
  return sentence(clip(out, 300));
}

function findUsers(text: string): string {
  const labelledUsers = labelled(text, ['users?', 'audience', 'who it is for', 'who']);
  if (labelledUsers.length >= 2) return sentence(clip(cap(labelledUsers), 160));
  const lower = text.toLowerCase();
  // People-first patterns. Devices, rooms and places are not users.
  const people: Array<[RegExp, string]> = [
    [/\bfor my family\b|\bmy family\b/, 'A family.'],
    [/\bclassroom\b|\bfor (?:my|our|a) (?:biology |science |maths? )?class\b/, 'A teacher and their class.'],
    [/\bfootball club\b|\byouth club\b/, 'A youth football club.'],
    [/\bfor our office\b|\bthe office\b|\boffice team\b/, 'An office team.'],
    [/\bfor a bar\b|\bwaiters?\b|\bbar staff\b/, 'Bar staff on one shared tablet.'],
    [/\byoga teacher\b/, 'A yoga teacher and their students.'],
    [/\bdog walk(?:er|ing)\b/, 'A dog walker and their clients.'],
    [/\bbarber\b/, 'A barber and their clients.'],
    [/\bsister'?s\b.*birthday|\bbirthday party\b/, 'Guests at a birthday party.'],
    [/\bwedding\b/, /\bplanner\b/.test(lower) ? 'A couple and their wedding planner.' : 'A couple and their guests.'],
    [/\btwo players\b/, 'Two players on one device.'],
    [/\bplayers?\b/, 'The team and their coach.'],
    [/\bfor freelancers?\b|\bfreelancers?\b/, 'Freelancers.'],
    [/\bdevelopers?\b|\bterminal\b|\bshell\b|\bcommand[ -]line\b/, 'Developers who use the terminal.'],
    [/\bfor me\b|\bfor myself\b/, 'Just me.'],
    [/\b(?:on|for) my phone\b|\bmy phone\b|\bworks on my phone\b/, 'One person on their phone.'],
    [/\b(?:for|at) my gym\b|\bat the gym\b/, 'One person at the gym.'],
  ];
  for (const [pattern, label] of people) {
    if (pattern.test(lower)) return label;
  }
  const match = text.match(/\bfor\s+((?:(?:a|an|my|our|the)\s+)?[a-z][^.,;!?\n]{1,60}?)(?=\s+(?:who|that|which|so|to|where)\b|[.,;!?\n]|$)/i);
  if (match) {
    let who = cap(match[1]).replace(/\s+(?:called|named)\s+.*$/i, '').replace(/[.,;:!?]+$/, '');
    if (/^(?:my|our)\s+/i.test(who)) who = who.replace(/^(?:my|our)\s+/i, 'A ');
    const bare = who.toLowerCase().replace(/^(?:a|an|the)\s+/, '').trim();
    const notPeople = /^(?:phone|gym|wedding|party|tablet|app|page|site|tool|shop|store|room|kitchen|usb|car|van|house|home|desk|device|screen|browser|terminal|shell|computer|laptop)$/;
    if (who.length >= 3 && !notPeople.test(bare)) return sentence(clip(who, 160));
  }
  if (/\bteammates?\b|\bteam\b/.test(lower)) return 'A small team.';
  if (/\bguests?\b/.test(lower)) return 'Event guests.';
  if (/\bstudents?\b/.test(lower)) return 'Students.';
  if (/\bteachers?\b|\byoga\b/.test(lower)) return 'A teacher and their students.';
  if (/\bgardeners?\b|\bgarden\b/.test(lower)) return 'Gardeners.';
  if (/\b(?:i|me|my)\b/.test(lower)) return 'Just me.';
  return '';
}

function findGoal(text: string): string {
  const labelledGoal = labelled(text, ['goal', 'done', 'done looks like', 'done when', "it'?s done when", 'success', 'definition of done']);
  if (labelledGoal.length >= 8) return sentence(clip(cap(labelledGoal), 260));
  const done = text.match(/(?:done when|done looks like|it(?:'s| is) done when|success(?: is)? when)\s*[:–—-]?\s*([^\n]{8,220}?)(?:[.!?](?:\s|$)|$)/i);
  if (done) return sentence(clip(cap(done[1]), 260));
  const so = text.match(/\bso\s+(?:that\s+)?([^.!?\n]{8,200})/i);
  if (so) return sentence(clip(cap(so[1]), 260));
  return '';
}

const NEGATIVE = /\b(?:no|never|without|not|don'?t|do not)\b/i;

function extractNonGoals(text: string, functionIds: string[]): string[] {
  const out: string[] = [];
  const add = (line: string) => {
    if (line && !out.includes(line)) out.push(line);
  };
  const sentences = text.split(/(?<=[.!?\n])\s+/).map((part) => part.trim()).filter(Boolean);
  // Explicit refusals first, including short "No ads or tracking." fragments inside a sentence list.
  const explicitPatterns: Array<[RegExp, string]> = [
    [/\bno ads?\b|\btracking\b|\banalytics\b|\btelemetry\b/i, 'No third-party analytics or ad tracking.'],
    [/\bno cloud\b|\bplain markdown files?\b|\b(?:stays?|stored?|runs?) locally\b|\blocal only\b/i, 'No cloud service or account sync in v1.'],
    [/\bno accounts?\b|\bno sign[ -]?up\b|\bwithout accounts?\b/i, 'No user accounts or sign-in in v1.'],
    [/\bno bank connections?\b|\bno plaid\b/i, 'No bank connections in v1.'],
    [/\bno (?:real )?payments?\b|\bno stripe\b|\bnever charge\b/i, 'No payments or checkout in v1.'],
    [/\bno e-?mails?\b|\bno spam\b|\bno notifications?\b/i, 'No email or push reminders in v1.'],
    [/\bno mobile app\b/i, 'No mobile app in v1. The web app works at 375px.'],
    [/\bprivate by default\b|\bnothing public\b/i, 'Nothing is public by default.'],
  ];
  explicitPatterns.forEach(([pattern, line]) => {
    if (pattern.test(text)) add(line);
  });
  sentences.forEach((part) => {
    if (!NEGATIVE.test(part)) return;
    for (const m of part.matchAll(/\b(?:no|never|without)\s+([^.,;!?]{2,70})/gi)) {
      // "no accounts, no chat" is two refusals, not one line.
      for (const chunk of m[1].split(/,\s*|\s+(?:or|and)\s+/i)) {
        const raw = chunk.trim().replace(/^(?:no|never|without)\s+/i, '').replace(/\s+/g, ' ');
        if (raw.length < 2 || raw.length > 50 || raw.includes(' so ')) continue;
        // Lines already covered by the explicit refusals or the catalogue are not repeated.
        if (/^(?:ads?|ads? or tracking|tracking|telemetry)$/i.test(raw)) continue;
        if (/^(?:user |student |customer )?accounts?$/i.test(raw) || /^sign[ -]?up$/i.test(raw)) continue;
        if (/^cloud$/i.test(raw) && out.some((line) => /cloud/i.test(line))) continue;
        if (/^(?:(?:real|card) )?payments?$|^stripe$/i.test(raw) && out.some((line) => /payments/i.test(line))) continue;
        if (/^mobile app$/i.test(raw)) continue;
        const line = `No ${raw} in v1.`;
        if (!out.some((existing) => existing.toLowerCase().replace(/[.\s]+$/, '') === line.toLowerCase().replace(/[.\s]+$/, ''))) add(line);
      }
    }
  });
  add('No third-party analytics or ad tracking.');
  const proposed = proposedNonGoals(functionIds, out);
  if (out.some((line) => /card payments/i.test(line))) {
    const index = proposed.indexOf('No payments or checkout in v1.');
    if (index >= 0) proposed.splice(index, 1);
  }
  proposed.forEach(add);
  return out.slice(0, 7);
}

/** Local rules only. Reads a messy idea or brief into an editable brief, functions and non-goals. */
export function extractIdea(input: string): ExtractResult {
  const truncated = input.length > RAW_LIMIT;
  const raw = input.slice(0, RAW_LIMIT);
  const text = stripMarkdown(raw);
  const lower = text.toLowerCase();
  const name = findName(raw, text);
  const problem = findProblem(text);
  const users = findUsers(text);
  const goal = findGoal(text);
  const object = deriveObject(`${text} ${name}`);

  const functionIds: string[] = ['capture'];
  // Match each clause on its own, so "no ads" at the end of a sentence does not hide the functions before it.
  const clauses = text
    .split(/(?<=[.!?;\n])\s+|,\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  CATALOG.filter((item) => !item.always).forEach((item) => {
    const hit = clauses.some((part) => !NEGATIVE.test(part) && item.keywords.test(part));
    if (hit) functionIds.push(item.id);
  });
  // "from the terminal" / "shell" should pick the terminal command card even without the word CLI.
  if (/\bterminal\b|\bshell\b/i.test(lower) && !functionIds.includes('cli')) functionIds.push('cli');
  // A terminal tool's own clauses cover its inputs, so the web-style calculator card does not apply.
  if (functionIds.includes('cli')) {
    const calcIndex = functionIds.indexOf('calc');
    if (calcIndex >= 0) functionIds.splice(calcIndex, 1);
  }
  // "Library checkout" is lending, not a payment. Payments stay only when the idea asks for money.
  if (functionIds.includes('lending') && !/\bpay(?:ment|ments|ing)?\b|\bpay by card\b|\bdeposits?\b|\bstripe\b|\bcard payments?\b|\bcheckout fee\b/i.test(lower)) {
    const payIndex = functionIds.indexOf('payments');
    if (payIndex >= 0) functionIds.splice(payIndex, 1);
  }

  const nonGoals = extractNonGoals(text, functionIds);
  const look = suggestReference(lower);
  const found: string[] = [];
  if (name) found.push('Name');
  if (problem) found.push('Problem');
  if (users) found.push('Users');
  if (goal) found.push('Goal');

  return {
    brief: { name: clip(name, 80), problem: clip(problem, 600), users: clip(users, 400), goal: clip(goal, 400) },
    functions: functionIds,
    nonGoals,
    look,
    object,
    found,
    truncated,
  };
}

export function briefComplete(brief: Brief): boolean {
  return Boolean(brief.name.trim() && brief.problem.trim() && brief.users.trim() && brief.goal.trim());
}

/** Writes extraction into a session and moves it to Shape, keeping any user edits on repeat calls only when empty. */
export function applyExtraction(session: Session, raw: string, source: Session['source']): Session {
  const result = extractIdea(raw);
  return {
    ...session,
    raw: raw.slice(0, RAW_LIMIT),
    source,
    brief: result.brief,
    extracted: false,
    functions: result.functions,
    nonGoals: result.nonGoals,
    look: { ...session.look, reference: result.look, accentFrom: null },
    stackId: recommendStack(result.functions, raw),
    updatedAt: new Date().toISOString(),
  };
}
