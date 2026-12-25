import { deriveObject, hasExperienceLead, needsServer } from './catalog.ts';
import { recommendStack, stackById } from './stacks.ts';
import {
  PACE_IDS,
  PRD_SECTION_TITLES,
  PROMPT_PART_TITLES,
  TOOL_IDS,
  TOOL_LABELS,
  type AnswerValue,
  type Brief,
  type Bucket,
  type Decision,
  type Session,
} from './schema.ts';

export interface MapRef {
  prd: string;
  prompt: string;
}

export interface RuleOption {
  id: string;
  label: string;
  effect?: string;
}

export interface RuleCtx {
  functions: string[];
  nonGoals: string[];
  raw: string;
  brief: Brief;
  object: string;
  stackId: string;
}

function ctxOf(session: Session): RuleCtx {
  return {
    functions: session.functions,
    nonGoals: session.nonGoals,
    raw: session.raw,
    brief: session.brief,
    object: deriveObject(`${session.raw} ${session.brief.name}`),
    stackId: session.stackId,
  };
}

export interface Rule {
  id: string;
  bucket: Bucket;
  kind: 'yesno' | 'pick' | 'note';
  question: string;
  why: string;
  options?: RuleOption[];
  defaultValue: AnswerValue;
  defaultFor?: (ctx: RuleCtx) => AnswerValue;
  mapsTo: MapRef;
  relevance: string;
  consequence?: string;
  refusal?: string;
  allowance?: string;
  applies: (ctx: RuleCtx) => boolean;
}

