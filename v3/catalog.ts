export interface CatalogEntity {
  name: string;
  fields: string[];
}

export interface CatalogItem {
  id: string;
  label: string;
  /** One plain line shown on the Shape card. Uses {object}. */
  line: string;
  category: 'Core' | 'Access' | 'Money' | 'Content' | 'Reach' | 'Ops';
  needsServer: boolean;
  always?: boolean;
  keywords: RegExp;
  screens: string[];
  entity: CatalogEntity | null;
  /** Extra nouns the function needs in the data model. */
  extraEntities?: CatalogEntity[];
  clause: string;
  check: string;
  nonGoal: string;
}

/** The function cards. Cards that do not apply to the build are filtered out by relevance. */
export const CATALOG: CatalogItem[] = [
  {
    id: 'capture',
    label: 'Capture the main thing',
    line: 'People add, edit and see one {object}. This is the core of the build.',
    category: 'Core',
    needsServer: false,
    always: true,
    keywords: /$^/,
    screens: [],
    entity: { name: '{Object}', fields: ['id', 'title', 'notes', 'status', 'createdAt'] },
    clause: 'People can add, edit and see one {object}.',
    check: 'A new {object} can be added, edited, and is still there after a reload.',
    nonGoal: '',
  },
  {
    id: 'accounts',
    label: 'Accounts and sign-in',
    line: 'People sign in with an email link so their records follow them.',
    category: 'Access',
    needsServer: true,
    keywords: /\bsign[ -]?in\b|\blog[ -]?in\b|\baccounts?\b|\bpasswords?\b|\bauth\b/i,
    screens: ['Sign in'],
    entity: { name: 'User', fields: ['id', 'email', 'createdAt'] },
    clause: 'People sign in with a one-time email link. No passwords are stored in v1.',
    check: 'A new person can request a sign-in link, and the session stays after a reload.',
    nonGoal: 'No user accounts or sign-in in v1.',
  },
  {
    id: 'payments',
    label: 'Payments',
    line: 'People pay by card at checkout through a payment provider.',
    category: 'Money',
    needsServer: true,
    keywords: /\bpay(?:ment|ments|ing)?\b|\bcheckout\b|\bstripe\b|\bdeposits?\b|\bpay by card\b|\bcard payments?\b|\bcharges? (?:a|the) (?:fee|card)\b/i,
    screens: ['Checkout'],
    entity: { name: 'Payment', fields: ['id', 'recordId', 'amountCents', 'currency', 'status', 'providerRef'] },
    clause: 'People pay by card through the payment provider. Card details never touch this app or its database.',
    check: 'A test payment completes, the record shows Paid, and a declined card shows a plain error.',
    nonGoal: 'No payments or checkout in v1.',
  },
  {
    id: 'bookings',
    label: 'Booking times',
    line: 'Clients pick an open day or time slot; a taken slot closes.',
    category: 'Content',
    needsServer: true,
    keywords: /\bbook(?:ing|ings)\b|\bappointments?\b|\bslots?\b|\bschedul(?:e|ing)\b|\breservations?\b|\bclients? pick\b/i,
    screens: ['Book a time'],
    entity: { name: 'Booking', fields: ['id', 'recordId', 'startsAt', 'endsAt', 'status'] },
    clause: 'People pick one open day or time slot from a list. A taken slot no longer shows as open.',
    check: 'A person picks an open slot, it disappears from the open list, and it survives a reload.',
    nonGoal: 'No online booking in v1.',
  },
  {
    id: 'search',
    label: 'Search and filter',
    line: 'People find a record by typing a word or picking a filter.',
    category: 'Content',
    needsServer: false,
    keywords: /\bsearch(?:es|ing)?\b|\bfind\b|\bfilter(?:ing)?\b/i,
    screens: [],
    entity: null,
    clause: 'People search and filter the list by text.',
    check: 'Typing a word filters the list; a word with no match shows a plain empty message.',
    nonGoal: 'No search or filters in v1.',
  },
  {
    id: 'uploads',
    label: 'Photos and files',
    line: 'People attach a photo or file to a record.',
    category: 'Content',
    needsServer: false,
    keywords: /\buploads?\b|\bphotos?\b|\bimages?\b|\battachments?\b|\battach\b/i,
    screens: [],
    entity: { name: 'Upload', fields: ['id', 'recordId', 'fileName', 'mimeType', 'sizeBytes'] },
    clause: 'People attach up to 3 photos of 5 MB each to a record.',
    check: 'Adding a photo shows a small preview, and the photo is listed again after a reload.',
    nonGoal: 'No photo or file uploads in v1.',
  },
  {
    id: 'notifications',
    label: 'Reminders and email',
    line: 'People get a reminder before a time, or an email when someone replies.',
    category: 'Reach',
    needsServer: true,
    keywords: /\breminders?\b|\bnotif(?:y|ication|ications)\b|\be-?mails?\b|\bsend updates?\b/i,
    screens: [],
    entity: { name: 'Message', fields: ['id', 'recordId', 'channel', 'to', 'sendAt', 'status'] },
    clause: 'Messages (reminders or reply emails) are queued with the right time and address. Nothing sends until email consent is Yes.',
    check: 'A message is queued once for the right time and address; with email consent No, it stays a preview.',
    nonGoal: 'No email or push reminders in v1.',
  },
  {
    id: 'admin',
    label: 'Admin view',
    line: 'An admin sees every record in one table and changes its status.',
    category: 'Ops',
    needsServer: true,
    keywords: /\badmins?\b|\bback[ -]?office\b|\bdashboard\b|\bmanage\b|\bmoderat/,
    screens: ['Admin'],
    entity: null,
    clause: 'An admin sees every record in one table and can change its status.',
    check: 'An admin sees all records in a table; a status change saves and shows on reload.',
    nonGoal: 'No admin back office in v1.',
  },
  {
    id: 'share',
    label: 'Share links',
    line: 'People share one read-only link for their list and can turn it off.',
    category: 'Reach',
    needsServer: true,
    keywords: /\bshare\b|\bsharing\b|\bshared (?:link|shelf|page|view)\b|read-only link/i,
    screens: ['Share link'],
    entity: { name: 'ShareLink', fields: ['id', 'recordId', 'token', 'expiresAt', 'revoked'] },
    clause: 'People create one read-only link for their list and can turn the link off. The link expires after 7 days.',
    check: 'A shared link opens a read-only view; content cannot be edited there and revoking it closes the link.',
    nonGoal: 'No public share links in v1.',
  },
  {
    id: 'offline',
    label: 'Works offline',
    line: 'The list opens and new entries save without a connection.',
    category: 'Content',
    needsServer: false,
    keywords: /\boffline\b|\bno connection\b|\bwithout (?:an? )?(?:internet|connection|signal)\b/i,
    screens: [],
    entity: null,
    clause: 'The app opens without a connection and saves records on this device. No network call is needed.',
    check: 'With the network off, the app opens, a new entry saves and is still there after reload.',
    nonGoal: 'No offline mode in v1.',
  },
  {
    id: 'reports',
    label: 'Export CSV and totals',
    line: 'People export the list as CSV and see one summary count.',
    category: 'Ops',
    needsServer: false,
    keywords: /\bcsv\b|\breports?\b|\bsummary\b|\bexport\b(?!\s+(?:a\s+)?pdf)/i,
    screens: [],
    entity: null,
    clause: 'People export the current list as CSV and see a summary count on screen.',
    check: 'The CSV opens in a spreadsheet with the same rows shown on screen, and the count matches.',
    nonGoal: 'No CSV export or totals in v1.',
  },
  {
    id: 'pdf',
    label: 'PDF export',
    line: 'People export the chart or list as a print-ready PDF.',
    category: 'Ops',
    needsServer: false,
    keywords: /\bexport (?:a )?pdf\b|\bpdf export\b|\bprintable\b/i,
    screens: [],
    entity: null,
    clause: 'People export the current view as a print-ready PDF.',
    check: 'Export makes a PDF that opens with every record in the right place.',
    nonGoal: 'No PDF export in v1.',
  },
  {
    id: 'cli',
    label: 'Terminal command',
    line: 'The tool runs from the terminal with one clear usage line.',
    category: 'Core',
    needsServer: false,
    keywords: /\bcli\b|\bcommand[ -]line\b|\bterminal\b|\bshell script\b|\bcommand\b/i,
    screens: ['Terminal'],
    entity: null,
    clause: 'The tool runs as one terminal command. `--help` prints usage and one example.',
    check: 'Running the command with an example input prints the expected output; `--help` prints usage.',
    nonGoal: 'No terminal command in v1.',
  },
  {
    id: 'rsvp',
    label: 'RSVP and guest list',
    line: 'Guests open a page, RSVP and pick what they bring. The host sees one guest list.',
    category: 'Reach',
    needsServer: true,
    keywords: /\brsvps?\b|\bguest list\b|\bguests? (?:rsvp|sign up|reserve|bring)\b/i,
    screens: ['RSVP', 'Guest list'],
    entity: { name: 'Guest', fields: ['id', 'name', 'email', 'attending', 'dish', 'note', 'createdAt'] },
    clause: 'Guests open a page, RSVP with their name, see the details, and pick something to bring. The host sees one guest list.',
    check: 'A guest RSVPs without an account, the host list shows the reply, and the page shows the address.',
    nonGoal: 'No guest list or RSVPs in v1.',
  },
  {
    id: 'game',
    label: 'Play a round',
    line: 'Two players take turns on one device. A round ends with a score.',
    category: 'Content',
    needsServer: false,
    keywords: /\bgame\b|\bdraw(?:ing)? (?:game|word)\b|\bguess(?:ing)?\b|\btake turns\b|\bturn-based\b|\bpuzzle\b|\bhigh ?scores?\b|\bsnake\b|\bplay a round\b/i,
    screens: ['Play'],
    entity: { name: 'Round', fields: ['id', 'word', 'drawer', 'guesses', 'score', 'status', 'createdAt'] },
    clause: 'Two players take turns on one device: one draws a word, the other guesses, and the round ends with a score.',
    check: 'A full round can be played on one device; the final score shows and survives a reload.',
    nonGoal: 'No playable round in v1.',
  },
  {
    id: 'timer',
    label: 'Interval timer',
    line: 'A big start, pause and reset timer counts down and beeps at zero.',
    category: 'Content',
    needsServer: false,
    keywords: /\btimer\b|\binterval\b|\bbeeps?\b|\bcountdown\b/i,
    screens: ['Timer'],
    entity: { name: 'TimerState', fields: ['id', 'intervalSeconds', 'soundOn', 'lastStartedAt'] },
    clause: 'A big start, pause and reset timer counts down the set interval and beeps at zero.',
    check: 'Start counts down to zero and beeps; pause and reset work; reload keeps the last interval.',
    nonGoal: 'No interval timer in v1.',
  },
  {
    id: 'quiz',
    label: 'Live quiz',
    line: 'A teacher adds questions; students join from their phones with a code and see the live score.',
    category: 'Reach',
    needsServer: true,
    keywords: /\bquiz\b|\bjoin with a code\b|\blive scores?\b|\bpoll\b/i,
    screens: ['Host', 'Join'],
    entity: { name: 'Question', fields: ['id', 'prompt', 'choices', 'answerIndex', 'position'] },
    extraEntities: [
      { name: 'Player', fields: ['id', 'roomCode', 'name', 'score', 'joinedAt'] },
      { name: 'Answer', fields: ['id', 'playerId', 'questionId', 'choiceIndex', 'createdAt'] },
    ],
    clause: 'A teacher adds questions; students join from their phones with a room code and see the live score.',
    check: 'A student joins with the room code, answers a question, and the live score updates for the host.',
    nonGoal: 'No live quiz in v1.',
  },
  {
    id: 'lending',
    label: 'Lending tracker',
    line: 'Type a title, mark who borrowed it, and see what is overdue.',
    category: 'Content',
    needsServer: false,
    keywords: /\bborrow(?:ed|er|ers|ing)?\b|\bloan(?:ed|s)?\b|\boverdue\b|\blibrary\b/i,
    screens: ['Loans'],
    entity: { name: 'Loan', fields: ['id', 'title', 'borrower', 'dueAt', 'returnedAt'] },
    clause: 'The librarian types a book title, marks who borrowed it with a due date, and sees an overdue list.',
    check: 'A book is marked borrowed with a borrower and due date; overdue books appear in the overdue list; returning it clears the loan.',
    nonGoal: 'No lending tracker in v1.',
  },
  {
    id: 'calc',
    label: 'Work out a total',
    line: 'People enter a few numbers, see the result and a simple breakdown.',
    category: 'Content',
    needsServer: false,
    keywords: /\bcalculator\b|\bsplit\b|\bmonthly total\b|\bwork out\b|\bconvert\b/i,
    screens: ['Calculator'],
    entity: { name: '{Object}', fields: ['id', 'title', 'amountCents', 'hours', 'note', 'createdAt'] },
    clause: 'People enter the numbers for one {object}, see the result and a breakdown, and can save it.',
    check: 'Entering sample numbers (for example 12.50 and 7.50) shows 20.00 and the breakdown; saving keeps it after a reload.',
    nonGoal: 'No calculator or totals in v1.',
  },
  {
    id: 'seating',
    label: 'Seating chart',
    line: 'Move guests between tables on one chart; each guest sits at one table.',
    category: 'Content',
    needsServer: false,
    keywords: /\bseating\b|\bseat plan\b|\bseat chart\b|\bguests? between \d+ tables?\b|\bround tables?\b/i,
    screens: ['Seating chart'],
    entity: null,
    clause: 'People move guests between tables on one chart; each guest has one seat and a table number.',
    check: 'Every guest sits at one table; moving a guest updates both tables; the chart stays after a reload.',
    nonGoal: 'No seating chart in v1.',
  },
  {
    id: 'due',
    label: 'Due soon list',
    line: 'A short list shows only the records that need action this week.',
    category: 'Content',
    needsServer: false,
    keywords: /\bthis week\b|\bneeds? water\b|\boverdue\b|\bdue (?:soon|today|this)\b|\bupcoming\b/i,
    screens: ['Due soon'],
    entity: null,
    clause: 'A Due soon screen lists the records that need action this week, sorted by date.',
    check: 'A record due this week appears on the Due soon list; marking it done removes it.',
    nonGoal: 'No due-soon list in v1.',
  },
  {
    id: 'ai',
    label: 'AI helper',
    line: 'User text goes to one model provider through a server route; results are stored for review.',
    category: 'Content',
    needsServer: true,
    keywords: /\bai\b|artificial intelligence|\bllm\b|\bchatbot\b|\bgenerate (?:question )?cards?\b|\bsummari[sz]e\b|\btranscribe\b/i,
    screens: ['Generate cards', 'Review cards'],
    entity: null,
    clause: 'The person pastes notes; one server route sends them to the AI provider and stores the generated cards for review.',
    check: 'With the AI gate allowed, pasted notes produce the requested cards; with the gate refused, no provider call runs.',
    nonGoal: 'No third-party AI calls in v1.',
  },
];

