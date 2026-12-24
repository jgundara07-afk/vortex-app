import { REFERENCES } from '../content/references.ts';
import {
  deriveObject,
  entitiesFor,
  fillObject,
  ioNote,
  isGoalCli,
  needsServer,
  plural,
  reminderTime,
  screensFor,
  scopeItems,
  searchTarget,
} from './catalog.ts';
import {
  effectiveNonGoals,
  evaluate,
  lintSpecText,
  optionLabel,
  ruleById,
  type Completeness,
  type Finding,
  type LintCheck,
} from './linter.ts';
import { referenceById, resolveTokens, tokenFences, type LiveTokens } from './refs.ts';
import { stackById } from './stacks.ts';
import { scoreForStack, scoreStack } from './score.ts';
import { PACE_IDS, TOOL_IDS, TOOL_LABELS, type Session, type ToolId } from './schema.ts';

export const SPEC_DATE = '24 December 2026';

export interface PromptPart {
  n: number;
  title: string;
  heading: string;
  body: string;
}

export interface PrdSection {
  id: string;
  title: string;
  body: string;
}

export interface AcceptanceCheck {
  id: string;
  group: 'function' | 'own' | 'consent' | 'design' | 'flow';
  text: string;
}

export interface CommandExample {
  cmd: string;
  example: string;
}

export interface CompiledSpec {
  title: string;
  object: string;
  tokens: LiveTokens;
  stackId: string;
  stackName: string;
  tool: ToolId;
  prdSections: PrdSection[];
  promptParts: PromptPart[];
  prdMarkdown: string;
  promptMarkdown: string;
  exports: Record<ToolId, string>;
  exportNames: Record<ToolId, string>;
  tools: ToolId[];
  acceptance: AcceptanceCheck[];
  commands: CommandExample[];
  lint: LintCheck[];
  lintPass: boolean;
  completeness: Completeness;
  gaps: number;
  conflicts: number;
  fences: string[];
  screens: ReturnType<typeof screensFor>;
  nonGoals: string[];
  wordCount: number;
}

export const WRAPPERS: Record<ToolId, { fileName: string; heading: string; note: string }> = {
  chat: {
    fileName: 'VORTEX-PROMPT.md',
    heading: 'Developer prompt — {name}',
    note: 'Paste this whole message into the chat as your first message.',
  },
  claude: {
    fileName: 'CLAUDE.md',
    heading: 'CLAUDE.md — {name}',
    note: 'Save this file as CLAUDE.md in the project root. Claude Code reads it before every task.',
  },
  opencode: {
    fileName: 'AGENTS.md',
    heading: 'AGENTS.md — {name}',
    note: 'Save this file as AGENTS.md in the project root. In OpenCode, /vortex runs the local compiler and pastes this prompt.',
  },
  codex: {
    fileName: 'AGENTS.md',
    heading: 'AGENTS.md — {name}',
    note: 'Save this file as AGENTS.md in the project root. OpenAI Codex reads it before every task.',
  },
  freebuff: {
    fileName: 'FREEBUFF-PROMPT.md',
    heading: 'Freebuff task — {name}',
    note: 'Paste this whole message into Freebuff as the task message. It works without any other file.',
  },
};

const COMMANDS: Record<string, CommandExample[]> = {
  'local-web': [
    { cmd: 'npm install', example: 'added 42 packages, found 0 vulnerabilities' },
    { cmd: 'npm run typecheck', example: 'tsc --noEmit — exit 0, no errors' },
    { cmd: 'npm run build', example: '✓ built in 1.5s' },
    { cmd: 'npm test', example: 'Tests  12 passed' },
  ],
  'hosted-web': [
    { cmd: 'npm install', example: 'added 42 packages, found 0 vulnerabilities' },
    { cmd: 'npx prisma migrate dev', example: 'Your database is now in sync with your schema.' },
    { cmd: 'npm run typecheck', example: 'tsc --noEmit — exit 0, no errors' },
    { cmd: 'npm run build', example: '✓ compiled successfully' },
    { cmd: 'npm test', example: 'Tests  12 passed' },
  ],
  'cli-node': [
    { cmd: 'npm install', example: 'added 42 packages, found 0 vulnerabilities' },
    { cmd: 'npm run typecheck', example: 'tsc --noEmit — exit 0, no errors' },
    { cmd: 'npm run build', example: 'build finished in 1.2s' },
    { cmd: 'node dist/index.js --help', example: 'Usage: node dist/index.js <input> [--json]' },
    { cmd: 'npm test', example: 'Tests  12 passed' },
  ],
};

