import { BUILD_PACES, HOUSE_RULE_SOURCE, HOUSE_RULES, MUST_HAVES, MUST_NOTS } from '../content/questions';
import { getReference, referenceFences, type ReferenceDef } from '../content/references';
import type { AgentId, Answers, HouseRuleId, SectionId, ToolId } from '../types';
import { planArchitecture, type ArchitecturePlan } from './architecture';
import { buildClarify, clarifyLine, clarifySummary, clarifyValue, isChanged } from './clarify';
import { SUBAGENT_PACKET, workerFor } from './prompts';

export const SPEC_DATE = '24 December 2026';

export const SLOP_WORDS = [
  'unlock',
  'supercharge',
  'seamless',
  'elevate',
  'effortlessly',
  'game-changing',
  'revolutionary',
];

const CUSTOM_PREFIX = 'custom:';

export const SECTION_ORDER: SectionId[] = ['clarify', 'references', 'design', 'architecture', 'copy', 'conflicts', 'checks'];

export const SECTION_AGENT: Record<SectionId, AgentId> = {
  clarify: 'interviewer',
  references: 'references',
  design: 'design',
  architecture: 'architect',
  copy: 'spec',
  conflicts: 'conflicts',
  checks: 'critic',
};

export interface SpecSection {
  id: SectionId;
  title: string;
  markdown: string;
  words: number;
  agent: AgentId;
}

export interface ScreenDef {
  name: string;
  elements: string;
  step: string;
}

export interface EntityDef {
  thing: string;
  fields: string;
  neededFor: string;
}

export interface SpecGap {
  active: boolean;
  /** Labels of the must-haves that no screen covers yet, wrapped in curly quotes. */
  labels: string[];
  /** Plain description of what Architect adds to close the gap, for example "Checkout". */
  addedLabel: string;
  /** Plain sentence Critic reports, for example: “Takes payments” has no screen yet. */
  summary: string;
}

export interface SpecBuild {
  answers: Answers;
  name: string;
  reference: ReferenceDef;
  object: string;
  objects: string;
  mustHaves: string[];
  mustHaveLabels: string[];
  mustNotLabels: string[];
  ruleIds: HouseRuleId[];
  entities: EntityDef[];
  screensInitial: ScreenDef[];
  screensFinal: ScreenDef[];
  sections: SpecSection[];
  gap: SpecGap;
  openItems: string[];
  architecture: ArchitecturePlan;
  finalMarkdown: string;
  finalWords: number;
  baseWords: number;
}

/* ------------------------------------------------------------------ */
/* Small text helpers                                                  */
/* ------------------------------------------------------------------ */

export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