/** Functions that replace the plain record-list pattern with their own screens and scope. */
export const EXPERIENCE_LEAD_IDS = ['rsvp', 'game', 'timer', 'quiz', 'lending', 'calc'] as const;

export function hasExperienceLead(functionIds: string[]): boolean {
  return EXPERIENCE_LEAD_IDS.some((id) => functionIds.includes(id));
}

export function catalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((item) => item.id === id);
}

const OBJECT_WORDS: Array<[RegExp, string]> = [
  [/\bbook(?:ing|ings)\b|\bappointments?\b|\bslots?\b/i, 'booking'],
  [/\bspend\b|\bcoffee\b|\blunches?\b/i, 'spend'],
  [/\bexpenses?\b|\breceipts?\b|\bexpense track/i, 'expense'],
  [/\brecipes?\b|\bcook(?:ing|book)\b/i, 'recipe'],
  [/\bhabits?\b|\bstreaks?\b/i, 'habit'],
  [/\bcards?\b|\bflash ?cards?\b/i, 'card'],
  [/\bnotes?\b|\bjournal\b|\bdiary\b/i, 'note'],
  [/\btasks?\b|\bto-?dos?\b|\bchores?\b/i, 'task'],
  [/\binvoices?\b|\bbills?\b/i, 'invoice'],
  [/\bplayers?\b/i, 'player'],
  [/\bclients?\b|\bcustomers?\b|\bpatients?\b/i, 'client'],
  [/\bstudents?\b|\bclasses\b|\bclass\b|\blessons?\b/i, 'class'],
  [/\bseating\b|\bseat plan\b|\bwedding guests?\b|\bguests?\b/i, 'guest'],
  [/\bevents?\b|\brsvps?\b|\bpart(?:y|ies)\b/i, 'event'],
  [/\bworkouts?\b|\bexercises?\b|\broutines?\b/i, 'workout'],
  [/\bplants?\b|\bgarden\b/i, 'plant'],
  [/\bcontacts?\b|\baddress book\b/i, 'contact'],
  [/\bproducts?\b|\borders?\b|\bcatalog\b/i, 'product'],
  [/\btips?\b|\bshifts?\b/i, 'shift'],
  [/\bbooks?\b|\blibrary\b|\breading list\b/i, 'book'],
  [/\bitems?\b|\blost and found\b/i, 'item'],
  [/\bjobs?\b|\bapplications?\b|\bleads?\b/i, 'job'],
];