/** Every question maps to a PRD section and one of the 12 prompt parts. No orphan questions exist. */
export const RULES: Rule[] = [
  // ---------- Ask: product choices ----------
  {
    id: 'first-action',
    bucket: 'ask',
    kind: 'pick',
    question: 'What should the first screen lead with?',
    why: 'One primary action per screen. This sets what the Home screen opens with.',
    options: [
      { id: 'create', label: 'Create: add a new record first', effect: 'Home leads with Add; the primary button saves a record.' },
      { id: 'browse', label: 'Browse: open an existing record first', effect: 'Home leads with the list and search.' },
      { id: 'start', label: 'Act: pick a time or start checkout first', effect: 'Home leads with the main action.' },
    ],
    defaultValue: 'create',
    mapsTo: { prd: 'Screens & states', prompt: 'Part 8 — Screens and states' },
    relevance: 'Applies to builds that start from a standard home screen.',
    applies: (ctx) => !ctx.functions.includes('cli') && !hasExperienceLead(ctx.functions),
  },
  {
    id: 'accounts-signin',
    bucket: 'ask',
    kind: 'pick',
    question: 'When should someone sign in?',
    why: 'Asking late keeps the first task short; asking early protects private records.',
    options: [
      { id: 'save', label: 'Only when saving a record', effect: 'People can look around first; saving asks for a sign-in link.' },
      { id: 'first', label: 'On the first screen', effect: 'Home is a sign-in screen; every route needs a session.' },
      { id: 'any', label: 'For every action', effect: 'Every button checks the session first.' },
    ],
    defaultValue: 'save',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Accounts and sign-in is in Scope.',
    applies: (ctx) => ctx.functions.includes('accounts'),
  },
  {
    id: 'payments-when',
    bucket: 'ask',
    kind: 'pick',
    question: 'When does the payment happen?',
    why: 'Checkout timing changes the flow and the data saved before payment.',
    options: [
      { id: 'upfront', label: 'Before the record is saved', effect: 'Checkout comes before the confirmation step.' },
      { id: 'after', label: 'After the record is saved', effect: 'The record is saved first, then Checkout opens.' },
      { id: 'optional', label: 'Optional deposit', effect: 'People can skip payment; the record is marked unpaid.' },
    ],
    defaultValue: 'upfront',
    defaultFor: (ctx) => (/\boptional deposit\b|\bcan pay a deposit\b|\bdeposit (?:is )?optional\b/i.test(ctx.raw) ? 'optional' : 'upfront'),
    mapsTo: { prd: 'Scope', prompt: 'Part 3 — Scope' },
    relevance: 'Applies because Payments is in Scope.',
    applies: (ctx) => ctx.functions.includes('payments'),
  },
  {
    id: 'notify-channel',
    bucket: 'ask',
    kind: 'pick',
    question: 'How should reminders go out?',
    why: 'The channel decides which consent gate and acceptance check apply.',
    options: [
      { id: 'email', label: 'Email only', effect: 'One email per reminder; needs email consent.' },
      { id: 'inapp', label: 'In-app only', effect: 'A banner inside the app; no email provider needed.' },
      { id: 'both', label: 'Email and in-app', effect: 'Both channels use the same reminder time.' },
    ],
    defaultValue: 'email',
    mapsTo: { prd: 'Scope', prompt: 'Part 3 — Scope' },
    relevance: 'Applies because Reminders is in Scope.',
    applies: (ctx) => ctx.functions.includes('notifications'),
  },
  {
    id: 'admin-scope',
    bucket: 'ask',
    kind: 'pick',
    question: 'What can an admin change?',
    why: 'This sets what an admin can see and change, and whether that needs a yes from you.',
    options: [
      { id: 'view', label: 'See every record only', effect: 'Admin is a read-only table.' },
      { id: 'edit', label: 'See and change status', effect: 'Admins can change one status field.' },
      { id: 'refund', label: 'See, change and refund', effect: 'Admins can also mark a payment refunded.' },
    ],
    defaultValue: 'edit',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Admin view is in Scope.',
    applies: (ctx) => ctx.functions.includes('admin'),
  },
  {
    id: 'share-visibility',
    bucket: 'ask',
    kind: 'pick',
    question: 'Who can open a shared link?',
    why: 'This sets who can open the link and when it stops working.',
    options: [
      { id: 'expires', label: 'Anyone with the link, for 7 days', effect: 'No sign-in; the link expires after 7 days.' },
      { id: 'signed-in', label: 'Only signed-in people', effect: 'The link opens only for a signed-in session.' },
      { id: 'owner', label: 'Only the owner', effect: 'The link works only while the owner is signed in.' },
    ],
    defaultValue: 'expires',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Share links is in Scope.',
    applies: (ctx) => ctx.functions.includes('share'),
  },
  {
    id: 'uploads-kind',
    bucket: 'ask',
    kind: 'pick',
    question: 'What files can people add?',
    why: 'File types set the size limit and the preview rule.',
    options: [
      { id: 'images', label: 'Photos only', effect: 'JPEG, PNG or WebP; up to 5 MB each; 3 per record.' },
      { id: 'pdf', label: 'PDF only', effect: 'Up to 10 MB each; 1 per record.' },
      { id: 'both', label: 'Photos and PDFs', effect: 'Up to 5 MB each; 3 per record.' },
    ],
    defaultValue: 'images',
    mapsTo: { prd: 'Scope', prompt: 'Part 3 — Scope' },
    relevance: 'Applies because Photos and files is in Scope.',
    applies: (ctx) => ctx.functions.includes('uploads'),
  },
  {
    id: 'offline-scope',
    bucket: 'ask',
    kind: 'pick',
    question: 'What has to work offline?',
    why: 'Opening the saved list offline is simple. Saving offline needs a sync rule.',
    options: [
      { id: 'read', label: 'Open the saved list only', effect: 'The list opens offline; saving waits for a connection.' },
      { id: 'write', label: 'Read and save new records', effect: 'New records save locally and sync when back online.' },
    ],
    defaultValue: 'read',
    defaultFor: (ctx) => (/\bworks? offline\b|\bno connection\b|\bwithout (?:an? )?(?:internet|connection|signal)\b/i.test(ctx.raw) ? 'write' : 'read'),
    mapsTo: { prd: 'Scope', prompt: 'Part 3 — Scope' },
    relevance: 'Applies because Works offline is in Scope and records are shared on a server.',
    applies: (ctx) => ctx.functions.includes('offline') && stackById(ctx.stackId).caps.server,
  },
  {
    id: 'non-goal-guard',
    bucket: 'ask',
    kind: 'pick',
    question: 'What must v1 leave out?',
    why: 'A short non-goal list keeps the first build small enough to finish.',
    options: [
      { id: 'extras', label: 'Extra features beyond Scope', effect: 'Adds: No extra features beyond Scope in v1.' },
      { id: 'integrations', label: 'Third-party integrations', effect: 'Adds: No third-party integrations in v1.' },
      { id: 'mobile', label: 'A mobile app', effect: 'Adds: No mobile app in v1. The web app works at 375px.' },
    ],
    defaultValue: 'extras',
    mapsTo: { prd: 'Non-goals', prompt: 'Part 4 — Non-goals' },
    relevance: 'Applies only while Non-goals is empty.',
    applies: (ctx) => ctx.nonGoals.length === 0,
  },

  // ---------- Probe: machine facts ----------
  {
    id: 'platform',
    bucket: 'probe',
    kind: 'pick',
    question: 'Where does this run?',
    why: 'This picks the recipe of tools and the default commands.',
    options: [
      { id: 'web', label: 'Browser at 1440px and 375px', effect: 'Web app with a responsive layout.' },
      { id: 'phone', label: 'Phone first, browser too', effect: 'Phone layout leads; desktop still works.' },
      { id: 'cli', label: 'Terminal command', effect: 'Node command with usage output.' },
    ],
    defaultValue: 'web',
    defaultFor: (ctx) => (ctx.functions.includes('cli') ? 'cli' : 'web'),
    mapsTo: { prd: 'Stack & build options', prompt: 'Part 6 — Stack recipe' },
    relevance: 'Applies to every build that runs outside a terminal.',
    applies: (ctx) => !ctx.functions.includes('cli'),
  },
  {
    id: 'data-store',
    bucket: 'probe',
    kind: 'pick',
    question: 'Where do records live?',
    why: 'This picks where records are kept and what the privacy line says.',
    options: [
      { id: 'browser', label: 'This browser (localStorage)', effect: 'No server. Data stays on one device.' },
      { id: 'hosted', label: 'Hosted database', effect: 'Shared rows behind server routes; needs a host and a database URL.' },
      { id: 'file', label: 'Local files on disk', effect: 'Plain files in one folder; no server.' },
    ],
    defaultValue: 'browser',
    defaultFor: (ctx) => (ctx.functions.includes('cli') ? 'file' : needsServer(ctx.functions) ? 'hosted' : 'browser'),
    mapsTo: { prd: 'Data model', prompt: 'Part 7 — Data model' },
    relevance: 'Applies to every build that keeps records outside plain files in a terminal tool.',
    applies: (ctx) => !ctx.functions.includes('cli'),
  },
  {
    id: 'traffic',
    bucket: 'probe',
    kind: 'pick',
    question: 'How many people use it at the same time?',
    why: 'The number becomes the numbered performance limit in the prompt.',
    options: [
      { id: 'small', label: 'Up to 10 people', effect: 'One small server or one device is enough.' },
      { id: 'medium', label: 'Up to 1,000 people', effect: 'Add an index on the lookup field; cache the list.' },
      { id: 'large', label: 'Up to 10,000 people', effect: 'Add pagination and a background job for messages.' },
    ],
    defaultValue: 'small',
    defaultFor: (ctx) => (/\bclass(?:room)?\b|\bstudents?\b|\bschool\b|\bquiz\b/i.test(ctx.raw) ? 'medium' : 'small'),
    mapsTo: { prd: 'Performance & limits', prompt: 'Part 10 — Performance and limits' },
    relevance: 'Applies because records are shared on a server.',
    applies: (ctx) => stackById(ctx.stackId).caps.server,
  },
  {
    id: 'launch',
    bucket: 'probe',
    kind: 'pick',
    question: 'Where will it run when it ships?',
    why: 'The launch target decides the last build step and the environment rules.',
    options: [
      { id: 'local', label: 'On my machine only', effect: 'No hosting step. Run the command or open the built files.' },
      { id: 'static', label: 'Static host', effect: 'Build once, upload the folder. No server.' },
      { id: 'hosted', label: 'Hosted app with a database', effect: 'Environment variables hold the database URL and any provider keys.' },
    ],
    defaultValue: 'static',
    defaultFor: (ctx) => (ctx.functions.includes('cli') ? 'local' : needsServer(ctx.functions) ? 'hosted' : 'static'),
    mapsTo: { prd: 'Stack & build options', prompt: 'Part 6 — Stack recipe' },
    relevance: 'Applies to web builds; terminal tools run on the machine.',
    applies: (ctx) => !ctx.functions.includes('cli'),
  },

  // ---------- Default: technical judgment logged (no user input needed) ----------
  {
    id: 'default-stack',
    bucket: 'default',
    kind: 'note',
    question: 'Which recipe box should the build start from?',
    why: 'The stack is picked from the accepted functions, then scored by the local eval set.',
    defaultValue: 'Local web app',
    defaultFor: (ctx) => stackById(ctx.stackId).name,
    mapsTo: { prd: 'Stack & build options', prompt: 'Part 6 — Stack recipe' },
    relevance: 'Every build needs one recipe box.',
    applies: () => true,
  },
  {
    id: 'default-radius',
    bucket: 'default',
    kind: 'note',
    question: 'Keep the reference corner radius and spacing base?',
    why: 'One shape scale stops mixed corners and random spacing.',
    defaultValue: 'Radius and spacing come from the picked reference tokens.',
    mapsTo: { prd: 'Design direction', prompt: 'Part 5 — Design direction' },
    relevance: 'Every build gets the design tokens.',
    applies: () => true,
  },
  {
    id: 'default-states',
    bucket: 'default',
    kind: 'note',
    question: 'What states does every screen ship?',
    why: 'Empty, loading, error and success states stop half-built screens.',
    defaultValue: 'Every screen ships empty, loading, error and success states.',
    mapsTo: { prd: 'Screens & states', prompt: 'Part 8 — Screens and states' },
    relevance: 'Every build has screens.',
    applies: () => true,
  },
  {
    id: 'default-checks',
    bucket: 'default',
    kind: 'note',
    question: 'Where do acceptance checks come from?',
    why: 'Checks are derived from functions, consent outcomes and the goal; six is the floor.',
    defaultValue: 'Acceptance checks come from functions, consent outcomes and the goal. Six or more.',
    mapsTo: { prd: 'Acceptance checks', prompt: 'Part 11 — Verification' },
    relevance: 'Every build needs a definition of done.',
    applies: () => true,
  },
  {
    id: 'default-secrets',
    bucket: 'default',
    kind: 'note',
    question: 'How are keys handled?',
    why: 'No key is needed for this build. Live keys stay in hosting environment variables.',
    defaultValue: 'No key in code or chat. Keys live in hosting environment variables only.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Every build must keep secrets out of code.',
    applies: () => true,
  },
  {
    id: 'default-facts',
    bucket: 'default',
    kind: 'note',
    question: 'What happens to facts the brief does not give?',
    why: 'Vortex never invents facts. Missing facts stay out of the build.',
    defaultValue: 'Use only facts from the brief. Do not invent names, prices or promises.',
    mapsTo: { prd: 'Goal', prompt: 'Part 2 — Product context' },
    relevance: 'Every build must stay honest.',
    applies: () => true,
  },

  // ---------- Consent: consequential, plain consequence, default No ----------
  {
    id: 'consent-accounts',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Let people create real accounts and store sign-in details?',
    why: 'Accounts store emails and sessions on a server. You take on account recovery and privacy duties.',
    defaultValue: false,
    consequence: 'Stores emails and sessions on a server. You own account recovery and privacy duties.',
    refusal: 'Build Sign in as a local preview only: no real accounts, no passwords, no emails leave the browser.',
    allowance: 'Accounts use one-time email links. Sessions expire after 30 days. No passwords are stored.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Accounts and sign-in is in Scope.',
    applies: (ctx) => ctx.functions.includes('accounts'),
  },
  {
    id: 'consent-payments',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Take real payments?',
    why: 'Live charges need your payment-provider account and keys. Vortex never handles keys.',
    defaultValue: false,
    consequence: 'Real charges move money through your payment-provider account and keys. Refunds are your job.',
    refusal: 'Build Checkout in test mode only: no real charges, no provider key, and show a `Test mode` label on screen.',
    allowance: 'Checkout takes real payments through your payment provider. Live keys stay in hosting environment variables.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Payments is in Scope.',
    applies: (ctx) => ctx.functions.includes('payments'),
  },
  {
    id: 'consent-notify',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Send real email reminders?',
    why: 'Email needs a verified sending domain and a provider key.',
    defaultValue: false,
    consequence: 'Real messages reach inboxes from your sending domain. A wrong address can bounce or get marked as spam.',
    refusal: 'Do not send real email. Queue the reminder in the database and show it as a preview only.',
    allowance: 'Send through the email provider sandbox first. Real recipients turn on after the sending domain is verified.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Reminders is in Scope.',
    applies: (ctx) => ctx.functions.includes('notifications'),
  },
  {
    id: 'consent-admin',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Give admins access to every record?',
    why: 'An admin view can read and change other people’s records.',
    defaultValue: false,
    consequence: 'Admins can read every customer record. A leaked admin login exposes all rows.',
    refusal: 'Do not ship an admin back office in v1. Leave the Admin route out of the build.',
    allowance: 'Admins see every record and can change its status. No admin can delete rows in v1.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Admin view is in Scope.',
    applies: (ctx) => ctx.functions.includes('admin'),
  },
  {
    id: 'consent-public',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Make uploads or shared links open to anyone with the link?',
    why: 'Public links can leak and can be indexed if they are not locked down.',
    defaultValue: false,
    consequence: 'Anyone who has a link can open the file until it expires. A leaked link exposes that record.',
    refusal: 'Uploaded files stay private to their owner. Shared links open only inside the owner’s signed-in session.',
    allowance: 'Read-only links open without sign-in and expire after 7 days. No search indexing and no listing of links.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because Photos and files or Share links is in Scope.',
    applies: (ctx) => ctx.functions.includes('uploads') || ctx.functions.includes('share'),
  },
  {
    id: 'consent-analytics',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Allow third-party analytics or tracking?',
    why: 'Analytics sends visitor data to another company.',
    defaultValue: false,
    consequence: 'Visitor data goes to another company (for example Google Analytics). It can set cookies and needs a privacy notice.',
    refusal: 'No third-party analytics, pixels or ad trackers. Count only local events stored in your own database.',
    allowance: 'Add one privacy-friendly page counter. No ad pixels, no cross-site tracking, no personal data.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because this build runs in a browser.',
    applies: (ctx) => !ctx.functions.includes('cli'),
  },
  {
    id: 'consent-ai',
    bucket: 'consent',
    kind: 'yesno',
    question: 'Send user content to a third-party AI provider?',
    why: 'Content leaves your server and each call can cost money.',
    defaultValue: false,
    consequence: 'User text goes to a model provider. Calls cost money and the provider’s terms cover that data.',
    refusal: 'No third-party AI calls in v1. All logic runs on your server or in the browser with local rules.',
    allowance: 'Use one model provider with a server-side key in an environment variable. Cap spend per day and never send secrets.',
    mapsTo: { prd: 'Rules, permissions and consent', prompt: 'Part 9 — Rules, permissions and consent' },
    relevance: 'Applies because the brief asks for AI or generated content.',
    applies: (ctx) =>
      ctx.functions.includes('ai') ||
      /\bai\b|artificial intelligence|\bllm\b|\bchatbot\b|\bgpt\b|\bopenai\b|\bclaude\b|\bgemini\b|summari[sz]e|transcribe|generate (?:question )?cards?/i.test(ctx.raw),
  },
];