function period(text: string): string {
  const t = oneLine(text);
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function firstSentence(text: string): string {
  const t = oneLine(text);
  const match = t.match(/^(.+?[.!?])(\s|$)/);
  return match ? match[1] : t;
}

function cell(text: string): string {
  return oneLine(text).replace(/\|/g, '\\|');
}

function quoted(text: string): string {
  return `\u201C${oneLine(text)}\u201D`;
}

/** "a booking", "an expense", "an order". */
function withArticle(word: string): string {
  return /^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`;
}

export function isCustomId(id: string): boolean {
  return id.startsWith(CUSTOM_PREFIX);
}

export function customLabel(id: string): string {
  return oneLine(id.slice(CUSTOM_PREFIX.length));
}

export function customId(text: string, existing: string[]): string {
  const base = `${CUSTOM_PREFIX}${oneLine(text)}`;
  let id = base;
  let n = 2;
  while (existing.includes(id)) {
    id = `${base} ${n}`;
    n += 1;
  }
  return id;
}

function mustHaveLabel(id: string): string {
  if (isCustomId(id)) return customLabel(id);
  return MUST_HAVES.find((opt) => opt.id === id)?.title ?? id;
}

function mustNotLabel(id: string): string {
  if (isCustomId(id)) return customLabel(id);
  return MUST_NOTS.find((opt) => opt.id === id)?.title ?? id;
}

/** The plain noun the product deals in, taken from the words the user typed. */
export function pickObject(text: string): string {
  const rules: Array<[RegExp, string]> = [
    [/book|appoint|salon|barber|chair|schedule|calendar/i, 'booking'],
    [/shop|store|checkout|order|cart|product/i, 'order'],
    [/note|journal|diary|write/i, 'note'],
    [/lesson|student|teach|class|course/i, 'lesson'],
    [/expense|budget|invoice|receipt|money|tax/i, 'expense'],
    [/habit|streak|routine/i, 'habit'],
    [/recipe|meal|cook|food/i, 'recipe'],
    [/client|patient|customer|lead/i, 'client'],
    [/task|todo|project|team/i, 'task'],
  ];
  for (const [pattern, word] of rules) {
    if (pattern.test(text)) return word;
  }
  return 'item';
}

/* ------------------------------------------------------------------ */
/* Derived parts                                                       */
/* ------------------------------------------------------------------ */

interface EntityRule {
  thing: string;
  fields: string;
}

const ENTITY_BY_MUST: Record<string, EntityRule> = {
  'sign-in': { thing: 'Account', fields: 'name, email, sign-in method, created date' },
  payments: { thing: 'Payment', fields: 'amount, currency, date, status, receipt link' },
  email: { thing: 'Message', fields: 'to, subject, sent date, status' },
  saves: { thing: 'Record', fields: 'title, owner, created date, updated date' },
  share: { thing: 'Share link', fields: 'link, created date, what it opens' },
  upload: { thing: 'File', fields: 'name, kind, size, uploaded date' },
};

const NOUN_BY_MUST: Record<string, string> = {
  'sign-in': 'account',
  payments: 'payment',
  email: 'update',
  saves: 'record',
  share: 'link',
  upload: 'file',
  search: 'search',
  admin: 'admin',
};

function buildEntities(mustHaves: string[], labels: string[]): EntityDef[] {
  const out: EntityDef[] = [];
  const seen = new Set<string>();
  mustHaves.forEach((id, index) => {
    const rule = ENTITY_BY_MUST[id];
    if (!rule || seen.has(rule.thing)) return;
    seen.add(rule.thing);
    out.push({ thing: rule.thing, fields: rule.fields, neededFor: labels[index] });
  });
  return out;
}

function buildScreens(
  name: string,
  object: string,
  objects: string,
  mustHaves: string[],
  customLabels: string[],
): { initial: ScreenDef[]; final: ScreenDef[]; gap: SpecGap } {
  const has = (id: string) => mustHaves.includes(id);
  const phone = has('phone');
  const offline = has('offline');
  const search = has('search');

  const homeBits = [
    `headline that says what ${name} is for in one line`,
    'one solid primary button',
    `list of ${objects}`,
  ];
  if (search) homeBits.push('search field at the top and a results list');
  if (phone) homeBits.push('fits a 375px phone with no sideways scroll');
  if (offline) homeBits.push(`a saved copy that opens offline, with a plain \u201COffline\u201D line`);

  const initial: ScreenDef[] = [
    {
      name: 'Home',
      elements: homeBits.join(', '),
      step: `see what ${name} is for and start ${withArticle(object)}`,
    },
  ];
  const final: ScreenDef[] = [...initial];

  if (has('sign-in')) {
    const screen: ScreenDef = {
      name: 'Sign in',
      elements: 'email field, sign-in button, one plain error line',
      step: 'enter your email and get a sign-in link',
    };
    initial.push(screen);
    final.push(screen);
  }
  if (has('upload')) {
    const screen: ScreenDef = {
      name: 'Upload',
      elements: 'file picker, preview, remove button',
      step: `add a file to ${withArticle(object)}`,
    };
    initial.push(screen);
    final.push(screen);
  }
  if (has('share')) {
    const screen: ScreenDef = {
      name: 'Shared view',
      elements: `read-only title, contents and a \u201CShared from ${name}\u201D line; no edit controls`,
      step: 'read the shared page with no edit controls',
    };
    initial.push(screen);
    final.push(screen);
  }
  if (has('admin')) {
    const screen: ScreenDef = {
      name: 'Admin',
      elements: `table of accounts and ${objects}, search, export button`,
      step: `see every account and ${object} in one table`,
    };
    initial.push(screen);
    final.push(screen);
  }

  // Payments and custom must-haves have no screen until Critic flags them.
  const labels: string[] = [];
  const added: string[] = [];
  const extra: ScreenDef[] = [];

  if (has('payments')) {
    labels.push(quoted('Takes payments'));
    added.push('Checkout');
    extra.push({
      name: 'Checkout',
      elements: 'order summary, total, pay button, receipt line',
      step: `check the ${object}, pay and get a receipt`,
    });
  }
  customLabels.forEach((label, index) => {
    labels.push(quoted(label));
    added.push(`a placeholder screen for ${quoted(label)}`);
    extra.push({
      name: customLabels.length > 1 ? `To be named (${index + 1})` : 'To be named',
      elements: `NEEDS OWNER: name this screen and list what goes on it. It covers your must-have ${quoted(label)}`,
      step: 'NEEDS OWNER: name this step',
    });
  });

  // Place the added screens before the read-only and admin screens so the main path stays together.
  const insertAt = final.findIndex((s) => s.name === 'Shared view' || s.name === 'Admin');
  if (insertAt === -1) final.push(...extra);
  else final.splice(insertAt, 0, ...extra);

  const active = labels.length > 0;
  const gap: SpecGap = {
    active,
    labels,
    addedLabel: added.join(' and '),
    summary: active ? `${labels.join(' and ')} ${labels.length === 1 ? 'has' : 'have'} no screen yet.` : '',
  };

  return { initial, final, gap };
}

function buildOpenItems(name: string, entities: EntityDef[], customLabels: string[]): string[] {
  const items: string[] = [];
  if (entities.length === 0) items.push(`NEEDS OWNER: list what ${name} must remember.`);
  customLabels.forEach((label) => {
    items.push(`NEEDS OWNER: name and detail the screen for ${quoted(label)}.`);
  });
  return items;
}

function ruleCheckLine(id: HouseRuleId, referenceName: string): string {
  switch (id) {
    case 'plain-words':
      return `Search every screen for hype words: ${SLOP_WORDS.join(', ')}.`;
    case 'no-invented-facts':
      return 'Any fact that is not in this spec is marked NEEDS OWNER, never guessed.';
    case 'reference-first':
      return `Build the look from the ${referenceName} rules before any screen.`;
    case 'numbers-not-adjectives':
      return 'Colours, sizes and spacing match the numbers in Design rules.';
    case 'freeze-contract':
      return 'The brief, architecture and shared types are written before any build work starts.';
    case 'one-owner':
      return 'One orchestrator speaks to the user. Each helper owns its files; no two edit the same file at once.';
    case 'separate-verifier':
      return 'A separate read-only checker verifies every gate. Nobody approves their own work.';
    case 'check-order':
      return 'Run typecheck, lint, build, tests, a browser check, then a read-only design check, in that order.';
    case 'retry-caps':
      return 'Classify each failure. Retry at most twice per class, then re-plan. Stop after three re-plans.';
    case 'ask-before':
      return 'Ask before schema changes, deleting data, auth, payments, new paid services, sending, or deploying.';
    case 'status-every-turn':
      return 'Every wave reports done, in progress, blocked, next, and a percent, plus a short build receipt.';
    case 'screenshot-check':
      return `Compare screenshots at 1440px and 375px, in light and dark, with the ${referenceName} rules.`;
    case 'decision-log':
      return 'Append decisions, gotchas and dead ends to docs/ARCHITECT.md after every wave.';
    case 'no-secrets':
      return 'No keys, tokens or passwords in files.';
  }
}

/* ------------------------------------------------------------------ */
/* Section renderers                                                   */
/* ------------------------------------------------------------------ */

function clarifySection(answers: Answers): string {
  const items = buildClarify(answers);
  const summary = clarifySummary(answers, items);
  const lines = [
    '## Quick answers',
    '',
    'Rapid yes or no questions settled before the build. The suggested answer is marked.',
    '',
  ];
  items.forEach((item) => {
    const value = clarifyValue(answers, item);
    const mark = isChanged(answers, item)
      ? `**${value ? 'Yes' : 'No'}** (changed from suggested)`
      : `**${value ? 'Yes' : 'No'}** (suggested)`;
    lines.push(`- ${item.question} ${mark} — ${clarifyLine(answers, item)}`);
  });
  lines.push('', `${summary.total} questions, ${summary.changed} changed from the suggested answer.`);
  return lines.join('\n');
}

function referencesSection(reference: ReferenceDef): string {
  const lines = [
    '## Design references',
    '',
    `Starting point: **${reference.name}** — ${reference.line} Close to ${reference.closeTo}.`,
    '',
    `- Best for: ${reference.goodFor}`,
    `- Tone: ${period(reference.tone)} Feel: ${period(reference.feel)}`,
    `- Sources: ${reference.sources.map((source) => `${source.label} — ${source.url}`).join('; ')}`,
    '',
    'Live reference search was not run. This spec uses the four local reference packs. Searching Mobbin, GitHub and the web needs a connected model key.',
  ];
  return lines.join('\n');
}

function designSection(reference: ReferenceDef): string {
  const p = reference.palette;
  const t = reference.type;
  const s = reference.shape;
  const fences = referenceFences(reference);
  const required = fences.filter((fence) => fence.kind === 'required');
  const banned = fences.filter((fence) => fence.kind === 'banned');
  return [
    `## Design direction — ${reference.name}`,
    '',
    `Close to: ${reference.closeTo}. ${reference.line}`,
    '',
    '| Role | Value |',
    '|---|---|',
    `| Ground | ${p.ground} |`,
    `| Surface | ${p.surface} |`,
    `| Ink | ${p.ink} |`,
    `| Soft ink | ${p.soft} |`,
    `| Accent | ${p.accent} |`,
    `| Line | ${p.line} |`,
    '',
    `- Type: ${t.display}, ${t.text}, ${t.label}.`,
    `- Shape: ${s.radius}px corners, ${s.base}px spacing base, buttons ${s.buttonHeight}px tall.`,
    `- Feel: ${reference.feel}`,
    `- Texture: ${reference.grain}`,
    '',
    '### Design rules',
    '',
    ...required.map((fence) => `- ${fence.rule}`),
    '- Accent: use it for one thing per screen, such as the main link or the active step. Never add a seventh colour.',
    `- Buttons: ${reference.button.join(' ')}`,
    '- Support light and dark from the first screen. Keep text at 4.5:1 or better on its background.',
    `- Never: ${banned.map((fence) => fence.rule).join('; ')}.`,
  ].join('\n');
}