function findingOf(findings: Finding[], id: string): Finding | undefined {
  return findings.find((finding) => finding.id === id);
}

function sentenceChoice(findings: Finding[], id: string, map: Record<string, string>): string {
  const answer = findingOf(findings, id)?.answer;
  return typeof answer === 'string' ? (map[answer] ?? '') : '';
}

/** Data store id: an answered value, or the default that fits the stack. */
function dataStoreId(session: Session, findings: Finding[]): string {
  const answer = findingOf(findings, 'data-store')?.answer;
  if (typeof answer === 'string' && ['browser', 'hosted', 'file'].includes(answer)) return answer;
  if (session.functions.includes('cli')) return 'file';
  return stackById(session.stackId).caps.server ? 'hosted' : 'browser';
}

/** Launch id: an answered value, or the default that fits the build. */
function launchIdOf(session: Session, findings: Finding[]): string {
  const answer = findingOf(findings, 'launch')?.answer;
  if (typeof answer === 'string' && ['local', 'static', 'hosted'].includes(answer)) return answer;
  if (session.functions.includes('cli')) return 'local';
  return needsServer(session.functions) ? 'hosted' : 'static';
}

function lcFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function homeAction(session: Session, findings: Finding[], object: string): string {
  const first = findingOf(findings, 'first-action')?.answer;
  if (first === 'browse') return session.functions.includes('search') ? 'Search or open a record' : `Open a ${object}`;
  if (first === 'start') {
    if (session.functions.includes('payments')) return 'Start checkout';
    if (session.functions.includes('bookings')) return 'Pick a time';
  }
  return `Add a ${object}`;
}

function buildChecks(session: Session, findings: Finding[], object: string, tokens: LiveTokens): AcceptanceCheck[] {
  const checks: AcceptanceCheck[] = [];
  const cli = session.functions.includes('cli');
  const goalCli = isGoalCli(session.functions, session.raw);
  const target = searchTarget(session.raw);
  const add = (group: AcceptanceCheck['group'], text: string) => {
    if (text && !checks.some((check) => check.text === text)) checks.push({ id: `c-${checks.length + 1}`, group, text });
  };
  const io = ioNote(session.raw);
  const tables = session.raw.match(/\b(\d+)\s+(?:round\s+)?tables?\b/i)?.[1];
  const handover = /\busb\b|\bhand (?:over|it|the file)\b|\bboth edit\b|\btwo (?:people|editors)\b/i.test(session.raw);
  const monthly = /\bmonthly (?:total|spend|summary|view)\b|\bthis month\b/i.test(session.raw);
  scopeItems(session.functions).forEach((item) => {
    if (item.id === 'capture' && cli && goalCli) {
      add('function', `Main job: ${lcFirst(session.brief.goal)}${io ? ` ${io}` : ''}`);
    } else if (item.id === 'calc' && monthly) {
      add('function', `Work out a total: one tap logs a ${object} and the monthly total matches the saved ${plural(object)} after a reload.`);
    } else if (item.id === 'seating' && tables) {
      add(
        'function',
        `Seating chart: every guest sits at one of ${tables} tables; moving a guest updates both tables; the chart stays after a reload.${handover ? ' The chart exports to one file and imports on another device, so two people can take turns editing it offline.' : ''}`,
      );
    } else if (item.id === 'capture' && cli) {
      add('function', `One command saves a ${object}; another lists it; data stays on disk after the process exits.`);
    } else if (item.id === 'offline' && cli) {
      add('function', `Works offline: with the network off, the command still saves and lists ${plural(object)} and makes no network call.`);
    } else if (item.id === 'search' && cli) {
      add('function', `Search: searching a word prints only matching ${plural(object)}; no match prints a plain empty line.`);
    } else if (item.id === 'search' && target !== 'text') {
      add('function', `Search and filter: typing in the ${target} field shows only matching ${plural(object)}; a word with no match shows a plain empty message.`);
    } else if (item.id === 'reports' && cli) {
      add('function', 'Export CSV and totals: the CSV opens in a spreadsheet with the same rows the command prints, and the printed count matches.');
    } else {
      add('function', `${item.label}: ${fillObject(item.check, object)}`);
    }
  });
  session.ownAdds.forEach((entry) => add('own', `Own add — ${entry}: a person can finish this end to end.`));
  add('function', `Done when: ${session.brief.goal}`);
  findings
    .filter((finding) => finding.bucket === 'consent')
    .forEach((finding) => {
      const line = finding.answer === true ? `Allowed: ${finding.allowance}` : `Refusal: ${finding.refusal}`;
      add('consent', `${finding.question} — ${line}`);
    });
  add(
    'design',
    cli
      ? 'Design: plain text for an 80-column terminal; no colour escape codes; columns line up; no text under 12px.'
      : 'Design: fits 1440px and 375px with no sideways scroll and no text under 12px.',
  );
  add('design', `Design: uses only the ${tokens.name} tokens with accent ${tokens.accent} and ${tokens.radius}px corners.`);
  add(
    'design',
    cli
      ? 'Design: every command flow names one primary action and handles empty, loading, error and success.'
      : 'Design: every screen names one primary action and handles empty, loading, error and success.',
  );
  add('flow', cli ? 'Flow: saved files are still there after the command exits.' : 'Flow: reload keeps saved records in the chosen store.');
  add('flow', cli ? 'Flow: a new person can run the main command without help, and every refusal above holds.' : 'Flow: a new person can finish the main task in one pass without help, and every refusal above holds.');
  return checks;
}