export function ruleById(id: string): Rule | undefined {
  return RULES.find((rule) => rule.id === id);
}

export interface Finding {
  id: string;
  bucket: Bucket;
  kind: Rule['kind'];
  question: string;
  why: string;
  options: RuleOption[];
  defaultValue: AnswerValue;
  answer: AnswerValue;
  resolved: boolean;
  mapsTo: MapRef;
  consequence?: string;
  relevance: string;
  source: 'default' | 'user';
  refusal?: string;
  allowance?: string;
}

export interface Conflict {
  id: string;
  title: string;
  detail: string;
  options: Array<{ id: 'drop-fn' | 'drop-nongoal'; label: string }>;
}

export interface CompletenessItem {
  id: string;
  label: string;
  weight: number;
  done: boolean;
}

export interface Completeness {
  percent: number;
  items: CompletenessItem[];
  missing: string[];
}

export interface EvalResult {
  findings: Finding[];
  ask: Finding[];
  probe: Finding[];
  defaults: Finding[];
  consents: Finding[];
  conflicts: Conflict[];
  completeness: Completeness;
  gaps: number;
  orphanQuestions: number;
}

const CONFLICT_DEFS: Array<{
  id: string;
  fnId: string;
  re: RegExp;
  title: string;
  detail: string;
  dropFn: string;
  dropGoal: string;
}> = [
  {
    id: 'conflict-payments',
    fnId: 'payments',
    re: /\bno (?:real )?payments?\b|\bno checkout\b|\bwithout payments?\b/i,
    title: 'Payments are in Scope and also in Non-goals.',
    detail: 'A build cannot both take payments and promise no payments. Pick one side.',
    dropFn: 'Keep the non-goal: drop Payments',
    dropGoal: 'Keep Payments: remove that non-goal',
  },
  {
    id: 'conflict-accounts',
    fnId: 'accounts',
    re: /\bno (?:user )?accounts?\b|\bno sign[ -]?(?:in|up)\b|\bwithout accounts?\b/i,
    title: 'Accounts are in Scope and also in Non-goals.',
    detail: 'Sign-in and a no-accounts promise cannot both be true. Pick one side.',
    dropFn: 'Keep the non-goal: drop Accounts',
    dropGoal: 'Keep Accounts: remove that non-goal',
  },
  {
    id: 'conflict-notify',
    fnId: 'notifications',
    re: /\bno (?:email|push|reminders?)\b/i,
    title: 'Reminders are in Scope and also in Non-goals.',
    detail: 'A build cannot send reminders and also promise no reminders. Pick one side.',
    dropFn: 'Keep the non-goal: drop Reminders',
    dropGoal: 'Keep Reminders: remove that non-goal',
  },
];