function dataTable(entities: EntityDef[]): string[] {
  if (entities.length === 0) {
    return ['No must-have names anything to store yet. Before building, list what a person creates, sees or sends.'];
  }
  const lines = ['| Thing | Fields | Needed for |', '|---|---|---|'];
  entities.forEach((e) => {
    lines.push(`| ${cell(e.thing)} | ${cell(e.fields)} | ${cell(e.neededFor)} |`);
  });
  return lines;
}

function screensBlock(screens: ScreenDef[]): string[] {
  const lines = ['First visit to done:', ''];
  screens.forEach((screen, index) => {
    lines.push(`${index + 1}. **${screen.name}** — ${screen.step}.`);
  });
  lines.push('', 'Screens:');
  screens.forEach((screen) => {
    lines.push(`- **${screen.name}**: ${screen.elements}.`);
  });
  return lines;
}

interface ArchitectureInput {
  entities: EntityDef[];
  screens: ScreenDef[];
}

/** The charter packet with read-only inputs that exist in this spec's own file list. */
function exportedHelperPacket(): string {
  return SUBAGENT_PACKET.replace(
    '- docs/ARCHITECT.md (sections: [exact headings])\n- src/types/contracts.ts (types: [exact type names])',
    '- This spec file (sections: [exact headings])\n- Files named in your lease (paths: [exact files])',
  ).replace(
    'LEASE (WRITE ACCESS): [exact glob, e.g., src/screens/**]',
    'LEASE (WRITE ACCESS): [exact paths or glob from "Files to create", e.g., src/screens/**]',
  );
}

