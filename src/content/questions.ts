import type { BuildPace, HouseRuleId, StepId } from '../types';

export interface OptionDef {
  id: string;
  title: string;
  line: string;
}

export interface PurposeExample {
  id: string;
  label: string;
  purpose: string;
  audience: string;
  done: string;
}

export const MUST_HAVES: OptionDef[] = [
  { id: 'sign-in', title: 'People can sign in', line: 'A simple account with email. No password needed.' },
  { id: 'phone', title: 'Works well on a phone', line: 'Every screen fits a 375px-wide phone.' },
  { id: 'payments', title: 'Takes payments', line: 'Card payment and a receipt.' },
  { id: 'email', title: 'Sends email updates', line: 'A short email when something changes.' },
  { id: 'saves', title: 'Saves everything safely', line: 'Nothing is lost when the page closes.' },
  { id: 'search', title: 'People can search', line: 'Find any saved item by word.' },
  { id: 'admin', title: 'An admin view', line: 'One page to see everyone and everything.' },
  { id: 'offline', title: 'Works offline', line: 'Keeps working without a connection.' },
  { id: 'share', title: 'Share by link', line: 'A read-only link for one page or item.' },
  { id: 'upload', title: 'Upload photos or files', line: 'Attach a file to a record.' },
];

export const MUST_NOTS: OptionDef[] = [
  { id: 'no-ads', title: 'No ads or tracking', line: 'No third-party analytics, pixels or ad scripts.' },
  { id: 'no-signup', title: 'No sign-up needed to try it', line: 'A visitor can do the main thing before making an account.' },
  { id: 'no-card', title: 'No card details stored', line: 'Payments go through a provider. Card numbers never touch the app.' },
  { id: 'no-filler', title: 'No filler or hype copy', line: 'No "amazing", "seamless" or exclamation marks.' },
  { id: 'no-dark', title: 'No hidden fees or dark patterns', line: 'Every price and cancel button sits in plain sight.' },
  { id: 'no-email', title: 'No emails without asking', line: 'Nothing is sent to a person unless they started it.' },
  { id: 'no-public', title: 'Nothing is public by default', line: 'Every page stays private until someone chooses to share it.' },
];

export interface HouseRuleDef {
  id: HouseRuleId;
  title: string;
  line: string;
}

/**
 * House rules from the Vortex Protocol: Orchestrator Charter (version 2, 23 December 2026).
 */
export const HOUSE_RULES: HouseRuleDef[] = [
  {
    id: 'plain-words',
    title: 'Plain words only',
    line: 'Short sentences. No hype, filler or slogans.',
  },
  {
    id: 'no-invented-facts',
    title: 'No invented facts',
    line: 'Missing facts are marked NEEDS OWNER, never guessed.',
  },
  {
    id: 'reference-first',
    title: 'Look before build',
    line: 'Pick the look from the reference pack before any screen is built.',
  },
  {
    id: 'numbers-not-adjectives',
    title: 'Numbers, not adjectives',
    line: 'Exact colours, sizes, spacing and timings.',
  },
  {
    id: 'freeze-contract',
    title: 'Freeze the plan first',
    line: 'Write the brief, architecture and shared types before any build work.',
  },
  {
    id: 'one-owner',
    title: 'One lead, one owner per file',
    line: 'Only the orchestrator talks to you. Each helper owns its files; no two edit the same file at once.',
  },
  {
    id: 'separate-verifier',
    title: 'Workers never grade their own work',
    line: 'A separate read-only checker verifies every gate.',
  },
  {
    id: 'check-order',
    title: 'Check in a fixed order',
    line: 'Types, lint, build, tests, browser, then a read-only design check.',
  },
  {
    id: 'retry-caps',
    title: 'Two retries, then stop',
    line: 'Classify each failure. Retry twice at most. Stop after three re-plans.',
  },
  {
    id: 'ask-before',
    title: 'Ask before spend, delete, send or deploy',
    line: 'Also before schema changes, auth, payments and new paid services.',
  },
  {
    id: 'status-every-turn',
    title: 'Report after every wave',
    line: 'Done, in progress, blocked, next, and a percent, plus a short build receipt.',
  },
  {
    id: 'screenshot-check',
    title: 'Check it with screenshots',
    line: 'Compare 1440px and 375px renders with the look you picked, in light and dark.',
  },
  {
    id: 'decision-log',
    title: 'Keep the decision log',
    line: 'Add decisions, gotchas and dead ends to docs/ARCHITECT.md.',
  },
  {
    id: 'no-secrets',
    title: 'No secrets in the project',
    line: 'Keys and tokens stay out of files and the spec.',
  },
];

export const HOUSE_RULE_SOURCE =
  "From the Vortex Protocol: Orchestrator Charter (version 2, 23 December 2026).";

export interface PaceDef {
  id: BuildPace;
  label: string;
  line: string;
  turnNote: string;
}

export const BUILD_PACES: PaceDef[] = [
  {
    id: 'fast',
    label: 'Fast',
    line: 'No hand-back turns. Fewer turns and the fewest tokens.',
    turnNote: 'no hand-back turns',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    line: 'All seven helpers, ask, work, hand back, verdict. Recommended.',
    turnNote: 'one pass from all seven helpers',
  },
  {
    id: 'careful',
    label: 'Careful',
    line: 'Balanced plus a second read-only Critic pass. More turns and more tokens.',
    turnNote: 'a second Critic pass',
  },
];

export const PURPOSE_EXAMPLES: PurposeExample[] = [
  {
    id: 'barber',
    label: 'Barber booking',
    purpose:
      'A booking page for a barber with one chair so clients can book a cut without texting back and forth.',
    audience: 'A barber with one chair who takes bookings by text message.',
    done: 'a client books and pays for a cut from their phone in under two minutes, and the barber sees it on one screen.',
  },
  {
    id: 'expenses',
    label: 'Freelance expenses',
    purpose:
      'A simple expense tracker for freelancers to log receipts, see what is owed at tax time and export one clean sheet for an accountant.',
    audience: 'A freelance designer who keeps receipts in a phone folder and sorts them twice a year.',
    done: 'a freelancer logs a receipt in 20 seconds and exports a clean sheet their accountant accepts.',
  },
  {
    id: 'lessons',
    label: 'Music lesson planner',
    purpose:
      'A lesson planner for music teachers to plan weekly practice, note what each student worked on and share a short recap with parents.',
    audience: 'A piano teacher with 14 students who plans lessons in a paper notebook.',
    done: 'a teacher plans next week for every student in ten minutes and sends each parent a recap.',
  },
];

export interface StepDef {
  id: StepId;
  label: string;
  /** Short name for the rail. */
  rail: string;
}

export const STEPS: StepDef[] = [
  { id: 'name', label: 'Name', rail: 'Name' },
  { id: 'look', label: 'Look', rail: 'Design reference' },
  { id: 'purpose', label: 'Purpose', rail: 'What it is for' },
  { id: 'audience', label: 'People', rail: 'Who it is for' },
  { id: 'must', label: 'Must-haves', rail: 'What it must do' },
  { id: 'never', label: 'Never', rail: 'What it must not do' },
  { id: 'done', label: 'Done', rail: 'Done looks like' },
  { id: 'clarify', label: 'Clarify', rail: 'Quick questions' },
  { id: 'rules', label: 'House rules', rail: 'Rules every spec keeps' },
  { id: 'review', label: 'Build', rail: 'Review and build' },
];

export const STEP_COUNT = STEPS.length;
export const REVIEW_STEP = STEP_COUNT - 1;
export const CLARIFY_STEP = STEPS.findIndex((step) => step.id === 'clarify');