function consentRulesLine(finding: Finding): string {
  const state = finding.answer === true ? 'Allowed' : 'Refusal';
  const detail = finding.answer === true ? finding.allowance : finding.refusal;
  return `- ${finding.question} → ${state}: ${detail}`;
}

function askRules(session: Session, findings: Finding[]): string[] {
  const out: string[] = [];
  const add = (id: string, map: Record<string, string>) => {
    const text = sentenceChoice(findings, id, map);
    if (text) out.push(text);
  };
  add('accounts-signin', {
    save: 'Ask for sign-in only when someone saves a record.',
    first: 'Home requires a signed-in session.',
    any: 'Every action checks the session first.',
  });
  add('payments-when', {
    upfront: 'Checkout opens before the record is saved.',
    after: 'The record is saved first, then Checkout opens.',
    optional: 'Payment is an optional deposit; unpaid records show the status Unpaid.',
  });
  add('notify-channel', {
    email: 'Reminders send by email only.',
    inapp: 'Reminders appear in-app only; no email provider is needed.',
    both: 'Reminders send by email and appear in-app at the same time.',
  });
  add('admin-scope', {
    view: 'Admins see every record in one read-only table.',
    edit: 'Admins see every record and can change one status field.',
    refund: 'Admins see every record, change status and mark a payment refunded.',
  });
  add('share-visibility', {
    expires: 'Shared links open for anyone with the link and expire after 7 days.',
    'signed-in': 'Shared links open only for a signed-in session.',
    owner: 'Shared links open only while the owner is signed in.',
  });
  add('uploads-kind', {
    images: 'Uploads accept photos only: JPEG, PNG or WebP, up to 5 MB each, 3 per record.',
    pdf: 'Uploads accept PDFs only, up to 10 MB each, 1 per record.',
    both: 'Uploads accept photos and PDFs, up to 5 MB each, 3 per record.',
  });
  add('offline-scope', {
    read: 'Offline mode opens the saved list only; saving waits for a connection.',
    write: 'Offline mode saves new records locally and syncs when the connection returns.',
  });
  return out;
}

function perfLines(session: Session, findings: Finding[]): string[] {
  const traffic = findingOf(findings, 'traffic')?.answer;
  const isCli = session.functions.includes('cli');
  const load =
    traffic === 'large'
      ? 'Load: up to 10,000 people at once. Paginate lists at 50 rows per page and queue messages with a background job.'
      : traffic === 'medium'
        ? 'Load: up to 1,000 people at once. Add an index on the lookup field and cache the list for 30 seconds.'
        : 'Load: up to 10 people at once. One instance of the app is enough.';
  if (isCli) {
    return [
      'Startup: the command finishes in under 300ms for an input of 1,000 rows.',
      'Feedback: every command prints its result or a plain error before it exits.',
      'Load: one process handles one input at a time; no server is needed.',
      'Output: plain text, at most 80 columns, one result per line, no colour needed to read it.',
      'Motion: no animation.',
    ];
  }
  const bundle = 'Weight: first load stays under 250 KB of compressed JavaScript and no image over 500 KB.';
  return [
    'First paint: under 1.5s on a 4G phone.',
    'Feedback: every tap gives visible feedback in under 100ms.',
    load,
    bundle,
    'Motion: any animation stays under 300ms and stops under reduced motion.',
  ];
}