/** A plain noun for the thing a person saves. Defaults to "record". */
export function deriveObject(text: string): string {
  for (const [pattern, word] of OBJECT_WORDS) {
    if (pattern.test(text)) return word;
  }
  return 'record';
}

/** Domain fields for the main data noun, so the data model matches the product. */
const OBJECT_FIELDS: Record<string, string[]> = {
  booking: ['id', 'clientName', 'clientPhone', 'startsAt', 'status', 'notes', 'createdAt'],
  spend: ['id', 'label', 'amountCents', 'category', 'spentAt', 'createdAt'],
  expense: ['id', 'label', 'amountCents', 'currency', 'spentAt', 'receiptId', 'createdAt'],
  recipe: ['id', 'title', 'ingredients', 'steps', 'photoId', 'createdAt'],
  habit: ['id', 'name', 'cadence', 'streak', 'lastDoneAt', 'createdAt'],
  note: ['id', 'text', 'tags', 'createdAt'],
  player: ['id', 'name', 'team', 'feeDueCents', 'feePaid', 'paidAt', 'createdAt'],
  guest: ['id', 'name', 'tableNumber', 'attending', 'dish', 'notes', 'createdAt'],
  plant: ['id', 'name', 'lastWateredAt', 'nextWaterAt', 'notes', 'createdAt'],
  book: ['id', 'title', 'author', 'read', 'shelf', 'createdAt'],
  card: ['id', 'question', 'answer', 'sourceNote', 'dueAt', 'createdAt'],
  shift: ['id', 'date', 'tipsCents', 'hours', 'createdAt'],
  item: ['id', 'title', 'photoId', 'status', 'contactEmail', 'notes', 'createdAt'],
  class: ['id', 'title', 'startsAt', 'capacity', 'notes', 'createdAt'],
};