function architectureSection(input: ArchitectureInput, arch: ArchitecturePlan): string {
  const lines = [
    '## Architecture for the first build',
    '',
    '### Stack',
    `- App: React 18 + TypeScript + Vite. Build with \`npm run build\`.`,
    '- Scaffold: `package.json` with scripts `dev` (`vite`), `typecheck` (`tsc --noEmit`), `lint` (`eslint .`), `build` (`tsc --noEmit && vite build`) and `test` (`vitest run`); `tsconfig.json`; `vite.config.ts` with the React plugin; `eslint.config.js` (flat config with TypeScript, React hooks and browser globals).',
    '- Packages: `react`, `react-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals`.',
    `- Data: ${arch.chosen.name}. ${arch.chosen.summary}`,
    `- Why: ${arch.chosen.reason}`,
    `- Other option: ${arch.other.name}. ${arch.other.reason}`,
  ];
  if (arch.openItems.length > 0) {
    arch.openItems.forEach((item) => lines.push(`- ${item}`));
  }
  lines.push('', '### What it stores', '', ...dataTable(input.entities));
  lines.push('', '### Screens and flow', '', ...screensBlock(input.screens));
  lines.push('', '### Files to create', '', '```text', ...arch.files, '```');
  lines.push('', '### Build order', '');
  arch.buildOrder.forEach((node, index) => {
    const after =
      node.after.length > 0
        ? node.after.map((id) => arch.buildOrder.find((item) => item.id === id)?.title ?? id).join(', ')
        : 'none';
    lines.push(
      `${index + 1}. **${node.title}** — owner: ${workerFor(node.owner).name}; after: ${after}. ${node.summary}`,
    );
    lines.push(`   Files: ${node.files.map((file) => `\`${file}\``).join(', ')}.`);
  });
  lines.push('', '### Out of scope for the first build', '', ...arch.outOfScope.map((item) => `- ${item}`));
  lines.push(
    '',
    '### Brief each helper',
    '',
    'Send this brief to each helper or agent that works on the build. Fill the brackets and send only the files and sections named in the lease.',
    '',
    '```text',
    exportedHelperPacket(),
    '```',
  );
  return lines.join('\n');
}