export function detectConflicts(session: Session): Conflict[] {
  const out: Conflict[] = [];
  CONFLICT_DEFS.forEach((def) => {
    if (!session.functions.includes(def.fnId)) return;
    const hit = session.nonGoals.find((goal) => def.re.test(goal));
    if (!hit) return;
    out.push({
      id: def.id,
      title: def.title,
      detail: `${def.detail} Non-goal: “${hit}”`,
      options: [
        { id: 'drop-fn', label: def.dropFn },
        { id: 'drop-nongoal', label: def.dropGoal },
      ],
    });
  });
  return out;
}

function defaultOf(rule: Rule, ctx: RuleCtx): AnswerValue {
  return rule.defaultFor ? rule.defaultFor(ctx) : rule.defaultValue;
}

export function optionLabel(rule: Rule | undefined, value: AnswerValue): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (!rule || !rule.options) return String(value);
  return rule.options.find((option) => option.id === value)?.label ?? String(value);
}

function makeFinding(rule: Rule, session: Session, ctx: RuleCtx): Finding {
  const isConsent = rule.bucket === 'consent';
  const def = defaultOf(rule, ctx);
  let answer: AnswerValue;
  let resolved: boolean;
  let source: Finding['source'];
  if (rule.bucket === 'default') {
    answer = def;
    resolved = true;
    source = rule.id === 'default-stack' && session.stackId !== recommendStack(session.functions, session.raw) ? 'user' : 'default';
  } else if (isConsent) {
    answer = session.consents[rule.id] ?? false;
    resolved = session.consents[rule.id] !== undefined;
    source = answer === true ? 'user' : 'default';
  } else if (rule.id === 'non-goal-guard' && session.answers[rule.id] === undefined && session.nonGoals.length > 0) {
    answer = def;
    resolved = true;
    source = 'default';
  } else {
    const raw = session.answers[rule.id];
    answer = raw === undefined ? def : raw;
    resolved = raw !== undefined;
    source = raw !== undefined ? 'user' : 'default';
  }
  return {
    id: rule.id,
    bucket: rule.bucket,
    kind: rule.kind,
    question: rule.question,
    why: rule.why,
    options: rule.options ?? [],
    defaultValue: def,
    answer,
    resolved,
    mapsTo: rule.mapsTo,
    consequence: rule.consequence,
    relevance: rule.relevance,
    source,
    refusal: rule.refusal,
    allowance: rule.allowance,
  };
}

