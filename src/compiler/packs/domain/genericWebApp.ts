// generic-web-app domain pack, version 1. The honest fallback: it never pretends to be
// a domain pack that is not shipped yet. It still produces a complete, buildable plan.
import type {
  AcceptanceSpec,
  ArchitectureGraph,
  CheckpointSpec,
  DecisionNode,
  EdgeCaseSpec,
  EntitySpec,
  FileSpec,
  JourneySpec,
  ScreenSpec,
  StackChoice,
  SystemSpec,
} from '../../types.ts';
import { evidenceFor, node, titleCase, type NodeDraft, type PackContext } from './common.ts';

export const PACK_ID = 'generic-web-app';
export const PACK_VERSION = 1;

export function genericScreens(idea: string): ScreenSpec[] {
  const states = ['empty', 'loading', 'error', 'success'];
  const noun = titleCase(idea.split(/\s+/).slice(0, 3).join(' '));
  return [
    { id: 'home', name: 'Home', purpose: `One screen that explains ${noun} in plain words and shows the single primary action.`, primaryAction: 'Open the main list or create the first item.', states, behavior: 'Empty state explains the first action; no filler blocks.' },
    { id: 'list', name: 'Main list', purpose: 'Browse, search, filter and sort the saved items.', primaryAction: 'Select an item or create a new one.', states, behavior: 'Search and sort work on the whole saved set.' },
    { id: 'detail', name: 'Detail', purpose: 'Show one item with every field, edit and delete with confirmation.', primaryAction: 'Edit or delete the item.', states, behavior: 'Long values wrap without overlap at 375px.' },
    { id: 'form', name: 'Create or edit form', purpose: 'Create or change an item with inline validation and a visible save state.', primaryAction: 'Save the item.', states, behavior: 'Invalid input shows a plain message next to the field and never saves.' },
    { id: 'settings', name: 'Settings', purpose: 'Export data as JSON, import with validation, and reset with confirmation.', primaryAction: 'Export, import or reset data.', states, behavior: 'Import keeps a backup of the prior data before replacing it.' },
  ];
}

export function genericEntities(): EntitySpec[] {
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  return [
    { name: 'Item', fields: [f('id', 'string', 'unique'), f('title', 'string', 'required, max 120 chars'), f('notes', 'string', 'optional'), f('status', '"active"|"done"|"archived"'), f('tags', 'string[]'), f('createdAt', 'string'), f('updatedAt', 'string')], relationships: ['has many Tag'] },
    { name: 'Collection', fields: [f('id', 'string', 'unique'), f('name', 'string'), f('itemIds', 'string[]'), f('createdAt', 'string')], relationships: ['has many Item'] },
    { name: 'Tag', fields: [f('id', 'string'), f('label', 'string', 'lowercase, trimmed'), f('itemCount', 'integer')], relationships: ['belongs to many Item'] },
    { name: 'SavedView', fields: [f('id', 'string'), f('name', 'string'), f('query', 'string'), f('sort', '"title"|"updatedAt"')], relationships: ['filters Item'] },
    { name: 'AppSettings', fields: [f('schemaVersion', 'integer'), f('lastOpenedId', 'string?'), f('reducedMotion', 'boolean'), f('textScale', '100|125|150')], relationships: ['belongs to AppData'] },
    { name: 'AppData', fields: [f('schemaVersion', 'integer'), f('items', 'Item[]'), f('collections', 'Collection[]'), f('tags', 'Tag[]'), f('views', 'SavedView[]'), f('settings', 'AppSettings')], relationships: ['root stored document'] },
  ];
}

export function genericSystems(idea: string): SystemSpec[] {
  const noun = titleCase(idea.split(/\s+/).slice(0, 3).join(' '));
  return [
    { id: 'data-store', name: 'Local data store', responsibility: `Load, validate, save and migrate the ${noun} document. Every write bumps updatedAt and keeps schemaVersion.`, inputs: ['AppData'], outputs: ['saved AppData', 'store events'] },
    { id: 'search-filter', name: 'Search, filter and sort', responsibility: 'Filter items by text and tag, sort by title or updatedAt with deterministic tie-break by id.', inputs: ['items', 'query', 'filter', 'sort'], outputs: ['visible Item[]'] },
    { id: 'validation', name: 'Validation and recovery', responsibility: 'Validate items and imported JSON against the schema, keep a backup before replacement and preserve corrupted data under a backup key.', inputs: ['form input', 'import file'], outputs: ['plain-English errors', 'valid AppData'] },
    { id: 'export-import', name: 'Export and import', responsibility: 'Download one JSON file with schema version and checksum; import validates before replacing anything.', inputs: ['AppData', 'file'], outputs: ['download', 'merged AppData'] },
  ];
}

