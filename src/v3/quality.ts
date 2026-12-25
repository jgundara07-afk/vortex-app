import { compileSession, type CompiledSpec } from './compile.ts';
import { briefComplete } from './extract.ts';
import { evaluate, type Finding } from './linter.ts';
import { emptySession, type AnswerValue, type Brief, type Session } from './schema.ts';
import { acceptDefaults, answer, confirmExtraction, dumpInput, extractDump, updateBrief, goToStep } from './workflow.ts';

/**
 * Quality gate set: 20 messy one-line ideas, varied by product kind.
 * Each brief lists the short lines a person would type when the confirm panel asks
 * for something extraction could not find, plus any consent they would turn on because
 * the idea explicitly asks for that capability.
 */
export interface QualityBrief {
  id: string;
  title: string;
  kind: string;
  raw: string;
  baseline: string;
  fill?: Partial<Brief>;
  consents?: Record<string, boolean>;
  answers?: Record<string, AnswerValue>;
  /** Regexes (case-insensitive) that must appear in a good prompt. */
  constraints: string[];
  /** Rule ids that must NOT be asked for this idea. */
  notExpected: string[];
  /** Rule ids that must be asked for this idea. */
  expected: string[];
  hiddenConstraint?: string;
}

const base = (raw: string) => `Build this: ${raw}.`;