export function captureFields(object: string): string[] {
  return OBJECT_FIELDS[object] ?? ['id', 'title', 'notes', 'status', 'createdAt'];
}

export function titleCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function plural(word: string): string {
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

/** Fills {object}, {Object} and {objects} in catalogue text. */
export function fillObject(text: string, object: string): string {
  return text
    .replace(/\{Object\}/g, titleCase(object))
    .replace(/\{objects\}/g, plural(object))
    .replace(/\{object\}/g, object);
}

export function selectedItems(functionIds: string[]): CatalogItem[] {
  return CATALOG.filter((item) => item.always || functionIds.includes(item.id));
}

/** Items a person picked or that extraction found, in catalogue order. */
export function itemsFor(functionIds: string[]): CatalogItem[] {
  return CATALOG.filter((item) => functionIds.includes(item.id));
}

/** Scope items: drop the generic capture card when a dedicated experience leads the build. */
export function scopeItems(functionIds: string[]): CatalogItem[] {
  const lead = hasExperienceLead(functionIds);
  return selectedItems(functionIds).filter((item) => !(lead && item.id === 'capture'));
}

export function needsServer(functionIds: string[]): boolean {
  return selectedItems(functionIds).some((item) => item.needsServer);
}

/** Non-goals proposed from what the build does not include. The person can accept or drop each one. */
export function proposedNonGoals(functionIds: string[], existing: string[]): string[] {
  const out: string[] = [];
  const add = (line: string) => {
    if (line && !existing.includes(line) && !out.includes(line)) out.push(line);
  };
  add('No third-party analytics or ad tracking.');
  CATALOG.filter((item) => !item.always && !functionIds.includes(item.id) && item.nonGoal).forEach((item) => {
    // A library "checkout" is lending, not money. Say so, so the non-goal does not read like a contradiction.
    add(item.id === 'payments' && functionIds.includes('lending') ? 'No card payments or online checkout in v1.' : item.nonGoal);
  });
  if (!functionIds.includes('cli')) add('No mobile app in v1. The web app works at 375px.');
  return out.slice(0, 6);
}

export interface ScreenDef {
  name: string;
  purpose: string;
  action: string;
  states: ['Empty', 'Loading', 'Error', 'Success'];
}

/** A CLI tool whose main job is a one-shot task (biller, converter), not a note store. */
export function isGoalCli(functionIds: string[], raw: string): boolean {
  if (!functionIds.includes('cli')) return false;
  if (functionIds.includes('search')) return false;
  return !/\bnotes?\b|\bto-?dos?\b|\bbookmarks?\b|\bsnippets?\b|\blinks?\b/i.test(raw);
}

/** What people search by, taken from their words when they name a field. */
export function searchTarget(raw: string): string {
  const match =
    raw.match(/\bsearch(?:es|ing)?\s+(?:by|for)\s+([a-z][a-z -]{1,20})\b/i) ??
    raw.match(/\bsearch\s+(titles?|names?|ingredients?|tags?|authors?)\b/i);
  if (!match) return 'text';
  return match[1].trim().toLowerCase().replace(/s$/, '');
}

/** A clock time in the idea, such as 8am, 7:30 pm or "reminder at 8". */
export function reminderTime(raw: string): string | null {
  const match = raw.match(/\b(\d{1,2}(?::\d{2})?\s?(?:am|pm))\b/i);
  if (match) return match[1].replace(/\s+/g, '');
  const bare = raw.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b/i);
  if (!bare) return null;
  return `${bare[1]}:${bare[2] ?? '00'}`;
}