function wordsSection(
  reference: ReferenceDef,
  object: string,
  objects: string,
  mustHaves: string[],
  hasAdmin: boolean,
): string {
  const nouns: string[] = [object];
  mustHaves.forEach((id) => {
    const noun = NOUN_BY_MUST[id];
    if (noun && !nouns.includes(noun)) nouns.push(noun);
  });
  const lines = [
    '## Words and states',
    '',
    `- Tone: ${reference.tone}.`,
    `- Use these words: ${nouns.join(', ')}.`,
    `- Never use: ${SLOP_WORDS.join(', ')}.`,
    '- Home headline: say what the product is for in ten words or fewer.',
    `- Empty: \u201CNo ${objects} yet. Use the main button to add the first one.\u201D`,
    '- Error: \u201CThat did not go through. Check your details and try again.\u201D',
    '- Success: \u201CSaved. You will see it on this screen.\u201D',
  ];
  if (hasAdmin) lines.push(`- Delete: \u201CDelete this ${object}? This cannot be undone.\u201D`);
  return lines.join('\n');
}

function conflictsSection(answers: Answers): string {
  const conflicts = buildClarify(answers).filter((item) => item.kind === 'conflict');
  if (conflicts.length === 0) {
    return ['## Conflicts settled', '', 'No conflicts found between your answers. Every answer fits with the others.'].join(
      '\n',
    );
  }
  const lines = [
    '## Conflicts settled',
    '',
    `Conflict detector found ${conflicts.length} ${conflicts.length === 1 ? 'clash' : 'clashes'} in your answers. Each one was settled in Quick answers.`,
    '',
  ];
  conflicts.forEach((item) => {
    const value = clarifyValue(answers, item);
    lines.push(`- **${item.why}** ${item.question} Answer: **${value ? 'Yes' : 'No'}** — ${clarifyLine(answers, item)}`);
  });
  return lines.join('\n');
}