export function genericScreensAndScope(ctx: PackContext, idea: string): { architecture: ArchitectureGraph; draftNodes: DecisionNode[] } {
  const noun = titleCase(idea.split(/\s+/).slice(0, 4).join(' ')) || 'Small App';
  const screens = genericScreens(idea);
  const entities = genericEntities();
  const systems = genericSystems(idea);

  const stackChoices: StackChoice[] = [
    { name: 'React 19 + TypeScript 5 strict + Vite 6', job: 'app shell and static build', why: 'Fast static build that runs on any static host with no backend.', licence: 'MIT', rejected: ['Next.js server rendering'], revisit: 'Revisit only if server features become required.' },
    { name: 'Zustand 5', job: 'state store', why: 'Small store with one clear slice for data and one for UI state.', licence: 'MIT', rejected: ['Redux Toolkit'], revisit: 'None for version one.' },
    { name: 'IndexedDB through a typed wrapper; localStorage only for a version pointer', job: 'persistence', why: 'Survives reloads and works offline with no account.', licence: 'MIT', rejected: ['remote database', 'localStorage as the only store'], revisit: 'Revisit if sync is requested later.' },
    { name: 'Vitest + Playwright', job: 'tests', why: 'Unit rules plus a real browser flow at 1440 and 375.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
    { name: 'CSS variables and plain CSS modules', job: 'styling', why: 'Tokens stay visible and small; no component library default.', licence: 'MIT', rejected: ['Tailwind default', 'UI kit'], revisit: 'None for version one.' },
  ];

  const commands = [
    { command: 'npm install', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm run dev', expected: 'Serves the app locally with hot reload.' },
    { command: 'npm test', expected: 'Vitest passes store, validation, search/sort and export/import round-trip tests.' },
    { command: 'npm run build', expected: 'Produces dist/ static output, exit 0, bundle printed.' },
    { command: 'npm run test:e2e', expected: 'Playwright completes create, edit, search, delete and screenshots at 1440 and 375.' },
  ];

  const files: FileSpec[] = [
    { path: 'index.html', responsibility: 'Static entry document.' },
    { path: 'package.json', responsibility: 'Pinned versions and scripts: dev, test, build, preview, test:e2e.' },
    { path: 'vite.config.ts', responsibility: 'Static build and React plugin.' },
    { path: 'src/main.tsx', responsibility: 'React root.' },
    { path: 'src/App.tsx', responsibility: 'One shell switching the five screen states.' },
    { path: 'src/styles/tokens.css', responsibility: 'Colour, type, spacing, radius and motion tokens.' },
    { path: 'src/styles/app.css', responsibility: 'Shared layout, components and responsive rules.' },
    { path: 'src/store/appStore.ts', responsibility: 'Zustand store: data slice and UI slice.' },
    { path: 'src/lib/data.ts', responsibility: 'IndexedDB wrapper, schema version, export/import and recovery.' },
    { path: 'src/lib/search.ts', responsibility: 'Search, filter and deterministic sort.' },
    { path: 'src/lib/validate.ts', responsibility: 'Schema validation with plain-English errors.' },
    { path: 'src/screens/Home.tsx', responsibility: 'Home screen.' },
    { path: 'src/screens/List.tsx', responsibility: 'Main list screen.' },
    { path: 'src/screens/Detail.tsx', responsibility: 'Detail screen.' },
    { path: 'src/screens/Form.tsx', responsibility: 'Create and edit form screen.' },
    { path: 'src/screens/Settings.tsx', responsibility: 'Settings and export/import screen.' },
    { path: 'tests/store.test.ts', responsibility: 'Store, validation and export/import round trip.' },
    { path: 'tests/e2e/app.spec.ts', responsibility: 'Playwright flow and 1440/375 screenshots.' },
  ];

  const edgeCases: EdgeCaseSpec[] = [
    { id: 'empty', title: 'Empty data', detail: 'First run shows a plain empty state with one create action and no fake sample rows.', test: 'Fresh storage shows empty state and create form.' },
    { id: 'corrupt-storage', title: 'Corrupted storage', detail: 'Keep the corrupted copy under a backup key, explain plainly, offer import or fresh start, never silently wipe.', test: 'Invalid JSON keeps backup key and shows recovery copy.' },
    { id: 'long-text', title: 'Very long text', detail: 'Long titles and notes wrap and truncate with a full view; no overlap at 375px.', test: '400-character title renders without overflow at 375px.' },
    { id: 'bad-import', title: 'Invalid import file', detail: 'Import validates schema and checksum before replacing anything and keeps a backup of the prior data.', test: 'Bad file shows plain error and leaves prior data intact.' },
    { id: 'rapid-clicks', title: 'Rapid clicks and double submit', detail: 'Save button disables while saving; repeated clicks create one item only.', test: 'Double click on Save creates one record.' },
    { id: 'keyboard', title: 'Keyboard only', detail: 'Every action is reachable in logical focus order with a visible focus ring.', test: 'Keyboard-only script creates and deletes an item.' },
  ];

  const acceptance: AcceptanceSpec[] = [
    { id: 'a1', check: 'Create an item from the empty state and see it in the list after a reload.', command: 'npm run test:e2e', expected: 'Item persists after page reload.', automated: true, nodes: ['system.data-store', 'screen.form'] },
    { id: 'a2', check: 'Edit and delete an item with confirmation; deleted items leave the list and do not return after reload.', command: 'npm run test:e2e', expected: 'Edit persists and delete removes only the chosen item.', automated: true, nodes: ['screen.detail'] },
    { id: 'a3', check: 'Search and sort are deterministic on the whole saved set.', command: 'npm test', expected: 'tests/search.test.ts passes and ties break by id.', automated: true, nodes: ['algorithm.search-sort'] },
    { id: 'a4', check: 'Invalid input shows a plain message and never saves.', command: 'npm test', expected: 'Validation rejects empty title and overlong fields.', automated: true, nodes: ['system.validation'] },
    { id: 'a5', check: 'Export then import round-trips all data; invalid import keeps prior data with a backup.', command: 'npm test', expected: 'Round trip equals original; bad import returns errors and keeps backup.', automated: true, nodes: ['system.export-import', 'entity.app-data'] },
    { id: 'a6', check: 'Keyboard-only flow creates, edits and deletes an item.', command: 'npm run test:e2e', expected: 'Keyboard script completes the flow with visible focus.', automated: true, nodes: ['screen.home'] },
    { id: 'a7', check: 'Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable text.', command: 'npm run test:e2e', expected: 'Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.', automated: true, nodes: ['design.layout'] },
    { id: 'a8', check: 'No placeholder copy, fake rows or unfinished markers ship.', command: 'npm test', expected: 'Empty state shows no sample data; grep for unfinished markers is empty.', automated: true, nodes: ['ban.filler'] },
  ];

  const checkpoints: CheckpointSpec[] = [
    { id: 'cp1', name: 'Checkpoint 1, working shell', goal: 'Home, list, form and detail work end to end with local save.', files: ['src/App.tsx', 'src/screens/', 'src/store/appStore.ts'], detail: 'Create, edit and delete one item; reload keeps it.', verify: 'npm run build && npm run test:e2e', expected: 'Exit 0; Playwright completes create and edit.' },
    { id: 'cp2', name: 'Checkpoint 2, rules and data safety', goal: 'Validation, search/sort, export/import and corruption recovery.', files: ['src/lib/data.ts', 'src/lib/validate.ts', 'src/lib/search.ts'], detail: 'Import validates and backs up first; corrupted data is preserved.', verify: 'npm test', expected: 'Exit 0; store, search, validation and round-trip tests pass.' },
    { id: 'cp3', name: 'Checkpoint 3, look and phone layout', goal: 'Tokens, typography, 1440 and 375 layouts, focus rings, reduced motion.', files: ['src/styles/tokens.css', 'src/styles/app.css'], detail: 'One focal point per screen; no sideways scroll.', verify: 'npm run test:e2e', expected: 'Screenshots at 1440 and 375 without overlap.' },
    { id: 'cp4', name: 'Checkpoint 4, final audit', goal: 'Accessibility, empty/error states, no placeholder copy, report named checks.', files: ['tests/e2e/app.spec.ts'], detail: 'Report checks passed over total and screenshot paths.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass.' },
  ];

  const journeys: JourneySpec[] = [
    { id: 'first-run', steps: ['Open home', 'Read one-sentence purpose', 'Create first item', 'See it in the list'], failure: 'Save failure shows a plain retry message and keeps the typed values.' },
    { id: 'returning', steps: ['Open home', 'List restores saved items', 'Search or open detail', 'Edit and save'], failure: 'Corrupted data shows recovery with backup, never a silent wipe.' },
    { id: 'export', steps: ['Open settings', 'Export JSON', 'Import on another browser', 'Validation confirms data'], failure: 'Invalid file keeps the existing data and shows the reason.' },
  ];

  const architecture: ArchitectureGraph = {
    productName: ctx.workingTitle,
    titleProvenance: 'working-title',
    titleSlug: ctx.workingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `${noun}: a small, honest web app planned from the generic-web-app fallback pack because the matching domain pack is not shipped yet. No domain specificity claimed: domain rules come only from the answers as labelled assumptions. Quality bar: the main job works end to end at 1440 and 375 with saved data that survives reload.`,
    problem: 'The person has one repeated job to do and wants a clear, fast tool without filler or account friction.',
    usersPrimary: ctx.answers.some((a) => a.id === 'who' && a.text) ? 'You first, then anyone who opens the exported data or shares the screen.' : 'you first',
    usersSecondary: 'Anyone who opens the exported data file or a shared screen.',
    corePromise: 'Open the app, finish the main job in a few clicks, and find the saved data again after a reload.',
    coreLoop: ['Open the app', 'See the saved list or the empty state', 'Create or open one item', 'Edit and save', 'Find it again with search or sort'],
    scope: {
      v1: ['Five screens on one shell', 'Create, read, edit and delete one item type', 'Search, filter and deterministic sort', 'Local save, export and import with validation', 'Keyboard, reduced motion and 375px layout'],
      later: ['accounts', 'cloud sync', 'multiplayer', 'payments', 'native mobile apps'],
      never: ['fake sample data or placeholder rows', 'silent data loss', 'hard-coded demo numbers'],
    },
    journeys,
    screens,
    systems,
    entities,
    stateMachines: [{ id: 'app', states: ['loading', 'empty', 'ready', 'error'], transitions: ['loading -> empty (no saved items)', 'loading -> ready (saved items validated)', 'empty -> ready (first item saved)', 'ready -> error (storage failure)', 'error -> ready (retry or recovery)'] }],
    algorithms: [
      { id: 'search-sort', rule: 'Filter items by case-insensitive text match on title, notes and tags, then sort by the chosen key with id as deterministic tie-break.', formula: 'visible = items.filter(matches(query, tag)).sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))' },
      { id: 'validation', rule: 'Item title is required and at most 120 characters; status is one of active, done, archived; tags are trimmed and lowercased; invalid forms never save.', formula: 'valid = title.trim().length > 0 && title.length <= 120 && status in [active, done, archived]' },
      { id: 'export-checksum', rule: 'Export adds schemaVersion and checksum; import verifies both before replacing anything and keeps the prior data as a backup.', formula: 'checksum = hash(JSON.stringify(dataWithoutChecksum)); replace only when schemaVersion matches and checksum equals.' },
    ],
    content: {
      model: 'One local AppData document with items, collections, tags, saved views and settings. No server content.',
      seed: ['No sample rows ship. The empty state explains the first action in one sentence.'],
      authoring: 'Data is created in the app or imported as JSON. Import validates schema and checksum.',
      correctness: 'Every saved item is user data; no invented statistics or fake progress exists.',
    },
    stack: { runtime: 'Browser static site: Node 22 LTS for tooling, no backend', choices: stackChoices, commands, rejected: ['Next.js server rendering for version one', 'remote database before sync is requested', 'UI kit default'] },
    files,
    dataStorage: 'Save after every meaningful action to IndexedDB through src/lib/data.ts. Export downloads one JSON file with schema version and checksum. Import validates before replacing, keeps a backup of the prior save and reports plainly what changed. Corrupted save keeps a backup copy and offers import or fresh start.',
    interfaces: ['src/lib/data.ts: loadData, saveData, exportData, importData', 'src/lib/validate.ts: validateItem(input), validateImport(json)', 'src/lib/search.ts: filterAndSort(items, query, tag, sortKey)'],
    accessibility: ['Every action is a real DOM control in logical focus order with a visible focus ring.', 'An aria-live="polite" region announces saves, errors and list changes.', 'Error states use text plus icon plus color, never color alone. Text scales to 150 percent at 375px. Touch targets at least 48px. Motion respects reduced motion.'],
    performance: ['First screen under 2 seconds on a mid-tier phone connection, no layout shift when saving, bundle under 400 KB gzipped, list renders 500 items without visible lag.'],
    edgeCases,
    acceptance,
    buildSlices: checkpoints,
    risks: ['The domain pack for this idea is not shipped yet, so domain-specific systems come only from the answers as labelled assumptions.', 'Imported data can be malformed; validation and backup are required before replacement.'],
    assumptions: ['Domain fallback: generic-web-app pack used because this idea does not match a shipped pilot pack. No domain specificity claimed.', 'Working title is derived from the idea and is editable in readback.', 'Data is saved on this device in version one unless the answers name a backend.'],
    antiSlop: ['One focal point per screen, no filler copy, no placeholder rows, no invented numbers or fake progress.', 'Tokens are law: exact hex, named fonts, spacing and radius. No generic gradients, glassmorphism, glow, emoji icons or default SaaS cards.', 'Every screen has empty, loading, error and success states. Screenshot at 1440 and 375.'],
    roles: ['frontend engineer', 'product designer', 'accessible web engineer'],
    scopeCap: [`Five screens on one shell, four systems, six entities, one local data document, ${ctx.timebox} scope. Later: accounts, sync, multiplayer, payments, native apps.`],
  };

  const draftNodes: NodeDraft[] = [
    { id: 'system.data-store', kind: 'system', label: 'Local data store', value: 'Load, validate, save and migrate the local document with schemaVersion; every write saves after the action.', source: 'domain-pack', packRule: 'generic-web-app:data-store', affects: ['data', 'screens.home'], echo: false },
    { id: 'system.search-filter', kind: 'system', label: 'Search, filter and sort', value: 'Text and tag filter with sort by title or updatedAt and deterministic tie-break by id.', source: 'domain-pack', packRule: 'generic-web-app:search-sort', affects: ['screens.list'], echo: false },
    { id: 'system.validation', kind: 'system', label: 'Validation and recovery', value: 'Inline validation with plain messages; imported JSON validated before replace; corrupted data kept under a backup key.', source: 'domain-pack', packRule: 'generic-web-app:validation', affects: ['screens.form', 'tests'], echo: false },
    { id: 'system.export-import', kind: 'system', label: 'Export and import', value: 'One JSON file with schema version and checksum; import validates and backs up before replacing.', source: 'domain-pack', packRule: 'generic-web-app:export-import', affects: ['screens.settings'], echo: false },
    { id: 'algorithm.search-sort', kind: 'algorithm', label: 'Deterministic search and sort', value: 'Case-insensitive filter on title, notes and tags; sort by chosen key with id tie-break.', source: 'domain-pack', packRule: 'generic-web-app:search-sort', affects: ['tests'], echo: false },
    { id: 'algorithm.validation', kind: 'algorithm', label: 'Item validation rule', value: 'Title required, max 120 chars; status enum; tags trimmed and lowercase; invalid forms never save.', source: 'domain-pack', packRule: 'generic-web-app:validation', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.export-checksum', kind: 'algorithm', label: 'Export checksum rule', value: 'Export includes schemaVersion and checksum; import verifies both and keeps a backup before replacement.', source: 'domain-pack', packRule: 'generic-web-app:export-import', affects: ['acceptance'], echo: false },
    { id: 'entity.app-data', kind: 'entity', label: 'AppData entity', value: 'AppData { schemaVersion, items, collections, tags, views, settings } is the single stored document.', source: 'domain-pack', packRule: 'generic-web-app:entities', affects: ['data'], echo: false },
    { id: 'entity.item', kind: 'entity', label: 'Item entity', value: 'Item { id, title, notes, status, tags, createdAt, updatedAt } with unique id and required title.', source: 'domain-pack', packRule: 'generic-web-app:entities', affects: ['screens.detail', 'screens.form'], echo: false },
    { id: 'constraint.local-first', kind: 'constraint', label: 'Local-first data', value: 'Version one saves on this device in IndexedDB with export/import; no accounts unless the answers ask for them.', source: 'domain-pack', packRule: 'generic-web-app:local-first', affects: ['stack', 'scope'], echo: false },
    { id: 'constraint.no-placeholder-data', kind: 'constraint', label: 'No placeholder rows', value: 'Empty state explains the first action; no sample rows, fake metrics or placeholder copy ship.', source: 'domain-pack', packRule: 'generic-web-app:no-placeholder', affects: ['screens.home', 'tests'], echo: false },
    { id: 'constraint.timebox-scope', kind: 'constraint', label: `Timebox scope (${ctx.timebox})`, value: `Five screens, four systems, one item type, local save. Later: accounts, sync, multiplayer, payments, native apps.`, source: 'domain-pack', packRule: 'generic-web-app:scope', evidence: evidenceFor(ctx.signals, 'timebox:'), affects: ['scope', 'acceptance'], echo: false },
    ...screens.map<NodeDraft>((screen) => ({ id: `screen.${screen.id}`, kind: 'screen' as const, label: `Screen: ${screen.name}`, value: `${screen.purpose} Primary action: ${screen.primaryAction} States: ${screen.states.join(', ')}.`, source: 'domain-pack' as const, packRule: 'generic-web-app:screens', affects: ['screens', 'acceptance'], echo: false })),
    ...edgeCases.map<NodeDraft>((edge, index) => ({ id: `edge.${edge.id}`, kind: 'requirement' as const, label: `Edge case: ${edge.title}`, value: `${edge.detail} Test: ${edge.test}`, source: 'domain-pack' as const, packRule: `generic-web-app:edge-${index + 1}`, affects: ['acceptance', 'tests'], echo: false })),
    { id: 'checkpoint.sequence', kind: 'requirement', label: 'Four build checkpoints with verify commands', value: checkpoints.map((cp) => `${cp.name}: ${cp.verify}`).join(' | '), source: 'domain-pack', packRule: 'generic-web-app:checkpoints', affects: ['checkpoints'], echo: false },
    { id: 'assumption.domain-fallback', kind: 'assumption', label: 'Generic domain fallback (no domain specificity claimed)', value: 'No shipped pilot domain pack matched this idea, so generic-web-app supplies the structure. No domain specificity claimed: domain specifics come only from the answers as labelled assumptions.', source: 'default', packRule: 'generic-web-app:fallback', confidence: 'low', affects: ['scope', 'assumptions'], echo: false },
    { id: 'assumption.shape', kind: 'assumption', label: 'Product shape inferred from answers', value: 'Product shape inferred as a small web app; editable in readback. No domain specificity claimed.', source: 'default', packRule: 'generic-web-app:fallback', confidence: 'low', affects: ['scope'], echo: false },
  ];

  return {
    architecture,
    draftNodes: draftNodes.map((draft) => {
      const created = node(draft);
      if (draft.id.startsWith('assumption.')) {
        created.status = 'assumption';
      }
      return created;
    }),
  };
}

export { genericScreens as screens };

/**
 * Non-software redirect plan. A brief that is not a software idea gets this redirect block:
 * no fake app, no invented screens, no invented users. It offers a real-world plan and
 * checklist, and lists a small software companion only as an option the user must choose.
 */
export function redirectPlan(ctx: PackContext, idea: string): { architecture: ArchitectureGraph; draftNodes: DecisionNode[] } {
  const noun = titleCase(idea.split(/\s+/).slice(0, 5).join(' ')) || 'Project';
  const name = ctx.workingTitle || noun;
  const redirect = [
    'This is not a software idea. Vortex will not pretend to build an app for it.',
    'Redirect: use a real-world plan and checklist for the thing itself. Do not generate app screens, fake data, accounts or invented users.',
    'Option A (default): a written plan with budget, checklist, timeline, roles and risks for the real-world activity.',
    'Option B (only if the person asks): a small software companion, such as a simple checklist or sign-up sheet, planned later under a fresh brief.',
    'No domain specificity claimed: no domain pack covers this activity, so every line comes from the answers as a labelled assumption.',
  ];
  const screens: ScreenSpec[] = [];
  const entities: EntitySpec[] = [
    { name: 'PlanTask', fields: [{ name: 'title', type: 'string', rules: ['max 100 chars'] }, { name: 'owner', type: 'string', rules: ['one person'] }, { name: 'done', type: 'boolean', rules: ['default false'] }], relationships: ['part of the written plan, not a database table'] },
    { name: 'BudgetLine', fields: [{ name: 'label', type: 'string', rules: ['required'] }, { name: 'amount', type: 'number', rules: ['min 0'] }, { name: 'note', type: 'string', rules: ['optional'] }], relationships: ['part of the written plan, not a database table'] },
    { name: 'Contact', fields: [{ name: 'name', type: 'string', rules: ['required'] }, { name: 'role', type: 'string', rules: ['helper, venue, guest'] }, { name: 'note', type: 'string', rules: ['optional'] }], relationships: ['someone to call, never a user account'] },
    { name: 'Risk', fields: [{ name: 'risk', type: 'string', rules: ['required'] }, { name: 'mitigation', type: 'string', rules: ['required'] }], relationships: ['one line in the plan'] },
  ];
  const architecture: ArchitectureGraph = {
    productName: name,
    titleProvenance: 'working-title',
    titleSlug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `${name}: this is not a software idea. Vortex redirects it to a real-world plan and checklist and does not generate a fake app. No domain specificity claimed.`,
    problem: 'The person described a real-world activity or place, not a software product. Building an app here would invent screens and systems the person never asked for.',
    usersPrimary: ctx.answers.some((a) => a.id === 'who' && a.text) ? ctx.answers.find((a) => a.id === 'who')!.text : 'you and the people helping you run this',
    usersSecondary: 'Nobody else yet: no accounts, no public app and no invented audience.',
    corePromise: 'Get one honest plan and checklist for the real-world activity, with a clear next action, and no fake software product.',
    coreLoop: ['State the real-world goal in one line', 'List the tasks, owners and dates on paper', 'List budget lines and risks', 'Do the first task', 'Review what worked and adjust'],
    scope: {
      v1: ['A redirect block that names this as a non-software idea', 'A written plan with goal, checklist, budget lines, contacts and risks', 'One clear first action for this week', 'No app screens, no accounts, no fake data'],
      later: ['a small software companion only if the person asks for one in a fresh brief'],
      never: ['fake app screens', 'invented users or fake statistics', 'invented domain specificity', 'pretending an unshipped domain pack exists'],
    },
    journeys: [
      { id: 'redirect', steps: ['Read the redirect block', 'Pick Option A (plan) or ask for Option B (companion) in a fresh brief', 'Use the checklist for the real-world activity'], failure: 'If the person actually wants software, ask one clarifying question and compile a fresh app brief.' },
      { id: 'first-week', steps: ['Open the plan', 'Pick the first task and owner', 'Set the date', 'Mark it done and pick the next'], failure: 'No task depends on a fake app or a login.' },
    ],
    screens,
    systems: [],
    entities,
    stateMachines: [],
    algorithms: [
      { id: 'redirect-check', rule: 'The redirect block appears before any plan content; no section may claim an app shell, app screens or a software stack for a non-software idea.', formula: 'isSoftware = false; screens.length = 0; systems.length = 0; redirect.length >= 5' },
      { id: 'first-action', rule: 'Pick the first checklist task as the one with the nearest date and no unmet dependency; ties break by list order.', formula: 'firstAction = minBy(tasks.filter(t => t.dependsOn.every(done)), date) ?? tasks[0]' },
    ],
    content: {
      model: 'A written real-world plan: goal, checklist tasks, budget lines, contacts, risks and one first action. It is not an app database and creates no accounts.',
      seed: ['No sample app content. The plan starts from the person\'s own idea as a labelled assumption.'],
      authoring: 'The person edits the plan directly; Vortex writes no files for a non-software idea until the person chooses a next step.',
      correctness: 'No fake specificity: every line is either the person\'s own words as a labelled assumption or a generic planning prompt such as "add a budget line".',
    },
    stack: { runtime: 'No software stack for a non-software idea. No app is built.', choices: [], commands: [], rejected: ['No web app, no static site, no database, no framework for this brief'] },
    files: [],
    dataStorage: 'No data is stored because no app is built. The plan can be copied or downloaded as plain text by the person.',
    interfaces: [],
    accessibility: ['Any plan document uses plain language, real headings and readable contrast; no text inside images.'],
    performance: [],
    edgeCases: [
      { id: 'wants-software-after-all', title: 'The person actually wanted software', detail: 'Ask one clarifying question and compile a fresh brief with the real software intent; never force an app into this redirect.', test: 'A brief with a software noun does not classify as non-software.' },
      { id: 'no-idea-detail', title: 'Vague non-software idea', detail: 'List the unknowns as questions on the plan instead of inventing details.', test: 'Blank answers leave assumptions labelled and questions listed.' },
      { id: 'mixed-brief', title: 'Mixed brief with an app word', detail: 'If the brief names an app, website, tool or system, it is a software brief and goes to the generic or pilot pack, not this redirect.', test: 'A brief containing "app" is never shape non-software.' },
      { id: 'no-fake-users', title: 'No invented audience', detail: 'The plan never claims users, customers, reviews or statistics that the person did not give.', test: 'Prompt and INFERENCE.json contain no invented numbers or users.' },
    ],
    acceptance: [
      { id: 'a1', check: 'The brief is classified as non-software and the output contains a redirect block.', command: 'npm test', expected: 'Classification shape is non-software and prompt contains "Redirect:" and "not a software idea".', automated: true, nodes: ['redirect.non-software'] },
      { id: 'a2', check: 'No app screens, systems or fake entities are generated; screens and systems stay empty.', command: 'npm test', expected: 'architecture.screens.length === 0 and architecture.systems.length === 0.', automated: true, nodes: ['constraint.no-fake-app'] },
      { id: 'a3', check: 'The generic fallback label says "no domain specificity claimed" in the prompt and in INFERENCE.json.', command: 'npm test', expected: 'Both outputs contain the exact phrase.', automated: true, nodes: ['redirect.no-specificity'] },
      { id: 'a4', check: 'The prompt never claims an app shell, multiple app screens, an account or a login.', command: 'npm test', expected: 'Prompt has no app-shell claim and no invented user or revenue numbers.', automated: true, nodes: ['constraint.no-fake-app'] },
      { id: 'a5', check: 'Option A is a real-world plan and Option B is a software companion the person must ask for.', command: 'npm test', expected: 'Redirect lists Option A and Option B with Option B conditional.', automated: true, nodes: ['redirect.options'] },
      { id: 'a6', check: 'A brief with a software noun is never classified as non-software.', command: 'npm test', expected: 'Held-out software briefs never get shape non-software.', automated: true, nodes: ['algorithm.redirect-check'] },
      { id: 'a7', check: 'Every non-software line has a labelled source; nothing is presented as user intent without a quote.', command: 'npm test', expected: 'Provenance audit on the redirect graph returns no problems.', automated: true, nodes: ['redirect.non-software'] },
      { id: 'a8', check: 'The redirect graph passes its own lint gates with no fake-app failures.', command: 'npm test', expected: 'lintCompiled passes for the redirect fixture.', automated: true, nodes: ['redirect.non-software'] },
    ],
    buildSlices: [
      { id: 'cp1', name: 'Checkpoint 1, redirect and plan', goal: 'Redirect block, real-world plan fields and first action; no fake app.', files: ['docs/plan.md'], detail: 'No screens, no systems, no stack. Plan has goal, checklist, budget, contacts, risks.', verify: 'npm test', expected: 'Redirect fixture passes all gates.' },
    ],
    risks: ['The person may have meant a software tool; one clarifying question resolves that before any redirect is accepted.', 'A real-world plan is generic by design: no domain pack claims specificity for it.'],
    assumptions: ['Non-software redirect chosen because the brief has a real-world activity and no software noun.', 'No domain specificity claimed; the plan stays a labelled assumption until the person edits it.'],
    antiSlop: ['No fake app, no invented screens, no fake users, fake reviews or fake statistics.', 'No jargon and no invented domain rules; the plan uses plain words and the person\'s own goal.'],
    roles: ['practical planner'],
    scopeCap: ['One redirect block, one short written plan, zero app screens, zero systems, zero invented data.'],
    redirect,
  };

  const draftNodes: NodeDraft[] = [
    { id: 'redirect.non-software', kind: 'constraint', label: 'Non-software redirect', value: 'This is not a software idea. Redirect to a real-world plan and checklist; do not build an app.', source: 'domain-pack', packRule: 'generic-web-app:redirect', affects: ['scope', 'screens'], echo: false },
    { id: 'redirect.options', kind: 'requirement', label: 'Redirect options', value: 'Option A: written plan and checklist. Option B: a small software companion only if the person asks in a fresh brief.', source: 'domain-pack', packRule: 'generic-web-app:redirect', affects: ['scope'], echo: false },
    { id: 'redirect.no-specificity', kind: 'assumption', label: 'No domain specificity claimed', value: 'No domain pack covers this activity; every line is a labelled assumption. No domain specificity claimed.', source: 'default', packRule: 'generic-web-app:redirect', confidence: 'low', affects: ['assumptions'], status: 'assumption', echo: false },
    { id: 'constraint.no-fake-app', kind: 'constraint', label: 'No fake app', value: 'Zero app screens, zero app systems, no accounts, no fake data or invented users for a non-software idea.', source: 'domain-pack', packRule: 'generic-web-app:redirect', affects: ['tests', 'anti-slop'], echo: false },
    { id: 'algorithm.redirect-check', kind: 'algorithm', label: 'Redirect check rule', value: 'Non-software only when the brief has no software noun; screens and systems stay empty; redirect block comes first.', source: 'domain-pack', packRule: 'generic-web-app:redirect', affects: ['tests'], echo: false },
    { id: 'algorithm.first-action', kind: 'algorithm', label: 'First action rule', value: 'Pick the nearest undated task with no unmet dependency; ties break by list order.', source: 'domain-pack', packRule: 'generic-web-app:redirect', affects: ['tests'], echo: false },
    ...architecture.edgeCases.map<NodeDraft>((edge) => ({ id: `edge.${edge.id}`, kind: 'requirement' as const, label: `Edge case: ${edge.title}`, value: `${edge.detail} Test: ${edge.test}`, source: 'domain-pack' as const, packRule: 'generic-web-app:redirect', affects: ['acceptance', 'tests'], echo: false })),
  ];

  return { architecture, draftNodes: draftNodes.map((draft) => node(draft)) };
}
