import { extractIdea } from './extract.ts';
import { needsServer } from './catalog.ts';
import { STACKS, type StackRecipe } from './stacks.ts';

/** Ten half-baked ideas for the local eval set, plus the GPUer backtest fixture. */
export const EVAL_BRIEFS: Array<{ id: string; title: string; raw: string }> = [
  {
    id: 'barber',
    title: 'Chair & Comb',
    raw: 'A booking page for a one-chair barber shop called Chair & Comb. Clients book a cut, pay a deposit on their phone, and the barber gets a reminder. Done when a client books and pays in under two minutes.',
  },
  {
    id: 'ledger',
    title: 'Ledger',
    raw: 'An expense tracker called Ledger for freelancers to log receipts from their phone, attach a photo of the receipt, search past ones, and export a CSV for tax time. No accounts, no bank connections. Done when a receipt is logged in 20 seconds.',
  },
  {
    id: 'noteclip',
    title: 'Noteclip',
    raw: 'A command line tool called Noteclip for developers: `noteclip "ship it"` saves a note, `noteclip list` shows notes, `noteclip search` finds one. Offline, plain markdown files, no cloud, no telemetry. Done when one command saves a note and another lists it.',
  },
  {
    id: 'recipes',
    title: 'Recipe box',
    raw: 'A recipe box called Pantry for my family. We add recipes with a photo, search by ingredient, and it works offline in the kitchen. No accounts, no ads. Done when a recipe is found by ingredient in one try.',
  },
  {
    id: 'tasks',
    title: 'Task board',
    raw: 'A small team task board called Bench. Teammates sign in, add tasks with a status, share the board with a link, and an admin can see every task. Done when a task moves from To do to Done and stays after reload.',
  },
  {
    id: 'rsvp',
    title: 'Event RSVP',
    raw: 'An event RSVP page called Doorway. Guests sign in with an email, reserve a seat, and get an email reminder the day before. The host needs an admin list of everyone coming. Done when a guest reserves a seat and receives a reminder.',
  },
  {
    id: 'invoices',
    title: 'Invoice CLI',
    raw: 'A terminal command called Biller for freelancers. It reads a JSON list of hours, prints an invoice total, and writes invoice.csv. It runs offline and keeps JSON files on disk. Done when one command turns a week of hours into a total.',
  },
  {
    id: 'classes',
    title: 'Class schedule',
    raw: 'A class schedule called Studio for a yoga teacher. Students book a class slot from their phone, the teacher sees the day list, and students can pay a drop-in fee by card. Done when a student books and pays for a class.',
  },
  {
    id: 'photos',
    title: 'Photo journal',
    raw: 'A photo journal called Field Notes for gardeners. Each entry has a photo, a note and a date. Search finds entries by word, export makes a CSV, and uploaded photos stay private. Done when an entry with a photo is saved and found by search.',
  },
  {
    id: 'reading',
    title: 'Reading list',
    raw: 'A reading list called Spine. I add books, mark them read, search by title, and share a read-only link to one shelf. Works in the browser with no accounts. Done when a shared link opens a read-only shelf.',
  },
];

/** The GPUer backtest fixture: a GPU rental price compare + training budget checker. */
export const GPUER_FIXTURE = {
  id: 'gpu-er',
  title: 'GPUer',
  raw: 'GPUer is a command line tool that compares GPU rental prices and backtests whether a training run fits a budget. It reads a CSV of hourly rates, takes hours and budget, prints the cheapest fit and the total cost. No accounts, offline, plain files. Done when one command prints the cheapest GPU under budget.',
};

export function allEvalBriefs() {
  return [...EVAL_BRIEFS, GPUER_FIXTURE];
}

/** Local rule-based stack score for one brief (0 to 10). Not a model judgement. */
export function scoreStack(stack: StackRecipe, raw: string): number {
  const t = raw.toLowerCase();
  const idea = extractIdea(raw);
  const serverNeeded = needsServer(idea.functions);
  const cliNeeded = idea.functions.includes('cli');
  const offlineNeeded = idea.functions.includes('offline') || /\boffline\b|no (?:internet|connection)|markdown files|local files|plain files|on disk/.test(t);
  const webNeeded = !cliNeeded || /\b(phone|browser|page|screen|ui)\b/.test(t);
  let score = 10;
  if (serverNeeded && !stack.caps.server) score -= 4;
  if (cliNeeded && !stack.caps.cli) score -= 5;
  if (webNeeded && !cliNeeded && stack.id === 'cli-node') score -= 4;
  if (webNeeded && stack.id === 'cli-node' && /\b(phone|browser|page|screen)\b/.test(t)) score -= 1;
  if (offlineNeeded && !stack.caps.offline) score -= 2;
  if (!serverNeeded && stack.caps.server) score -= 0.5;
  return Math.max(0, Math.min(10, Math.round(score * 10) / 10));
}

export interface StackScore {
  id: string;
  name: string;
  score: number;
  passed: number;
  total: number;
}

/** Mean local eval score for each stack over the whole eval set. */
export function stackScores(): StackScore[] {
  const briefs = allEvalBriefs();
  return STACKS.map((stack) => {
    const scores = briefs.map((brief) => scoreStack(stack, brief.raw));
    const total = scores.reduce((sum, value) => sum + value, 0);
    return {
      id: stack.id,
      name: stack.name,
      score: Math.round((total / scores.length) * 10) / 10,
      passed: scores.filter((value) => value >= 8).length,
      total: scores.length,
    };
  });
}

export function scoreForStack(id: string): StackScore {
  return stackScores().find((row) => row.id === id) ?? { id, name: id, score: 0, passed: 0, total: allEvalBriefs().length };
}