function buildPart2(session: Session): string {
  return [
    `Problem: ${session.brief.problem}`,
    `Users: ${session.brief.users}`,
    `Goal: ${session.brief.goal}`,
    '',
    'Use only these facts. Do not invent prices, names, testimonials, numbers or promises.',
  ].join('\n');
}

function scopeLines(session: Session, object: string): string[] {
  const cli = session.functions.includes('cli');
  const goalCli = isGoalCli(session.functions, session.raw);
  const target = searchTarget(session.raw);
  const at = reminderTime(session.raw);
  const io = ioNote(session.raw);
  const tables = session.raw.match(/\b(\d+)\s+(?:round\s+)?tables?\b/i)?.[1];
  const handover = /\busb\b|\bhand (?:over|it|the file)\b|\bboth edit\b|\btwo (?:people|editors)\b/i.test(session.raw);
  const lines = scopeItems(session.functions).map((item, index) => {
    let clause = fillObject(item.clause, object);
    let label = item.label;
    if (item.id === 'capture' && cli && goalCli) {
      label = 'Main job';
      clause = `${lcFirst(session.brief.goal)}${io ? ` ${io}` : ''}`;
    }
    if (item.id === 'seating' && tables) {
      clause = `People move guests between ${tables} tables on one chart; each guest has one seat and a table number.${handover ? ' The chart exports to one file and imports on another device, so two people can take turns editing it offline.' : ''}`;
    }
    if (item.id === 'calc' && /\bmonthly (?:total|spend|summary|view)\b|\bthis month\b/i.test(session.raw)) {
      clause = `One tap logs a ${object}; the Monthly total view shows this month’s total and a simple breakdown of saved ${plural(object)}.`;
    }
    if (item.id === 'capture' && cli && !goalCli) clause = `The command saves, lists and shows one ${object}.`;
    if (item.id === 'offline' && cli) clause = 'Works without a network connection and keeps its files in one folder.';
    if (item.id === 'search' && cli) clause = `A search command takes a word and prints matching ${plural(object)}.`;
    if (item.id === 'search' && !cli && target !== 'text') clause = `People search the list by ${target} and filter the results.`;
    if (item.id === 'reports' && cli) clause = 'The command writes the current list as CSV and prints a summary count.';
    if (item.id === 'notifications' && at) clause = `${clause} Default reminder time: ${at}.`;
    return `${index + 1}. ${label}: ${clause}`;
  });
  session.ownAdds.forEach((entry, index) => {
    lines.push(`${lines.length + 1}. Own add ${index + 1} (keep the user’s words): ${entry}`);
  });
  return lines;
}

function buildPart3(session: Session, object: string): string {
  return ['Build these functions:', ...scopeLines(session, object)].join('\n');
}

function buildPart4(nonGoals: string[]): string {
  return ['Do not build any of these in v1:', ...nonGoals.map((goal) => `- ${goal}`), '', 'Anything not listed in Scope is out of scope for this pass.'].join('\n');
}

function buildPart5(tokens: LiveTokens, cli = false): string {
  const ref = referenceById(tokens.referenceId);
  const accentExtra = tokens.accentFrom ? `, accent from ${referenceById(tokens.accentFrom).name} (${tokens.accent})` : '';
  return [
    `Reference: ${tokens.name} — close to ${ref.closeTo}. ${ref.line}${accentExtra ? ` Mix: ${accentExtra}.` : ''}`,
    `Colour tokens: ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, soft ${tokens.soft}, accent ${tokens.accent}, line ${tokens.line}.`,
    `Type: ${tokens.typeDisplay}; ${tokens.typeText}; ${tokens.typeLabel}.`,
    cli
      ? 'Output: plain text, one result per line, at most 80 columns. Colour is optional and never needed to read the output.'
      : `Scale: headlines ${tokens.displayPx}px (${tokens.phoneDisplayPx}px on a phone), body ${tokens.bodyPx}px (${tokens.phoneBodyPx}px on a phone).`,
    `Shape: ${tokens.radius}px corners, ${tokens.spacing}px spacing base, buttons ${tokens.buttonHeight}px tall.`,
    `Surface: ${tokens.textureRule}`,
    '',
    'Design rules:',
    ...tokenFences(tokens).map((line) => `- ${line}`),
    '- One accent per screen. One primary action per screen. Every control has a visible 2px focus ring.',
    '- Keep text at 4.5:1 contrast or better on its background. No text under 12px.',
    cli
      ? '- Output must stay readable as plain text at 80 columns, piped to a file or another command.'
      : '- Layout must work at 1440px and 375px with no sideways scroll.',
  ].join('\n');
}