/** Effective non-goals after the linter guard answer and the default analytics line. */
export function effectiveNonGoals(session: Session, findings?: Finding[]): string[] {
  const out = session.nonGoals.filter((goal) => goal.trim().length > 0);
  const guard = (findings ?? evaluate(session).findings).find((f) => f.id === 'non-goal-guard');
  if (guard && !session.nonGoals.length && typeof guard.answer === 'string') {
    const line = optionLabel(ruleById('non-goal-guard'), guard.answer);
    const mapped =
      guard.answer === 'integrations'
        ? 'No third-party integrations in v1.'
        : guard.answer === 'mobile'
          ? 'No mobile app in v1. The web app works at 375px.'
          : 'No extra features beyond Scope in v1.';
    if (line && !out.includes(mapped)) out.push(mapped);
  }
  if (!out.some((goal) => /analytics|tracking/i.test(goal))) out.push('No third-party analytics or ad tracking.');
  return out;
}

export function consentResult(session: Session, id: string): boolean {
  return session.consents[id] === true;
}

function computeCompleteness(session: Session, findings: Finding[], conflicts: Conflict[]): Completeness {
  const ask = findings.filter((f) => f.bucket === 'ask');
  const probe = findings.filter((f) => f.bucket === 'probe');
  const consents = findings.filter((f) => f.bucket === 'consent');
  const briefDone = Boolean(
    session.brief.name.trim() && session.brief.problem.trim() && session.brief.users.trim() && session.brief.goal.trim(),
  );
  const items: CompletenessItem[] = [
    { id: 'brief', label: 'Your idea, checked: name, problem, users and goal', weight: 20, done: briefDone },
    { id: 'non-goals', label: 'Things to leave out are listed', weight: 10, done: effectiveNonGoals(session, findings).length >= 1 },
    { id: 'functions', label: 'What it does and how it is built picked', weight: 10, done: session.functions.includes('capture') && Boolean(session.stackId) },
    { id: 'tokens', label: 'Look picked', weight: 10, done: Boolean(session.look.reference) },
    { id: 'ask', label: 'Your choices answered', weight: 15, done: ask.every((f) => f.resolved) },
    { id: 'probe', label: 'Where it runs answered', weight: 10, done: probe.every((f) => f.resolved) },
    { id: 'consents', label: 'Permission answers recorded', weight: 5, done: consents.every((f) => session.consents[f.id] !== undefined) },
    { id: 'conflicts', label: 'No clashes left', weight: 5, done: conflicts.length === 0 },
    { id: 'tool', label: 'Coding tool picked', weight: 5, done: TOOL_IDS.includes(session.build.tool) },
    {
      id: 'checks',
      label: 'Checks written (6 or more)',
      weight: 10,
      done: Boolean(session.brief.name.trim() && session.brief.goal.trim()),
    },
  ];
  const percent = items.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0);
  return { percent, items, missing: items.filter((item) => !item.done).map((item) => item.label) };
}