function checksSection(
  reference: ReferenceDef,
  mustHaveLabels: string[],
  mustNotLabels: string[],
  done: string,
  ruleIds: HouseRuleId[],
  openItems: string[],
): string {
  const lines = [
    '## Checks before launch',
    '',
    'Run these in order: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, then open the app in a browser at 1440px and 375px, in light and dark, and compare it with Design direction. Last, a separate read-only checker does a design check and confirms every rule in this file is met.',
    '',
  ];
  mustHaveLabels.forEach((label) => {
    lines.push(`- [ ] Works without help: ${period(label)}`);
  });
  mustNotLabels.forEach((label) => {
    lines.push(`- [ ] Holds true everywhere: ${period(label)}`);
  });
  lines.push(`- [ ] Done when: ${period(done)}`);
  HOUSE_RULES.forEach((rule) => {
    if (ruleIds.includes(rule.id)) lines.push(`- [ ] ${ruleCheckLine(rule.id, reference.name)}`);
  });
  lines.push('');
  if (openItems.length === 0) {
    lines.push('Open items: none. Every line in this spec comes from your answers.');
  } else {
    lines.push('Open items:', ...openItems.map((item) => `- ${item}`));
  }
  return lines.join('\n');
}

function buildOptionsLines(answers: Answers): string[] {
  const pace = BUILD_PACES.find((item) => item.id === answers.build.pace) ?? BUILD_PACES[1];
  const animations = answers.build.animations
    ? 'On. Add a small amount of motion polish beyond what the look needs. Keep every animation under 300ms and respect reduced motion.'
    : 'Off. Use motion only where it helps someone understand the screen. Respect reduced motion.';
  return [`- Team pace: ${pace.label}. ${pace.line}`, `- Extra animations: ${animations}`];
}

/* ------------------------------------------------------------------ */
/* Assembly                                                            */
/* ------------------------------------------------------------------ */

interface Derived {
  name: string;
  reference: ReferenceDef;
  object: string;
  objects: string;
  mustHaves: string[];
  mustHaveLabels: string[];
  mustNots: string[];
  mustNotLabels: string[];
  customMustHaves: string[];
  ruleIds: HouseRuleId[];
  entities: EntityDef[];
  screensInitial: ScreenDef[];
  screensFinal: ScreenDef[];
  gap: SpecGap;
  openItems: string[];
  architecture: ArchitecturePlan;
  baseMarkdown: string;
  sections: Record<SectionId, { title: string; initial: string; final: string; agent: AgentId }>;
}