function buildPart6(session: Session, findings: Finding[]): string {
  const stack = stackById(session.stackId);
  const score = scoreForStack(stack.id);
  const tool = TOOL_LABELS[session.build.tool];
  const pace =
    session.build.pace === 'fast'
      ? 'Fast: one pass, no hand-backs, no extra review.'
      : session.build.pace === 'deep'
        ? 'Deep: build once, then run one read-only review pass against Part 11 and fix clear failures.'
        : 'Balanced: build in the listed order, then run the checks and fix failures.';
  const launchLabels: Record<string, string> = {
    local: 'On this machine only. No hosting step.',
    static: 'Static host: upload the built folder.',
    hosted: 'Hosted app with a database. Secrets live in hosting environment variables.',
  };
  const dataStoreLabels: Record<string, string> = {
    browser: 'This browser (localStorage). Nothing leaves the device.',
    hosted: 'Hosted database behind server routes. The database URL lives in an environment variable.',
    file: 'Plain files on disk in one folder. No server.',
  };
  return [
    `Recipe box: ${stack.name} — ${stack.line}`,
    `Why this box: ${stack.why}`,
    `Local eval: ${scoreStack(stack, session.raw)}/10 on this brief (rules-based; mean ${score.score}/10 over ${score.total} briefs, run \`npm run eval\`). ${stack.seedNote}`,
    '',
    'Libraries (name@version — job):',
    ...stack.libs.map((lib) => `- ${lib.name}@${lib.version} — ${lib.why}`),
    '',
    'Add a library only when a line below needs it, and say which line in your reply.',
    `Commands: ${stack.commands.map((cmd) => `\`${cmd}\``).join(', ')}.`,
    `Cost: ${stack.cost}`,
    `Launch: ${launchLabels[launchIdOf(session, findings)] ?? launchLabels.static}`,
    `Data store: ${dataStoreLabels[dataStoreId(session, findings)] ?? dataStoreLabels.browser}`,
    '',
    'Build options:',
    `- Pace: ${pace}`,
    `- Animations: ${session.build.animations ? 'On. Small motion polish under 300ms; respect reduced motion.' : 'Off. Use motion only where it explains state.'}`,
    `- Helper subagents: ${session.build.subagents ? 'On. Split work by owner; one owner per file; a reviewer never approves their own work.' : 'Off. One worker builds in the listed order.'}`,
    `- Target tool: ${tool}.`,
  ].join('\n');
}

function entityTable(session: Session, object: string): { md: string; names: string[] } {
  const entities = entitiesFor(session.functions, object, session.raw);
  const rows = entities.map((entity) => `| ${entity.name} | ${entity.fields.join(', ')} | ${entity.from} |`);
  return { md: ['| Noun | Fields | From |', '|---|---|---|', ...rows].join('\n'), names: entities.map((entity) => entity.name) };
}

function buildPart7(session: Session, findings: Finding[], object: string): string {
  const table = entityTable(session, object);
  const store = dataStoreId(session, findings);
  const storeLine =
    store === 'hosted'
      ? 'Hosted database behind server routes. Validate every request body before it touches the database.'
      : store === 'file'
        ? /\bmarkdown\b/i.test(session.raw)
          ? 'Plain markdown files in one folder. Validate every file on load.'
          : 'Plain JSON files on disk in one folder. Validate every file on load.'
        : 'This browser (localStorage). Validate saved data on load; bad data falls back to the empty state.';
  return [
    `Storage: ${storeLine}`,
    '',
    'Data nouns:',
    ...table.names.map((name) => {
      const entity = entitiesFor(session.functions, object, session.raw).find((item) => item.name === name);
      return `- **${name}** (from ${entity?.from ?? 'core'}): ${entity?.fields.join(', ') ?? 'id'}.`;
    }),
    '',
    'Rules:',
    '- Use string ids, ISO 8601 date strings and integer minor units with a currency code for money.',
    '- Every noun used in this prompt is defined above. Do not add a new noun without adding it here first.',
    store === 'hosted'
      ? '- No secrets in code or client data. Keys stay in hosting environment variables.'
      : '- No secrets in code or data files. No keys are needed for this build.',
  ].join('\n');
}

function buildPart8(session: Session, findings: Finding[], object: string, screens: ReturnType<typeof screensFor>): string {
  const cli = session.functions.includes('cli');
  const head = [
    cli
      ? 'The command has one primary action and these states: Empty, Loading, Error, Success.'
      : 'Every screen has one primary action and these states: Empty, Loading, Error, Success.',
    '',
    ...screens.flatMap((screen) => [
      `- **${screen.name}** — ${screen.purpose}`,
      `  Primary action: ${screen.action}. States: Empty, Loading, Error, Success.`,
    ]),
    '',
  ];
  if (cli) {
    const command = session.brief.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
    const goalCli = isGoalCli(session.functions, session.raw);
    const flows = [`- \`${command} --help\` prints usage and one example.`];
    if (session.functions.includes('search')) flows.push(`- \`${command} search "<word>"\` prints matching ${plural(object)}.`);
    if (session.functions.includes('reports')) flows.push(`- \`${command} export\` writes the CSV file and prints its path.`);
    flows.push(
      goalCli
        ? `- \`${command} "<input>"\` runs the main job from Part 3 and prints the result.`
        : `- \`${command} "<input>"\` runs the main task for one ${object} and prints the result.`,
    );
    return [
      ...head,
      'Command flows:',
      ...flows,
      '',
      'Error copy: “That did not go through. Check your details and try again.”',
      'Every error prints a plain message to stderr and exits with a non-zero code. Commands never prompt for input.',
    ].join('\n');
  }
  return [
    ...head,
    `Empty list copy: “${emptyCopy(session, object)}”`,
    'Error copy: “That did not go through. Check your details and try again.”',
    'Keep navigation one level deep. Back returns to the previous screen with fields still filled.',
  ].join('\n');
}