/** Evaluates relevance-filtered questions, consents, defaults, conflicts and completeness. Local rules only. */
export function evaluate(session: Session): EvalResult {
  const ctx = ctxOf(session);
  const findings = RULES.filter((rule) => rule.applies(ctx)).map((rule) => makeFinding(rule, session, ctx));
  // Local builds have no server database, so the refusal text must not mention one.
  if (!needsServer(session.functions)) {
    for (const finding of findings) {
      if (finding.id === 'consent-analytics') {
        finding.refusal = 'No third-party analytics, pixels or ad trackers. Count only local events stored on this device.';
      }
      if (finding.id === 'consent-public') {
        finding.refusal = 'No public links or public uploads in v1. Saved photos and files stay in this browser and are never shared.';
      }
    }
  }
  const conflicts = detectConflicts(session);
  const completeness = computeCompleteness(session, findings, conflicts);
  const ask = findings.filter((f) => f.bucket === 'ask');
  const probe = findings.filter((f) => f.bucket === 'probe');
  const defaults = findings.filter((f) => f.bucket === 'default');
  const consents = findings.filter((f) => f.bucket === 'consent');
  const prdTitles: readonly string[] = PRD_SECTION_TITLES;
  const promptTitles: readonly string[] = PROMPT_PART_TITLES;
  const orphanQuestions = RULES.filter((rule) => !prdTitles.includes(rule.mapsTo.prd) || !promptTitles.includes(rule.mapsTo.prompt)).length;
  const gaps = findings.filter((f) => !f.resolved).length + conflicts.length;
  return { findings, ask, probe, defaults, consents, conflicts, completeness, gaps, orphanQuestions };
}