function derive(answers: Answers): Derived {
  const name = oneLine(answers.name) || 'Untitled';
  const reference = getReference(answers.look);
  const purpose = oneLine(answers.purpose);
  const audience = oneLine(answers.audience);
  const done = oneLine(answers.done);

  const mustHaves = answers.mustHaves.filter((id) => isCustomId(id) || MUST_HAVES.some((o) => o.id === id));
  const mustNots = answers.mustNots.filter((id) => isCustomId(id) || MUST_NOTS.some((o) => o.id === id));
  const mustHaveLabels = mustHaves.map(mustHaveLabel);
  const mustNotLabels = mustNots.map(mustNotLabel);
  const customMustHaves = mustHaves.filter(isCustomId).map(customLabel);
  const ruleIds = HOUSE_RULES.filter((r) => answers.rules.includes(r.id)).map((r) => r.id);

  const object = pickObject(`${name} ${purpose} ${done} ${mustHaveLabels.join(' ')}`);
  const objects = `${object}s`;

  const entities = buildEntities(mustHaves, mustHaveLabels);
  const screens = buildScreens(name, object, objects, mustHaves, customMustHaves);

  // Architecture needs the partial spec shape; build a tiny input object for it.
  const archInput = {
    answers,
    mustHaves,
    mustHaveLabels,
    objects,
    entities,
    screensInitial: screens.initial,
    screensFinal: screens.final,
    gap: screens.gap,
  };
  const architecture = planArchitecture(archInput);
  // Every unknown sits in one list: host and gap open items from the plan,
  // then the data and custom-screen items the screens and tables raise.
  const openItems = [
    ...new Set([...architecture.openItems, ...buildOpenItems(name, entities, customMustHaves)]),
  ];

  const baseLines = [
    `# ${name} — Product Spec`,
    '',
    `Made with Vortex on ${SPEC_DATE} from plain-English answers. Written by local rules, not a model.`,
    '',
    '## How to use this file',
    '',
    '1. Read the whole file before you write any code.',
    '2. Build in the order under "Architecture for the first build".',
    '3. Use only the colours, type, spacing and rules under "Design direction".',
    '4. Do not invent facts. Any fact marked NEEDS OWNER is unknown: stop and ask.',
    '5. Run every check under "Checks before launch" before you say it is done.',
    '',
    '## The short version',
    '',
    firstSentence(purpose),
    '',
    '## What it is for',
    '',
    period(purpose),
    '',
    '## Who it is for',
    '',
    period(audience),
    '',
    '## Must-haves',
    '',
    ...mustHaveLabels.map((label) => `- ${oneLine(label)}`),
    '',
    '## What it must never do',
    '',
    ...(mustNotLabels.length > 0
      ? mustNotLabels.map((label) => `- ${oneLine(label)}`)
      : ['- Nothing specific. Follow the rules in this file.']),
    '',
    '## Done looks like',
    '',
    period(done),
    '',
    '## Build options',
    '',
    ...buildOptionsLines(answers),
  ];
  const baseMarkdown = baseLines.join('\n');

  const archInitial = architectureSection({ entities, screens: screens.initial }, architecture);
  const archFinal = architectureSection({ entities, screens: screens.final }, architecture);

  const sections: Derived['sections'] = {
    clarify: {
      title: 'Quick answers',
      initial: clarifySection(answers),
      final: clarifySection(answers),
      agent: 'interviewer',
    },
    references: {
      title: 'Design references',
      initial: referencesSection(reference),
      final: referencesSection(reference),
      agent: 'references',
    },
    design: {
      title: 'Design direction',
      initial: designSection(reference),
      final: designSection(reference),
      agent: 'design',
    },
    architecture: {
      title: 'Architecture for the first build',
      initial: archInitial,
      final: archFinal,
      agent: 'architect',
    },
    copy: {
      title: 'Words and states',
      initial: wordsSection(reference, object, objects, mustHaves, mustHaves.includes('admin')),
      final: wordsSection(reference, object, objects, mustHaves, mustHaves.includes('admin')),
      agent: 'spec',
    },
    conflicts: {
      title: 'Conflicts settled',
      initial: conflictsSection(answers),
      final: conflictsSection(answers),
      agent: 'conflicts',
    },
    checks: {
      title: 'Checks before launch',
      initial: checksSection(reference, mustHaveLabels, mustNotLabels, done, ruleIds, openItems),
      final: checksSection(reference, mustHaveLabels, mustNotLabels, done, ruleIds, openItems),
      agent: 'critic',
    },
  };

  return {
    name,
    reference,
    object,
    objects,
    mustHaves,
    mustHaveLabels,
    mustNots,
    mustNotLabels,
    customMustHaves,
    ruleIds,
    entities,
    screensInitial: screens.initial,
    screensFinal: screens.final,
    gap: screens.gap,
    openItems,
    architecture,
    baseMarkdown,
    sections,
  };
}

function houseRulesBlock(ruleIds: HouseRuleId[]): string {
  const rules = HOUSE_RULES.filter((r) => ruleIds.includes(r.id));
  if (rules.length === 0) {
    return ['## House rules', '', 'No house rules were selected. Add your own before building.'].join('\n');
  }
  return [
    '## House rules',
    '',
    HOUSE_RULE_SOURCE,
    '',
    ...rules.map((rule) => `- ${rule.title}: ${rule.line}`),
  ].join('\n');
}

/**
 * Builds the markdown file. Only sections listed in `done` are included.
 * `revised` holds the final text of a section (used when Architect closes a gap).
 */