function emptyCopy(session: Session, object: string): string {
  const has = (id: string) => session.functions.includes(id);
  if (has('quiz')) return 'No questions yet. Add the first question.';
  if (has('game')) return 'No rounds played yet. Start a round to play.';
  if (has('timer')) return 'No timer running. Pick an interval and press Start.';
  if (has('rsvp')) return 'No replies yet. Guests RSVP on the invite page.';
  if (has('lending')) return 'No loans yet. Use Lend a book to add the first one.';
  if (has('calc')) return `No saved ${plural(object)} yet. Save the first one.`;
  return `No ${plural(object)} yet. Use the main button to add the first one.`;
}

function buildPart9(session: Session, findings: Finding[]): string {
  const consents = findings.filter((finding) => finding.bucket === 'consent');
  const rules = askRules(session, findings);
  const keyed = consents.some((finding) => finding.answer === true && ['consent-payments', 'consent-notify', 'consent-ai'].includes(finding.id));
  const keyRule = keyed
    ? '- Keys for allowed services live in hosting environment variables only. Never put a key in code, a prompt or a log.'
    : '- No key is needed for this build. Never put a key in code, a prompt or a log.';
  const consentBlock =
    consents.length > 0
      ? ['Consent record:', '(Each gate was answered. Default was No.)', ...consents.map((finding) => consentRulesLine(finding)), '']
      : [
          'Consent record:',
          'No consent gates apply to this build: it takes no payments, sends no messages, makes no AI calls and has no public sharing.',
          '',
        ];
  return [
    ...consentBlock,
    'Rules:',
    ...rules.map((line) => `- ${line}`),
    '- Refuse an action with a plain message and a clear next step. Never fail silently.',
    '- Do not add third-party calls beyond what the consent record allows.',
    keyRule,
    '- Keep personal data to the fields defined in Part 7.',
  ].join('\n');
}

function buildPart10(session: Session, findings: Finding[]): string {
  return perfLines(session, findings)
    .map((line, index) => `${index + 1}. ${line}`)
    .join('\n');
}

function buildPart11(commands: CommandExample[], acceptance: AcceptanceCheck[]): string {
  return [
    'Run these commands in order. If one fails, fix the cause and run it again.',
    '',
    '```bash',
    ...commands.map((item) => item.cmd),
    '```',
    '',
    'Example output:',
    '(Counts and timings are examples; your real output will differ.)',
    ...commands.map((item) => `- \`${item.cmd}\` → ${item.example}`),
    '',
    'Acceptance checks:',
    ...acceptance.map((check) => `- [ ] ${check.text}`),
    '',
    'Add one test for each function check. A check counts as done only when a command or a click proves it.',
  ].join('\n');
}