/** File input and output named in the idea, such as "reads hours from a JSON file and writes invoice.csv". */
export function ioNote(raw: string): string {
  const reads = raw.match(/\breads?\s+([^.,;!?]{2,40}?)(?=\s+and\s+writes?\b|$)/i);
  const writes = raw.match(/\bwrites?\s+([a-z0-9_.-]+\.(?:csv|json|md|txt|xlsx|pdf|html?))\b/i);
  const parts: string[] = [];
  if (reads) parts.push(`Input: ${reads[1].trim()}.`);
  if (writes) parts.push(`Output: ${writes[1]}.`);
  return parts.join(' ');
}

/** Screens with one primary action each, derived from accepted functions only. */
export function screensFor(functionIds: string[], object: string, raw = ''): ScreenDef[] {
  const screens: ScreenDef[] = [];
  const seen = new Set<string>();
  const add = (name: string, purpose: string, action: string) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    screens.push({ name, purpose, action, states: ['Empty', 'Loading', 'Error', 'Success'] });
  };
  const has = (id: string) => functionIds.includes(id);
  const items = itemsFor(functionIds);

  if (has('cli')) {
    add('Terminal', 'Run the command with an input and print the result.', 'Run the command');
    return screens;
  }
  if (has('rsvp')) {
    add('RSVP', 'Guests RSVP, see the details and pick something to bring.', 'Send the RSVP');
    add('Guest list', 'The host sees every reply in one list.', 'Export the guest list');
    return screens;
  }
  if (has('quiz')) {
    add('Host', 'The teacher adds questions and opens a room code.', 'Open the room');
    add('Join', 'Students join with the room code and answer on their phones.', 'Join the quiz');
    return screens;
  }
  if (has('game')) {
    add('Play', 'Two players take turns drawing and guessing on one device.', 'Start a round');
    add('Score', 'See the round result and the running score.', 'Play again');
    return screens;
  }
  if (has('timer')) {
    add('Timer', 'Set the interval and run the countdown with big start, pause and reset buttons.', 'Start the timer');
    add('Settings', 'Set the interval length and sound.', 'Save the interval');
    return screens;
  }
  if (has('calc')) {
    add('Calculator', `Enter the numbers for one ${object} and see the result.`, 'Work it out');
    if (/\bmonthly (?:total|spend|summary|view)\b|\bthis month\b/i.test(raw)) {
      add('Monthly total', 'See this month’s total and a simple breakdown.', 'Log a spend');
    }
    add(`Saved ${plural(object)}`, `See saved ${plural(object)} and reopen one.`, `Save the ${object}`);
    return screens;
  }
  if (has('lending')) {
    add('Loans', 'See every borrowed book and what is overdue.', 'Lend a book');
    add('Lend a book', 'Type a title and mark who borrowed it.', 'Save the loan');
    add('Due soon', 'Overdue books and books due this week, sorted by date.', 'Mark returned');
    return screens;
  }

  const homeAction = has('search') ? 'Search or open a record' : `Add a ${object}`;
  add('Home', `See all ${plural(object)} and open one.`, homeAction);
  add(`Add ${object}`, `Create or edit one ${object}.`, `Save the ${object}`);
  if (has('payments')) add('Checkout', 'Pay for the selected item.', 'Pay now');
  if (has('bookings')) {
    add('Book a time', 'Pick an open day or time slot.', 'Confirm the time');
    if (/\b(?:each|every) day\b|\bwho is coming\b|\bweek (?:at a glance|list|view)\b|\bsee the week\b|\bwhole week\b|\broster\b|\bday list\b|\bthis week\b/i.test(raw)) {
      add('Day list', 'See who is booked each day, and the week at a glance.', 'Open a booking');
    }
  }
  if (has('accounts')) add('Sign in', 'Request a one-time sign-in link.', 'Send the link');
  if (has('admin')) add('Admin', 'See every record and change its status.', 'Save the status');
  if (has('due')) add('Due soon', 'Overdue and upcoming items that need action this week, sorted by date.', 'Mark done');
  if (has('share')) {
    add('Share link', 'Create or turn off one read-only link for the list.', 'Copy the link');
    add('Shared view', 'Read-only view opened from a share link.', 'Open the record');
  }
  if (has('ai')) {
    add('Generate cards', 'Paste notes and make the requested question cards.', 'Generate the cards');
    add('Review cards', 'Review due cards one by one and rate what you knew.', 'Show the answer');
  }
  items.forEach((item) => {
    if (item.id === 'ai' || item.id === 'due' || item.id === 'share') return;
    if (item.screens.length === 0) return;
    if (['Checkout', 'Book a time', 'Sign in', 'Admin', 'Shared view', 'Terminal', 'RSVP', 'Guest list', 'Host', 'Join', 'Play', 'Score', 'Timer', 'Settings', 'Calculator', 'Loans', 'Lend a book', 'Due soon', 'Generate cards', 'Review cards', 'Share link'].includes(item.screens[0])) return;
    const purpose = fillObject(item.clause, object);
    add(item.screens[0], purpose, item.id === 'seating' ? 'Move a guest' : 'Continue');
  });
  return screens;
}