export const QUALITY_BRIEFS: QualityBrief[] = [
  {
    id: 'barber',
    title: 'Chair & Comb',
    kind: 'Booking page',
    raw: 'booking page for my one-chair barber shop Chair & Comb, clients book a cut and pay a deposit on their phone, barber gets a reminder, no ads',
    baseline: base('a booking page for my one-chair barber shop Chair & Comb, clients book a cut and pay a deposit on their phone, the barber gets a reminder, no ads'),
    fill: { name: 'Chair & Comb', users: 'A barber and their clients', goal: 'A client books and pays a deposit in under two minutes.' },
    consents: { 'consent-payments': true, 'consent-notify': true },
    constraints: ['no (user )?accounts', 'deposit', 'reminder'],
    expected: ['bookings', 'consent-payments'],
    notExpected: ['accounts-signin', 'consent-accounts', 'consent-ai', 'share-visibility', 'consent-public'],
  },
  {
    id: 'habit',
    title: 'Streak',
    kind: 'Habit tracker',
    raw: 'tiny habit tracker called Streak for my phone, I tap once a day to check off a habit, see a streak, reminder at 8, works offline',
    baseline: base('a tiny habit tracker called Streak for my phone, I tap once a day to check off a habit, see a streak, reminder at 8, works offline'),
    fill: { name: 'Streak', users: 'One person on their phone', goal: 'A habit is checked off for today in one tap and the streak updates.' },
    consents: { 'consent-notify': true },
    constraints: ['offline', 'streak', 'reminder'],
    expected: ['consent-notify'],
    notExpected: ['accounts-signin', 'consent-accounts', 'consent-payments', 'consent-admin', 'consent-ai', 'share-visibility', 'consent-public'],
  },
  {
    id: 'noteclip',
    title: 'Noteclip',
    kind: 'CLI tool',
    raw: 'terminal tool called Noteclip that saves notes to markdown files from the shell, lists and searches them, works offline, no cloud',
    baseline: base('a terminal tool called Noteclip that saves notes to markdown files from the shell, lists and searches them, works offline, no cloud'),
    fill: { name: 'Noteclip', users: 'Developers who use the terminal', goal: 'One command saves a note and another lists it.' },
    constraints: ['offline', 'markdown', 'cloud'],
    expected: ['cli', 'search', 'offline'],
    notExpected: ['first-action', 'platform', 'data-store', 'traffic', 'launch', 'accounts-signin', 'payments-when', 'notify-channel', 'admin-scope', 'share-visibility', 'uploads-kind', 'consent-accounts', 'consent-payments', 'consent-notify', 'consent-admin', 'consent-public', 'consent-analytics', 'consent-ai'],
  },
  {
    id: 'party',
    title: 'Turning 40',
    kind: 'Event site',
    raw: "event page for my sister's 40th birthday party, guests RSVP and see the address, sign up to bring a dish, no accounts",
    baseline: base("an event page for my sister's 40th birthday party, guests RSVP and see the address, sign up to bring a dish, no accounts"),
    fill: { name: 'Turning 40', users: 'Guests at a birthday party', goal: 'A guest RSVPs and sees the party details in under a minute.' },
    constraints: ['rsvp', 'address', 'no (user )?accounts'],
    expected: ['rsvp', 'consent-analytics'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-ai'],
    hiddenConstraint: 'Guests open the page on their own phones and RSVP without an account.',
  },
  {
    id: 'football',
    title: 'Club Fees',
    kind: 'Dashboard',
    raw: 'admin dashboard for our youth football club to see every player and whether their fee is paid, and export a CSV',
    baseline: base('an admin dashboard for our youth football club to see every player and whether their fee is paid, and export a CSV'),
    fill: { name: 'Club Fees', users: 'A youth football club admin', goal: "The admin sees every player's fee status and exports a CSV." },
    consents: { 'consent-admin': true },
    constraints: ['admin', 'csv', 'paid'],
    expected: ['admin-scope', 'consent-admin', 'reports'],
    notExpected: ['game', 'calc', 'lending', 'payments-when', 'consent-payments', 'notify-channel', 'consent-ai', 'accounts-signin', 'consent-accounts'],
    hiddenConstraint: 'Fees are marked paid; no online payment is taken.',
  },
  {
    id: 'game',
    title: 'Draw Off',
    kind: 'Game',
    raw: 'browser party game called Draw Off where two players take turns drawing and guessing a word, no accounts, no chat',
    baseline: base('a browser party game called Draw Off where two players take turns drawing and guessing a word, no accounts, no chat'),
    fill: { name: 'Draw Off', users: 'Two players on one device', goal: 'Two players finish one round and see the final score.' },
    constraints: ['two players', 'draw', 'guess', 'no (user )?accounts'],
    expected: ['game'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'notify-channel', 'consent-ai'],
    hiddenConstraint: 'Two players share one device; no accounts and no chat.',
  },
  {
    id: 'biller',
    title: 'Biller',
    kind: 'CLI tool',
    raw: 'command line invoice calculator called Biller for freelancers, reads hours from a JSON file and writes invoice.csv, no accounts',
    baseline: base('a command line invoice calculator called Biller for freelancers that reads hours from a JSON file and writes invoice.csv, no accounts'),
    fill: { name: 'Biller', users: 'Freelancers', goal: 'One command turns a week of hours into an invoice total and a CSV.' },
    constraints: ['invoice', 'json', 'csv'],
    expected: ['cli', 'reports'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-ai', 'consent-analytics', 'first-action', 'platform', 'data-store', 'traffic', 'launch', 'calc'],
  },
  {
    id: 'pantry',
    title: 'Pantry',
    kind: 'Family recipe box',
    raw: 'recipe box called Pantry my family can add recipes with photos, search by ingredient, works offline in the kitchen, no ads',
    baseline: base('a recipe box called Pantry my family can add recipes with photos, search by ingredient, works offline in the kitchen, no ads'),
    fill: { name: 'Pantry', users: 'A family', goal: 'A recipe with a photo is saved and found by ingredient.' },
    constraints: ['offline', 'photo', 'search', 'ingredient'],
    expected: ['search', 'uploads', 'offline'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'notify-channel', 'consent-notify', 'consent-ai'],
  },
  {
    id: 'sprout',
    title: 'Sprout',
    kind: 'Reminder tool',
    raw: 'plant watering reminder called Sprout, every plant has a last watered date, shows which plants need water this week, works on my phone',
    baseline: base('a plant watering reminder called Sprout, every plant has a last watered date, shows which plants need water this week, works on my phone'),
    fill: { name: 'Sprout', users: 'One plant owner on their phone', goal: "A plant is marked watered and appears in next week's list." },
    consents: { 'consent-notify': true },
    constraints: ['water', 'last watered', 'week'],
    expected: ['notifications'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-ai', 'share-visibility', 'consent-public'],
  },
  {
    id: 'spine',
    title: 'Spine',
    kind: 'Reading list',
    raw: 'reading list called Spine, I add books, mark them read, search titles, share a read-only shelf with a link, no sign-up',
    baseline: base('a reading list called Spine, I add books, mark them read, search titles, share a read-only shelf with a link, no sign-up'),
    fill: { name: 'Spine', users: 'One reader', goal: 'A shared shelf link opens read-only with the saved books.' },
    consents: { 'consent-public': true },
    constraints: ['read-only', 'link', 'no sign-up|no (user )?accounts'],
    expected: ['share', 'consent-public'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-ai'],
  },
  {
    id: 'walkies',
    title: 'Walkies',
    kind: 'Booking tool',
    raw: 'booking app called Walkies for my dog walking rounds, clients pick a day, I see the week list, paid by bank transfer outside the app, no card payments',
    baseline: base('a booking app called Walkies for my dog walking rounds, clients pick a day, I see the week list, paid by bank transfer outside the app, no card payments'),
    fill: { name: 'Walkies', users: 'A dog walker and their clients', goal: 'A client picks a day and the walker sees the week list.' },
    constraints: ['bank transfer', 'no card payments', 'week list'],
    expected: ['bookings'],
    notExpected: ['payments-when', 'consent-payments', 'accounts-signin', 'consent-accounts', 'consent-ai'],
    hiddenConstraint: 'Payment is outside the app; the app must not take card payments.',
  },
  {
    id: 'quiz',
    title: 'Quiz Night',
    kind: 'Classroom quiz',
    raw: 'quiz maker for my biology class, teacher types questions, students join with a code on their phones, see live scores, no student accounts',
    baseline: base('a quiz maker for my biology class, teacher types questions, students join with a code on their phones, see live scores, no student accounts'),
    fill: { name: 'Quiz Night', users: 'A teacher and their students', goal: 'Students join with a code and see the live score.' },
    constraints: ['join', 'code', 'score'],
    expected: ['quiz'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-ai'],
    hiddenConstraint: 'Students join with a code on their phones; live scores; no student accounts.',
  },
  {
    id: 'tips',
    title: 'Tip Split',
    kind: 'Shared tablet calculator',
    raw: 'shared shift tip calculator for a bar, waiters split tips by hours worked on a shared tablet, no logins, data stays on the tablet',
    baseline: base('a shared shift tip calculator for a bar, waiters split tips by hours worked on a shared tablet, no logins, data stays on the tablet'),
    fill: { name: 'Tip Split', users: 'Waiters on one shared tablet', goal: "A shift's tips split by hours on the tablet in under a minute." },
    constraints: ['shared tablet', 'hours', 'no logins|no (user )?accounts'],
    expected: ['calc'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'share-visibility', 'consent-public', 'payments-when', 'consent-payments', 'consent-ai', 'traffic'],
    hiddenConstraint: 'One shared tablet, no logins, data stays on the device.',
  },
  {
    id: 'studio',
    title: 'Studio',
    kind: 'Class schedule',
    raw: 'class schedule called Studio for a yoga teacher, students book a slot and pay a drop-in fee by card, teacher sees the day list',
    baseline: base('a class schedule called Studio for a yoga teacher, students book a slot and pay a drop-in fee by card, teacher sees the day list'),
    fill: { name: 'Studio', users: 'A yoga teacher and their students', goal: 'A student books a class slot and pays the drop-in fee.' },
    consents: { 'consent-payments': true },
    constraints: ['book', 'pay', 'day list'],
    expected: ['bookings', 'payments-when', 'consent-payments'],
    notExpected: ['accounts-signin', 'consent-accounts', 'consent-ai'],
  },
  {
    id: 'lost',
    title: 'Lost & Found',
    kind: 'Office board',
    raw: 'lost and found board for our office, people post an item with a photo, mark it found, get an email if someone replies, sign in only to post',
    baseline: base('a lost and found board for our office, people post an item with a photo, mark it found, get an email if someone replies, sign in only to post'),
    fill: { name: 'Lost & Found', users: 'An office team', goal: 'An item is posted with a photo and marked found after a reply.' },
    consents: { 'consent-accounts': true, 'consent-notify': true },
    constraints: ['photo', 'email', 'sign in'],
    expected: ['accounts-signin', 'consent-accounts', 'uploads', 'notifications', 'consent-notify'],
    notExpected: ['payments-when', 'consent-payments', 'consent-ai', 'share-visibility'],
  },
  {
    id: 'coffee',
    title: 'Coffee Ledger',
    kind: 'Vague budget tool',
    raw: 'simple budget tracker for me to log what I spend on coffee and lunches and see a monthly total, one tap to add a spend, no accounts',
    baseline: base('a simple budget tracker for me to log what I spend on coffee and lunches and see a monthly total, one tap to add a spend, no accounts'),
    fill: { name: 'Coffee Ledger', users: 'Just me', goal: 'A spend is added in one tap and the monthly total updates.' },
    constraints: ['monthly total', 'spend', 'no (user )?accounts'],
    expected: ['calc'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'notify-channel', 'consent-notify', 'consent-ai', 'traffic'],
    hiddenConstraint: 'Just the owner on one phone; no accounts; one-tap entry.',
  },
  {
    id: 'library',
    title: 'Class Library',
    kind: 'Lending tracker',
    raw: 'classroom library checkout, I type a book title, mark who borrowed it, see what is overdue, no student accounts',
    baseline: base('a classroom library checkout where I type a book title, mark who borrowed it and see what is overdue, no student accounts'),
    fill: { name: 'Class Library', users: 'A teacher and their class', goal: 'A borrowed book is marked out and appears in the overdue list.' },
    constraints: ['borrow', 'overdue', 'no student accounts|no (user )?accounts'],
    expected: ['lending', 'due'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'notify-channel', 'consent-notify', 'consent-ai', 'traffic'],
  },
  {
    id: 'wedding',
    title: 'Seating Chart',
    kind: 'Offline planner',
    raw: 'seating chart page for my wedding, I move guests between 12 tables, my planner and I both edit, export a PDF, works offline from a USB stick',
    baseline: base('a seating chart page for my wedding where I move guests between 12 tables, my planner and I both edit, export a PDF, works offline from a USB stick'),
    fill: { name: 'Seating Chart', users: 'A couple and their wedding planner', goal: 'Guests can be moved between tables and the chart opens offline from a USB stick.' },
    constraints: ['offline', 'tables', 'planner'],
    expected: ['offline', 'pdf', 'seating'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'uploads-kind', 'notify-channel', 'consent-notify', 'consent-ai', 'traffic'],
    hiddenConstraint: 'Two editors hand the file over on a USB stick; it must open offline.',
  },
  {
    id: 'timer',
    title: 'Gym Timer',
    kind: 'Interval timer',
    raw: 'tiny interval timer for my gym that beeps every 45 seconds, big buttons, no accounts, works offline',
    baseline: base('a tiny interval timer for my gym that beeps every 45 seconds, big buttons, no accounts, works offline'),
    fill: { name: 'Gym Timer', users: 'One person at the gym', goal: 'The timer counts 45 seconds and beeps, with a pause and reset.' },
    constraints: ['45 seconds', 'beep', 'offline'],
    expected: ['timer'],
    notExpected: ['first-action', 'accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'notify-channel', 'consent-notify', 'consent-ai', 'traffic'],
    hiddenConstraint: 'One big-button timer on one phone; beeps every 45 seconds; works offline.',
  },
  {
    id: 'cards',
    title: 'Cardsmith',
    kind: 'AI flashcards',
    raw: 'flashcard app called Cardsmith where I paste my notes and AI makes 20 question cards, I review them daily, no accounts',
    baseline: base('a flashcard app called Cardsmith where I paste my notes and AI makes 20 question cards, I review them daily, no accounts'),
    fill: { name: 'Cardsmith', users: 'One student', goal: 'Pasted notes become 20 question cards to review the same day.' },
    consents: { 'consent-ai': true },
    constraints: ['ai', '20', 'no (user )?accounts'],
    expected: ['ai', 'consent-ai'],
    notExpected: ['accounts-signin', 'consent-accounts', 'payments-when', 'consent-payments', 'consent-admin', 'notify-channel'],
    hiddenConstraint: 'The person explicitly wants AI to make cards from pasted notes.',
  },
];

export const RUBRIC = [
  { id: 'constraint', label: 'Constraint stated', max: 2, hint: 'The idea’s key constraint is stated as a clear requirement (not only implied or contradicted).' },
  { id: 'stack', label: 'Stack named with versions', max: 2, hint: 'Names the runtime, framework and libraries, with a version for each main library.' },
  { id: 'screens', label: 'Screens and states listed', max: 2, hint: 'Lists concrete screens or flows and their empty, loading, error and success states.' },
  { id: 'done', label: 'Done checks testable', max: 2, hint: 'Gives concrete acceptance checks that a command or click can prove.' },
  { id: 'nonGoals', label: 'Non-goals exist', max: 2, hint: 'Says clearly what v1 must not build.' },
  { id: 'hype', label: 'No hype words', max: 2, hint: 'No marketing hype or filler (unlock, seamless, elevate, robust, leverage, revolutionary…).' },
  { id: 'orphans', label: 'No orphan questions', max: 2, hint: 'No open questions, TBD, placeholders or unresolved markers left for the builder.' },
] as const;

export type RubricId = (typeof RUBRIC)[number]['id'];

export interface FlowResult {
  session: Session;
  compiled: CompiledSpec;
  fillUsed: Partial<Brief>;
  questions: Finding[];
  gaps: number;
  conflicts: number;
}

/** Runs a brief through Dump → confirm (short user fills) → Shape → Look → Decide defaults → Ship. */
export function runQualityFlow(brief: QualityBrief): FlowResult {
  let session = dumpInput(emptySession(), brief.raw);
  session = extractDump(session);
  const fillUsed: Partial<Brief> = {};
  (['name', 'problem', 'users', 'goal'] as const).forEach((field) => {
    if (!session.brief[field].trim()) {
      const value = brief.fill?.[field];
      if (value) {
        fillUsed[field] = value;
        session = updateBrief(session, { [field]: value });
      }
    }
  });
  session = confirmExtraction(session);
  if (!briefComplete(session.brief)) {
    // Report an incomplete brief instead of inventing one.
    const compiled = compileSession(session);
    return { session, compiled, fillUsed, questions: evaluate(session).findings, gaps: 1, conflicts: 0 };
  }
  session = acceptDefaults(session);
  if (brief.answers) {
    Object.entries(brief.answers).forEach(([id, value]) => {
      session = answer(session, id, value);
    });
  }
  if (brief.consents) {
    Object.entries(brief.consents).forEach(([id, value]) => {
      session = answer(session, id, value);
    });
  }
  session = goToStep(session, 'ship');
  const compiled = compileSession(session);
  const ev = evaluate(session);
  const questions = ev.findings.filter((finding) => finding.bucket !== 'default');
  return { session, compiled, fillUsed, questions, gaps: ev.gaps, conflicts: ev.conflicts.length };
}

export interface DeterministicPromptScore {
  criteria: Record<RubricId, number>;
  total: number;
  details: {
    constraintsFound: string[];
    constraintsMissing: string[];
    stackLibs: number;
    screens: number;
    statesLines: number;
    doneChecks: number;
    nonGoals: number;
    hype: string[];
    orphanMarkers: string[];
    words: number;
  };
}

const HYPE_RE = /\b(?:unlock|supercharge|seamless(?:ly)?|elevate|effortlessly|game[- ]changing|revolutionary|cutting[- ]edge|next[- ]level|leverage|robust|world[- ]class|best[- ]in[- ]class)\b/gi;
const ORPHAN_RE = /\b(?:TBD|TODO|FIXME|NEEDS OWNER|Lorem ipsum|placeholder|undefined|NaN)\b|\[(?:Add|insert|fill)[^\]]*\]/gi;

/** Objective part of the fixed rubric. The blind reviewer scores the same seven criteria. */
export function scorePromptDeterministic(prompt: string, brief: QualityBrief): DeterministicPromptScore {
  const found: string[] = [];
  const missing: string[] = [];
  brief.constraints.forEach((pattern) => {
    (new RegExp(pattern, 'i').test(prompt) ? found : missing).push(pattern);
  });
  const constraint = found.length === brief.constraints.length ? 2 : found.length > 0 ? 1 : 0;
  const stackLibs = (prompt.match(/^- [a-z0-9][a-z0-9.-]*@[0-9][^\n]* — /gm) ?? []).length;
  const stackName = /Recipe box: [^\n]+/.test(prompt);
  const stack = stackName && stackLibs >= 3 ? 2 : stackName || stackLibs > 0 ? 1 : 0;
  const screens = (prompt.match(/^- \*\*[^*]+\*\* — /gm) ?? []).length;
  const statesLines = (prompt.match(/States: Empty, Loading, Error, Success/g) ?? []).length;
  const part8 = prompt.split('## Part 8 — Screens and states')[1]?.split('## Part 9 — Rules, permissions and consent')[0] ?? '';
  const flows = (part8.match(/^- `[^`]+` /gm) ?? []).length;
  const screensScore = screens >= 2 && statesLines >= 2 ? 2 : screens >= 1 && statesLines >= 1 && flows >= 1 ? 2 : screens >= 1 && statesLines >= 1 ? 1 : 0;
  const doneChecks = (prompt.match(/^- \[ \] /gm) ?? []).length;
  const done = doneChecks >= 6 ? 2 : doneChecks >= 1 ? 1 : 0;
  const part4 = prompt.split('## Part 4 — Non-goals')[1]?.split('## Part 5 — Design direction')[0] ?? '';
  const nonGoals = (part4.match(/^- /gm) ?? []).length;
  const nonGoalScore = nonGoals >= 2 ? 2 : nonGoals === 1 ? 1 : 0;
  const hype = [...new Set((prompt.match(HYPE_RE) ?? []).map((word) => word.toLowerCase()))];
  const hypeScore = hype.length === 0 ? 2 : hype.length === 1 ? 1 : 0;
  const orphanMarkers = [...new Set((prompt.match(ORPHAN_RE) ?? []).map((word) => word.toLowerCase()))];
  const openQuestions = (prompt.match(/\bopen questions?\b|\bquestion for the builder\b|\?\s*$/gim) ?? []).length;
  const orphansScore = orphanMarkers.length === 0 && openQuestions === 0 ? 2 : orphanMarkers.length + openQuestions === 1 ? 1 : 0;
  const criteria = {
    constraint,
    stack,
    screens: screensScore,
    done,
    nonGoals: nonGoalScore,
    hype: hypeScore,
    orphans: orphansScore,
  };
  return {
    criteria,
    total: Object.values(criteria).reduce((sum, value) => sum + value, 0),
    details: {
      constraintsFound: found,
      constraintsMissing: missing,
      stackLibs,
      screens,
      statesLines,
      doneChecks,
      nonGoals,
      hype,
      orphanMarkers,
      words: prompt.split(/\s+/).filter(Boolean).length,
    },
  };
}

export interface QuestionMapRow {
  id: string;
  bucket: string;
  question: string;
  prd: string;
  prompt: string;
  prdExists: boolean;
  promptExists: boolean;
  maps: boolean;
}

/** Every asked question must map to a real PRD section and a real prompt part. */
export function questionMap(compiled: CompiledSpec, questions: Finding[]): QuestionMapRow[] {
  const prdTitles = new Set(compiled.prdSections.map((section) => section.title));
  const promptTitles = new Set(compiled.promptParts.map((part) => `Part ${part.n} — ${part.title}`));
  return questions.map((finding) => {
    const prdExists = prdTitles.has(finding.mapsTo.prd);
    const promptExists = promptTitles.has(finding.mapsTo.prompt);
    return {
      id: finding.id,
      bucket: finding.bucket,
      question: finding.question,
      prd: finding.mapsTo.prd,
      prompt: finding.mapsTo.prompt,
      prdExists,
      promptExists,
      maps: prdExists && promptExists,
    };
  });
}

export interface BriefQualityReport {
  id: string;
  title: string;
  kind: string;
  words: number;
  baselineWords: number;
  fillUsed: string[];
  functions: string[];
  stack: string;
  hiddenConstraint?: string;
  constraintsMet: string[];
  constraintsMissing: string[];
  notExpectedHit: string[];
  expectedMissed: string[];
  questions: QuestionMapRow[];
  orphanQuestions: number;
  prompt: string;
  baseline: string;
  deterministic: { vortex: DeterministicPromptScore; baseline: DeterministicPromptScore };
}

/** Runs the pipeline and the objective rubric for all quality briefs. */
export function buildQualityReport(briefs: QualityBrief[] = QUALITY_BRIEFS): BriefQualityReport[] {
  return briefs.map((brief) => {
    const flow = runQualityFlow(brief);
    const rows = questionMap(flow.compiled, flow.questions);
    const askedIds = new Set(flow.questions.map((finding) => finding.id));
    const notExpectedHit = brief.notExpected.filter((id) => askedIds.has(id));
    const expectedMissed = brief.expected.filter((id) => !askedIds.has(id) && !flow.session.functions.includes(id));
    const vortex = scorePromptDeterministic(flow.compiled.promptMarkdown, brief);
    return {
      id: brief.id,
      title: brief.title,
      kind: brief.kind,
      words: flow.compiled.wordCount,
      baselineWords: brief.baseline.split(/\s+/).filter(Boolean).length,
      fillUsed: Object.keys(flow.fillUsed),
      functions: flow.session.functions,
      stack: flow.session.stackId,
      hiddenConstraint: brief.hiddenConstraint,
      constraintsMet: vortex.details.constraintsFound,
      constraintsMissing: vortex.details.constraintsMissing,
      notExpectedHit,
      expectedMissed,
      questions: rows,
      orphanQuestions: flow.compiled.lint.find((check) => check.id === 'relevance')?.pass ? 0 : 1,
      prompt: flow.compiled.promptMarkdown,
      baseline: brief.baseline,
      deterministic: { vortex, baseline: scorePromptDeterministic(brief.baseline, brief) },
    };
  });
}