/** Writes every needed consent gate as false until the person changes it. Default is No. */
export function ensureConsents(session: Session): Session {
  const ctx = ctxOf(session);
  const consents = { ...session.consents };
  RULES.filter((rule) => rule.bucket === 'consent' && rule.applies(ctx)).forEach((rule) => {
    if (consents[rule.id] === undefined) consents[rule.id] = false;
  });
  return { ...session, consents };
}

export function applyAnswer(session: Session, ruleId: string, value: AnswerValue): Session {
  const rule = ruleById(ruleId);
  if (!rule) return session;
  const now = new Date().toISOString();
  if (rule.bucket === 'consent') {
    return syncDecisions({ ...session, consents: { ...session.consents, [ruleId]: Boolean(value) }, updatedAt: now });
  }
  return syncDecisions({ ...session, answers: { ...session.answers, [ruleId]: value }, updatedAt: now });
}

export function resetAnswer(session: Session, ruleId: string): Session {
  const rule = ruleById(ruleId);
  if (!rule || rule.bucket === 'consent') return session;
  const answers = { ...session.answers };
  delete answers[ruleId];
  return syncDecisions({ ...session, answers, updatedAt: new Date().toISOString() });
}

export function resolveConflict(session: Session, conflictId: string, optionId: 'drop-fn' | 'drop-nongoal'): Session {
  const def = CONFLICT_DEFS.find((item) => item.id === conflictId);
  if (!def) return session;
  const now = new Date().toISOString();
  if (optionId === 'drop-fn') {
    const functions = session.functions.filter((id) => id !== def.fnId);
    // Dropping the function also drops its consent gate so it does not linger in the prompt.
    const consents = { ...session.consents };
    const related: Record<string, string> = { payments: 'consent-payments', accounts: 'consent-accounts', notifications: 'consent-notify' };
    if (related[def.fnId]) delete consents[related[def.fnId]];
    const answers = { ...session.answers };
    ['payments-when', 'accounts-signin', 'notify-channel'].forEach((id) => delete answers[id]);
    return syncDecisions({ ...session, functions, consents, answers, updatedAt: now });
  }
  const nonGoals = session.nonGoals.filter((goal) => !def.re.test(goal));
  return syncDecisions({ ...session, nonGoals, updatedAt: now });
}

const PACE_LABELS: Record<Session['build']['pace'], string> = {
  fast: 'Fast — fewer turns',
  balanced: 'Balanced — recommended',
  deep: 'Deep — second review pass',
};

/** Adds or refreshes one decision-log entry for every question, consent, default and build option. */
export function syncDecisions(session: Session): Session {
  const now = new Date().toISOString();
  const ev = evaluate(session);
  const entries: Decision[] = [];
  ev.findings.forEach((f) => {
    const rule = ruleById(f.id);
    let choice: string;
    if (f.bucket === 'consent') {
      choice = f.answer === true ? 'Yes' : 'No (default)';
    } else if (typeof f.answer === 'boolean') {
      choice = f.answer ? 'Yes' : 'No';
    } else {
      choice = f.bucket === 'default' ? String(f.answer) : optionLabel(rule, f.answer);
    }
    entries.push({
      id: f.id,
      at: now,
      bucket: f.bucket,
      question: f.question,
      choice,
      why: f.why,
      source: f.source,
      mapsTo: `${f.mapsTo.prd} · ${f.mapsTo.prompt.split(' — ')[0]}`,
    });
  });
  const stack = stackById(session.stackId);
  const stackDefault = recommendStack(session.functions, session.raw) === session.stackId;
  entries.push({
    id: 'build-pace',
    at: now,
    bucket: 'default',
    question: 'Build pace',
    choice: PACE_LABELS[session.build.pace],
    why: 'Fast saves turns and tokens. Balanced is the default. Deep adds a second read-only review pass.',
    source: session.build.pace === 'balanced' ? 'default' : 'user',
    mapsTo: 'Stack & build options · Part 6',
  });
  entries.push({
    id: 'build-animations',
    at: now,
    bucket: 'default',
    question: 'Extra animation polish',
    choice: session.build.animations ? 'On — under 300ms, reduced motion respected' : 'Off (default) — motion only where it explains state',
    why: 'Extra motion costs time and tokens. Off is the safe default.',
    source: session.build.animations ? 'user' : 'default',
    mapsTo: 'Design direction · Part 5',
  });
  entries.push({
    id: 'build-subagents',
    at: now,
    bucket: 'default',
    question: 'Helper subagents during the build',
    choice: session.build.subagents ? 'On (default) — split work by owner' : 'Off — one worker does every step',
    why: 'Subagents cut wall time; they use more tokens. On by default for parallel work.',
    source: session.build.subagents ? 'default' : 'user',
    mapsTo: 'Delivery & response format · Part 12',
  });
  entries.push({
    id: 'build-tool',
    at: now,
    bucket: 'default',
    question: 'Target coding tool',
    choice: TOOL_LABELS[session.build.tool],
    why: 'The wrapper line and file name change per tool. The prompt body is the same.',
    source: session.build.tool === 'chat' ? 'default' : 'user',
    mapsTo: 'Delivery & response format · Part 12',
  });
  entries.push({
    id: 'stack-note',
    at: now,
    bucket: 'default',
    question: 'Stack recipe details',
    choice: `${stack.name} · ${stack.libs.length} libraries`,
    why: `${stack.why} ${stack.seedNote}`,
    source: stackDefault ? 'default' : 'user',
    mapsTo: 'Stack & build options · Part 6',
  });

  const existing = new Map(session.decisions.map((decision) => [decision.id, decision]));
  const decisions = entries.map((entry) => {
    const prev = existing.get(entry.id);
    if (prev && prev.choice === entry.choice && prev.source === entry.source && prev.question === entry.question) return prev;
    return { ...entry, at: prev?.at ?? now };
  });
  return { ...session, decisions };
}