function buildPart12(session: Session, screens: ReturnType<typeof screensFor>): string {
  return [
    'Build order:',
    '1. Scaffold the app and add the design tokens from Part 5.',
    '2. Build the data store from Part 7.',
    `3. Build the screens in this order: ${screens.map((screen) => screen.name).join(' → ')}.`,
    '4. Wire the checks from Part 11.',
    '5. Run the commands in Part 11 and fix failures.',
    '',
    `Target tool: ${TOOL_LABELS[session.build.tool]}.`,
    `Work split: ${session.build.subagents ? 'helper subagents may own separate files; one owner per file; a reviewer never approves their own work.' : 'one worker builds in order.'}`,
    '',
    'Reply with exactly these four short blocks:',
    '1. Files changed.',
    '2. Commands run, each with its exit code.',
    '3. Acceptance checks: pass or fail for each line in Part 11.',
    '4. What is left out on purpose or still open. Do not paste full logs.',
  ].join('\n');
}

function referencesBlock(toolFileNote: string, tokens: LiveTokens): string {
  const ref = referenceById(tokens.referenceId);
  return [
    toolFileNote,
    '',
    `References (curated seed, checked 2026-12-23; links open real product pages):`,
    ...ref.sources.map((source) => `- ${source.label}: ${source.url}`),
    `- Design tokens: ${tokens.name} — ground ${tokens.ground}, surface ${tokens.surface}, ink ${tokens.ink}, accent ${tokens.accent}.`,
    '',
    `Written by Vortex local rules on ${SPEC_DATE}. No model key is used.`,
  ].join('\n');
}