export function assembleSpec(
  answers: Answers,
  done: Iterable<SectionId>,
  revised: Iterable<SectionId> = [],
): string {
  const d = derive(answers);
  const doneSet = new Set<SectionId>(done);
  const revisedSet = new Set<SectionId>(revised);
  const parts: string[] = [d.baseMarkdown];

  SECTION_ORDER.forEach((id) => {
    if (!doneSet.has(id)) return;
    const section = d.sections[id];
    parts.push(revisedSet.has(id) ? section.final : section.initial);
  });

  parts.push(houseRulesBlock(d.ruleIds));
  return `${parts.join('\n\n')}\n`;
}

export function buildSpec(answers: Answers): SpecBuild {
  const d = derive(answers);
  const all = new Set<SectionId>(SECTION_ORDER);
  const revised = new Set<SectionId>(d.gap.active ? ['architecture'] : []);
  const finalMarkdown = assembleSpec(answers, all, revised);

  const sections: SpecSection[] = SECTION_ORDER.map((id) => {
    const s = d.sections[id];
    const text = revised.has(id) ? s.final : s.initial;
    return { id, title: s.title, markdown: text, words: countWords(text), agent: s.agent };
  });

  return {
    answers,
    name: d.name,
    reference: d.reference,
    object: d.object,
    objects: d.objects,
    mustHaves: d.mustHaves,
    mustHaveLabels: d.mustHaveLabels,
    mustNotLabels: d.mustNotLabels,
    ruleIds: d.ruleIds,
    entities: d.entities,
    screensInitial: d.screensInitial,
    screensFinal: d.screensFinal,
    sections,
    gap: d.gap,
    openItems: d.openItems,
    architecture: d.architecture,
    finalMarkdown,
    finalWords: countWords(finalMarkdown),
    baseWords: countWords(d.baseMarkdown) + countWords(houseRulesBlock(d.ruleIds)),
  };
}

/* ------------------------------------------------------------------ */
/* Progress words                                                      */
/* ------------------------------------------------------------------ */

export function percentFor(turnIndex: number, total: number): number {
  if (total <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((turnIndex / total) * 100)));
}

export function bandFor(percent: number): string {
  if (percent <= 0) return 'Not started';
  if (percent < 21) return 'Just started';
  if (percent < 46) return 'About a third';
  if (percent < 56) return 'Halfway';
  if (percent < 81) return 'Over halfway';
  if (percent < 100) return 'Nearly done';
  return 'Done';
}

/* ------------------------------------------------------------------ */
/* File names and contents                                             */
/* ------------------------------------------------------------------ */

export const FILE_OPTIONS: Array<{ id: ToolId; fileName: string; label: string }> = [
  { id: 'any', fileName: 'VORTEX-SPEC.md', label: 'VORTEX-SPEC.md — any tool' },
  { id: 'agents', fileName: 'AGENTS.md', label: 'AGENTS.md — Codex and Cursor' },
  { id: 'claude', fileName: 'CLAUDE.md', label: 'CLAUDE.md — Claude Code' },
  { id: 'gemini', fileName: 'GEMINI.md', label: 'GEMINI.md — Gemini CLI' },
  { id: 'copilot', fileName: 'copilot-instructions.md', label: 'copilot-instructions.md — GitHub Copilot (.github/)' },
];

export function fileNameFor(tool: ToolId): string {
  return FILE_OPTIONS.find((opt) => opt.id === tool)?.fileName ?? 'VORTEX-SPEC.md';
}

export interface SpecContentsRow {
  title: string;
  words: number;
}

/** Reads the `## ` headings of a finished spec so the file contents shown in the UI are real. */
export function specContents(markdown: string): SpecContentsRow[] {
  const rows: SpecContentsRow[] = [];
  const chunks = markdown.split(/^## /m).slice(1);
  chunks.forEach((chunk) => {
    const [heading, ...rest] = chunk.split('\n');
    rows.push({ title: heading.trim(), words: countWords(rest.join('\n')) });
  });
  return rows;
}