export interface LintCheck {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface LintMeta {
  conflicts: number;
  doneChecks: number;
  nonGoals: number;
  orphanQuestions: number;
  cli: boolean;
  consents: number;
}

const HYPE = /\b(?:unlock|supercharge|seamless(?:ly)?|elevate|effortlessly|game[- ]changing|revolutionary|cutting[- ]edge|next[- ]level|leverage|robust)\b/i;
const LEFT_OVERS = /TBD|TODO|FIXME|Lorem ipsum|NEEDS OWNER|\[Add |\[insert |placehold(?:er|e) text|undefined|NaN|\[object Object\]/i;

/** Checks the compiled PRD and prompt against the linter rules. */
export function lintSpecText(prd: string, prompt: string, meta: LintMeta): LintCheck[] {
  const part10 = prompt.split('## Part 10 — Performance and limits')[1]?.split('## Part 11 — Verification')[0] ?? '';
  const numberedPerf = part10.split('\n').filter((line) => /^\d+\.\s+\S/.test(line)).length;
  const screenActions = (prompt.match(/Primary action:/g) ?? []).length;
  const checks: LintCheck[] = [
    {
      id: 'nouns',
      label: 'Nouns defined',
      pass: /## Part 7 — Data model/.test(prompt) && /Data nouns:/.test(prompt) && /- \*\*[A-Z][A-Za-z]+\*\* \(/.test(prompt),
      detail: 'Every data noun in the prompt has fields in Part 7.',
    },
    {
      id: 'commands',
      label: 'Commands and example output',
      pass: /## Part 11 — Verification/.test(prompt) && /Example output:/.test(prompt) && /npm install/.test(prompt),
      detail: 'Part 11 lists runnable commands with one example output line each.',
    },
    {
      id: 'screens',
      label: 'Screens have a primary action and states',
      pass: (meta.cli ? screenActions >= 1 : screenActions >= 2) && /States: Empty, Loading, Error, Success/.test(prompt),
      detail: `${screenActions} ${meta.cli ? 'terminal' : 'screen'}${screenActions === 1 ? '' : 's'} name a primary action; each lists four states.`,
    },
    {
      id: 'consent',
      label: 'Actions carry consent or refusal',
      pass:
        /## Part 9 — Rules, permissions and consent/.test(prompt) &&
        ((meta.consents > 0 && /(?:Refusal|Allowed):/.test(prompt) && /Consent record:/.test(prompt)) ||
          (meta.consents === 0 && /No consent gates apply/.test(prompt))),
      detail:
        meta.consents > 0
          ? 'Every consent gate is recorded as Allowed or Refusal in Part 9.'
          : 'No consent gates apply to this build, and Part 9 says so.',
    },
    {
      id: 'perf',
      label: 'Performance numbered',
      pass: numberedPerf >= 3 && /\d/.test(part10),
      detail: `${numberedPerf} numbered limits in Part 10.`,
    },
    {
      id: 'contradictions',
      label: 'No contradictions',
      pass: meta.conflicts === 0,
      detail: meta.conflicts === 0 ? 'Scope and non-goals agree.' : `${meta.conflicts} conflict(s) between Scope and Non-goals.`,
    },
    {
      id: 'done-checks',
      label: 'Six or more done checks',
      pass: meta.doneChecks >= 6,
      detail: `${meta.doneChecks} acceptance checks.`,
    },
    {
      id: 'hype',
      label: 'No hype or leftover markers',
      pass: !HYPE.test(prompt) && !HYPE.test(prd) && !LEFT_OVERS.test(prompt) && !LEFT_OVERS.test(prd),
      detail: 'No banned hype words, no placeholder or unfilled marker text.',
    },
    {
      id: 'non-goals',
      label: 'Non-goals present',
      pass: meta.nonGoals >= 1 && /## Part 4 — Non-goals/.test(prompt),
      detail: `${meta.nonGoals} non-goals in Part 4.`,
    },
    {
      id: 'relevance',
      label: 'No orphan questions',
      pass: meta.orphanQuestions === 0,
      detail: 'Every question maps to a PRD section and one prompt part.',
    },
  ];
  return checks;
}

export { PACE_IDS };