export interface EntityDef {
  name: string;
  fields: string[];
  from: string;
}

/** Data nouns used by the scope. Every noun used in the prompt is defined here. */
export function entitiesFor(functionIds: string[], object: string, raw = ''): EntityDef[] {
  const out: EntityDef[] = [];
  const seen = new Set<string>();
  const goalCli = isGoalCli(functionIds, raw);
  scopeItems(functionIds).forEach((item) => {
    if (!item.entity) return;
    const name = fillObject(item.entity.name, object);
    if (seen.has(name)) return;
    seen.add(name);
    if (item.id === 'capture' && goalCli) {
      out.push({ name, fields: ['id', 'inputFile', 'totalCents', 'outputPath', 'createdAt'], from: 'Goal' });
    } else {
      const fields = item.id === 'capture' || item.id === 'calc' ? captureFields(object) : item.entity.fields;
      out.push({ name, fields, from: item.label });
    }
    item.extraEntities?.forEach((extra) => {
      if (seen.has(extra.name)) return;
      seen.add(extra.name);
      out.push({ name: extra.name, fields: extra.fields, from: item.label });
    });
  });
  return out;
}

/** Source words used for cards, checks and design notes. */
export function objectForBrief(raw: string, briefName: string): string {
  return deriveObject(`${raw} ${briefName}`);
}