/** Compiles the session into the PRD, the 12-part prompt and five tool exports. Pure local rules. */
export function compileSession(session: Session): CompiledSpec {
  const ev = evaluate(session);
  const findings = ev.findings;
  const name = session.brief.name.trim() || 'Untitled build';
  const object = deriveObject(`${session.raw} ${session.brief.name}`);
  const tokens = resolveTokens(session.look.reference, session.look.accentFrom);
  const stack = stackById(session.stackId);
  const nonGoals = effectiveNonGoals(session, findings);

  const screens = screensFor(session.functions, object, session.raw);
  if (session.ownAdds.length > 0) {
    screens.push({ name: 'Own add', purpose: session.ownAdds.join('; '), action: 'Complete the added flow', states: ['Empty', 'Loading', 'Error', 'Success'] });
  }
  const home = screens.find((screen) => screen.name === 'Home');
  if (home) home.action = homeAction(session, findings, object);

  const acceptance = buildChecks(session, findings, object, tokens);
  const commands = COMMANDS[stack.id] ?? COMMANDS['local-web'];

  const bodies: Array<{ title: string; body: string }> = [
    {
      title: 'Role and objective',
      body: [
        `Act as the builder for ${name}. Build the first working version exactly as written in this prompt.`,
        'Do not plan out loud. Do not add features outside Scope. Run the checks in Part 11 before you reply.',
      ].join('\n'),
    },
    { title: 'Product context', body: buildPart2(session) },
    { title: 'Scope', body: buildPart3(session, object) },
    { title: 'Non-goals', body: buildPart4(nonGoals) },
    { title: 'Design direction', body: buildPart5(tokens, session.functions.includes('cli')) },
    { title: 'Stack recipe', body: buildPart6(session, findings) },
    { title: 'Data model', body: buildPart7(session, findings, object) },
    { title: 'Screens and states', body: buildPart8(session, findings, object, screens) },
    { title: 'Rules, permissions and consent', body: buildPart9(session, findings) },
    { title: 'Performance and limits', body: buildPart10(session, findings) },
    { title: 'Verification', body: buildPart11(commands, acceptance) },
    { title: 'Delivery and response format', body: buildPart12(session, screens) },
  ];
  const promptParts: PromptPart[] = bodies.map((part, index) => ({
    n: index + 1,
    title: part.title,
    heading: `## Part ${index + 1} — ${part.title}`,
    body: part.body,
  }));
  const promptMarkdown = [`# ${name} — developer prompt`, '', `> ${SPEC_DATE} · written by Vortex local rules, not a model.`, '', ...promptParts.flatMap((part) => [part.heading, '', part.body, ''])].join('\n').trimEnd();

  const prdSections: PrdSection[] = [
    { id: 'problem', title: 'Problem', body: session.brief.problem },
    { id: 'users', title: 'Users', body: session.brief.users },
    { id: 'goal', title: 'Goal', body: session.brief.goal },
    { id: 'scope', title: 'Scope', body: buildPart3(session, object) },
    { id: 'non-goals', title: 'Non-goals', body: nonGoals.map((goal) => `- ${goal}`).join('\n') },
    {
      id: 'design',
      title: 'Design direction',
      body: [`Reference: ${tokens.name} (${tokens.accentFrom ? `accent from ${referenceById(tokens.accentFrom).name}` : 'own'} palette, accent ${tokens.accent}).`, '', ...tokenFences(tokens).map((line) => `- ${line}`)].join('\n'),
    },
    {
      id: 'stack',
      title: 'Stack & build options',
      body: [
        `Recipe box: ${stack.name} — ${stack.line}`,
        `Why: ${stack.why}`,
        `Local eval: ${scoreStack(stack, session.raw)}/10 on this brief. Mean ${scoreForStack(stack.id).score}/10 over ${scoreForStack(stack.id).total} briefs (rules-based, no model).`,
        `Cost: ${stack.cost}`,
        '',
        ...stack.libs.map((lib) => `- ${lib.name}@${lib.version} — ${lib.why}`),
        '',
        `Build options: pace ${session.build.pace}; animations ${session.build.animations ? 'on' : 'off'}; helper subagents ${session.build.subagents ? 'on' : 'off'}; tool ${TOOL_LABELS[session.build.tool]}.`,
      ].join('\n'),
    },
    { id: 'data', title: 'Data model', body: buildPart7(session, findings, object).split('\n').slice(1).join('\n') },
    { id: 'screens', title: 'Screens & states', body: buildPart8(session, findings, object, screens) },
    { id: 'rules', title: 'Rules, permissions and consent', body: buildPart9(session, findings) },
    { id: 'perf', title: 'Performance & limits', body: buildPart10(session, findings) },
    { id: 'checks', title: 'Acceptance checks', body: acceptance.map((check) => `- [ ] ${check.text}`).join('\n') },
  ];
  const prdMarkdown = [`# ${name} — PRD`, '', `> ${SPEC_DATE} · written by Vortex local rules, not a model.`, '', ...prdSections.flatMap((section) => [`## ${section.title}`, '', section.body, ''])].join('\n').trimEnd();

  const meta = {
    conflicts: ev.conflicts.length,
    doneChecks: acceptance.length,
    nonGoals: nonGoals.length,
    orphanQuestions: ev.orphanQuestions,
    cli: session.functions.includes('cli'),
    consents: findings.filter((finding) => finding.bucket === 'consent').length,
  };
  const lint = lintSpecText(prdMarkdown, promptMarkdown, meta);
  const lintPass = lint.every((check) => check.pass);

  const exports = {} as Record<ToolId, string>;
  const exportNames = {} as Record<ToolId, string>;
  TOOL_IDS.forEach((tool) => {
    const wrapper = WRAPPERS[tool];
    const heading = wrapper.heading.replace('{name}', name);
    const note = referencesBlock(wrapper.note, tokens);
    exports[tool] = [`# ${heading}`, '', note, '', promptMarkdown.split('\n').slice(1).join('\n').trimStart()].join('\n').trimEnd() + '\n';
    exportNames[tool] = wrapper.fileName;
  });

  const fences = tokenFences(tokens);
  const wordCount = promptMarkdown.split(/\s+/).filter(Boolean).length;

  return {
    title: name,
    object,
    tokens,
    stackId: stack.id,
    stackName: stack.name,
    tool: session.build.tool,
    prdSections,
    promptParts,
    prdMarkdown,
    promptMarkdown,
    exports,
    exportNames,
    tools: [...TOOL_IDS],
    acceptance,
    commands,
    lint,
    lintPass,
    completeness: ev.completeness,
    gaps: ev.gaps,
    conflicts: ev.conflicts.length,
    fences,
    screens,
    nonGoals,
    wordCount,
  };
}

/** A short plain line for a finding choice, used by tests and the UI. */
export function describeChoice(finding: Finding): string {
  return optionLabel(ruleById(finding.id), finding.answer);
}

export { PACE_IDS, REFERENCES };
