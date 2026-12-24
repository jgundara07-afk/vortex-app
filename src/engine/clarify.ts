import type { Answers, DecisionItem } from '../types';

function has(answers: Answers, id: string): boolean {
  return answers.mustHaves.includes(id);
}

function hasNot(answers: Answers, id: string): boolean {
  return answers.mustNots.includes(id);
}

/**
 * Rapid yes/no questions for the Clarify step.
 * Conflicts come first, then questions tied to picked must-haves, then one scope question.
 * Nothing is asked when the answer would add nothing new.
 */
export function buildClarify(answers: Answers): DecisionItem[] {
  const items: DecisionItem[] = [];

  // Conflicts between two answers the person picked.
  if (has(answers, 'offline') && has(answers, 'payments')) {
    items.push({
      id: 'conflict-offline-payments',
      kind: 'conflict',
      question: 'Payments need a connection. Should the app let people finish paying when the connection comes back?',
      why: 'Conflict between “Works offline” and “Takes payments”.',
      suggested: true,
      yes: 'Offline: a payment can be queued and finished when the connection comes back.',
      no: 'Offline: the pay button is hidden and one plain line says payments need a connection.',
    });
  }
  if (has(answers, 'offline') && has(answers, 'admin')) {
    items.push({
      id: 'conflict-offline-admin',
      kind: 'conflict',
      question: 'The admin view needs live data. Should the admin view stay online only?',
      why: 'Conflict between “Works offline” and “An admin view”.',
      suggested: true,
      yes: 'Admin is online only and says so when the connection is down.',
      no: 'Admin shows the last saved copy and marks it “May be out of date”.',
    });
  }
  if (hasNot(answers, 'no-signup') && has(answers, 'saves')) {
    items.push({
      id: 'conflict-no-signup-saves',
      kind: 'conflict',
      question: 'Without accounts, saved data stays on this device. Is device-only saving OK for the first build?',
      why: 'Conflict between “No sign-up needed to try it” and “Saves everything safely”.',
      suggested: true,
      yes: 'Saved data stays on this device and nothing is uploaded.',
      no: 'Device-only saving is not enough. Add “People can sign in” before the first build.',
    });
  }
  if (hasNot(answers, 'no-signup') && has(answers, 'admin')) {
    items.push({
      id: 'conflict-no-signup-admin',
      kind: 'conflict',
      question: 'An admin view needs a sign-in. Should admins sign in while visitors do not?',
      why: 'Conflict between “No sign-up needed to try it” and “An admin view”.',
      suggested: true,
      yes: 'Admins sign in. Visitors can try the main thing without an account.',
      no: 'Sign-in is needed for everyone before the admin view opens.',
    });
  }
  if (hasNot(answers, 'no-public') && has(answers, 'share')) {
    items.push({
      id: 'conflict-no-public-share',
      kind: 'conflict',
      question: 'A share link opens one page to anyone who has the link. Should every share link be made on purpose and be read-only?',
      why: 'Conflict between “Nothing is public by default” and “Share by link”.',
      suggested: true,
      yes: 'Share links are made one at a time, are read-only, and can be turned off.',
      no: 'Share by link is dropped from the first build and marked NEEDS OWNER.',
    });
  }

  // Questions tied to must-haves, in catalogue order.
  if (has(answers, 'sign-in')) {
    items.push({
      id: 'sign-in-link',
      kind: 'clarify',
      question: 'Should people sign in with a one-time email link, with no password?',
      why: 'From your must-have: People can sign in.',
      suggested: true,
      yes: 'Sign-in sends a one-time link to the person’s email. No password is stored.',
      no: 'Sign-in uses a password. Store a salted hash, never the password itself.',
    });
  }
  if (has(answers, 'payments')) {
    items.push({
      id: 'payments-provider',
      kind: 'clarify',
      question: 'Should payments go through a hosted provider, with no card details in the app?',
      why: 'From your must-have: Takes payments.',
      suggested: true,
      yes: 'Payments go through a hosted provider. Card numbers never touch the app or its database.',
      no: 'Card details are entered in the app. That needs a security review before launch.',
    });
  }
  if (has(answers, 'email')) {
    items.push({
      id: 'email-updates',
      kind: 'clarify',
      question: 'Should updates send one short email per change, not a daily digest?',
      why: 'From your must-have: Sends email updates.',
      suggested: true,
      yes: 'Each change sends one short email.',
      no: 'Updates wait and go out as one daily email.',
    });
  }
  if (has(answers, 'search')) {
    items.push({
      id: 'search-live',
      kind: 'clarify',
      question: 'Should search match titles and text as someone types?',
      why: 'From your must-have: People can search.',
      suggested: true,
      yes: 'Search matches titles and text as someone types.',
      no: 'Search runs when the person presses Enter.',
    });
  }
  if (has(answers, 'admin')) {
    items.push({
      id: 'admin-private',
      kind: 'clarify',
      question: 'Should the admin view need a sign-in?',
      why: 'From your must-have: An admin view.',
      suggested: true,
      yes: 'The admin view opens only after sign-in.',
      no: 'The admin view opens to anyone with the link.',
    });
  }
  if (has(answers, 'offline')) {
    items.push({
      id: 'offline-sync',
      kind: 'clarify',
      question: 'Should offline changes sync when the connection comes back?',
      why: 'From your must-have: Works offline.',
      suggested: true,
      yes: 'Changes made offline sync when the connection comes back.',
      no: 'Offline changes stay on the device, and the app says so in plain words.',
    });
  }
  if (has(answers, 'share')) {
    items.push({
      id: 'share-readonly',
      kind: 'clarify',
      question: 'Should shared links be read-only?',
      why: 'From your must-have: Share by link.',
      suggested: true,
      yes: 'Shared links are read-only and show no edit controls.',
      no: 'People with a shared link can also edit.',
    });
  }
  if (has(answers, 'upload')) {
    items.push({
      id: 'upload-types',
      kind: 'clarify',
      question: 'Should uploads accept photos and PDFs only in the first build?',
      why: 'From your must-have: Upload photos or files.',
      suggested: true,
      yes: 'Uploads accept photos and PDFs, up to 10 MB each.',
      no: 'Uploads accept any file up to 10 MB each.',
    });
  }

  items.push({
    id: 'scope',
    kind: 'clarify',
    question: 'Should the first build skip anything that is not in this spec?',
    why: 'Keeps the first build small enough to finish and check.',
    suggested: true,
    yes: 'Anything not listed in this spec stays out of the first build.',
    no: 'Add a short list of extras before the build and mark each one NEEDS OWNER.',
  });

  return items;
}

/** The answer that stands for one item: the stored choice, or the suggested one. */
export function clarifyValue(answers: Answers, item: DecisionItem): boolean {
  const stored = answers.clarify[item.id];
  return typeof stored === 'boolean' ? stored : item.suggested;
}

export interface ClarifySummary {
  total: number;
  conflicts: number;
  onSuggested: number;
  changed: number;
}

export function clarifySummary(answers: Answers, items: DecisionItem[]): ClarifySummary {
  let changed = 0;
  let conflicts = 0;
  items.forEach((item) => {
    if (item.kind === 'conflict') conflicts += 1;
    if (typeof answers.clarify[item.id] === 'boolean' && answers.clarify[item.id] !== item.suggested) changed += 1;
  });
  return { total: items.length, conflicts, onSuggested: items.length - changed, changed };
}

/** True when a stored answer differs from the suggested one. */
export function isChanged(answers: Answers, item: DecisionItem): boolean {
  return typeof answers.clarify[item.id] === 'boolean' && answers.clarify[item.id] !== item.suggested;
}

/** One plain line that says what the standing answer means for the build. */
export function clarifyLine(answers: Answers, item: DecisionItem): string {
  return clarifyValue(answers, item) ? item.yes : item.no;
}
