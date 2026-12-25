import { BUILD_PACES } from '../content/questions';
import type { Answers, BackendOption, DagNode } from '../types';
import type { EntityDef, ScreenDef, SpecGap } from './spec';

export interface ArchitectureInput {
  answers: Answers;
  mustHaves: string[];
  objects: string;
  entities: EntityDef[];
  screensFinal: ScreenDef[];
  gap: SpecGap;
}

const SERVER_REASONS: Record<string, string> = {
  'sign-in': 'accounts',
  payments: 'payments',
  email: 'email updates',
  share: 'share links',
  admin: 'an admin view',
};

export interface ArchitecturePlan {
  serverNeeded: boolean;
  reasonWords: string[];
  chosen: BackendOption;
  other: BackendOption;
  files: string[];
  buildOrder: DagNode[];
  outOfScope: string[];
  openItems: string[];
  paceLine: string;
  animationLine: string;
}

/** Turns a screen name into a PascalCase file name: "Sign in" -> "SignIn". */
export function fileBase(name: string): string {
  const words = name
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const joined = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
  return joined || 'Screen';
}

/** Plans a small, boring first build from the answers. Local rules only. */
export function planArchitecture(spec: ArchitectureInput): ArchitecturePlan {
  const answers = spec.answers;
  const reasonIds = spec.mustHaves.filter((id) => SERVER_REASONS[id]);
  const reasonWords = reasonIds.map((id) => SERVER_REASONS[id]);
  const serverNeeded = reasonIds.length > 0;

  const onDevice: BackendOption = {
    id: 'on-device',
    name: 'On this device',
    summary: 'Records live in this browser (localStorage). No server, no account, no monthly cost.',
    speed: 'Instant',
    cost: 'Free',
    lockIn: 'Low. Data can move to a server later.',
    recommended: !serverNeeded,
    reason: serverNeeded
      ? `Not enough on its own: ${reasonWords.join(', ')} need a server.`
      : 'Nothing in your must-haves needs a server.',
  };
  const hosted: BackendOption = {
    id: 'hosted',
    name: 'One small server and hosted database',
    summary: 'One API server and one hosted database. The browser never stores card details.',
    speed: 'Fast enough for a first build',
    cost: 'Free tier, then a small monthly cost',
    lockIn: 'Medium. One host to swap later.',
    recommended: serverNeeded,
    reason: serverNeeded
      ? `Needed for ${reasonWords.join(', ')}.`
      : 'Only add this when your must-haves need a shared record.',
  };
  const chosen = serverNeeded ? hosted : onDevice;
  const other = serverNeeded ? onDevice : hosted;

  const appFiles = [
    'package.json',
    'tsconfig.json',
    'vite.config.ts',
    'eslint.config.js',
    'index.html',
    'src/main.tsx',
    'src/App.tsx',
    'src/styles/index.css',
  ];
  const screenFiles = spec.screensFinal.map((screen) => `src/screens/${fileBase(screen.name)}.tsx`);
  const dataFiles = serverNeeded
    ? ['server/index.ts', 'server/db.ts', `server/routes/${spec.objects}.ts`, `src/data/${spec.objects}.ts`]
    : [`src/data/${spec.objects}.ts`];
  const testFile = `tests/${spec.objects}.test.ts`;
  const files = [...appFiles, ...dataFiles, ...screenFiles, testFile];

  const screenOrder = spec.screensFinal.map((screen) => screen.name).join(' → ');
  const stored = spec.entities.length > 0 ? spec.entities.map((entity) => entity.thing).join(', ') : 'what people save';
  const dataSummary =
    spec.entities.length === 0
      ? serverNeeded
        ? 'Create the API server, the routes and the database tables. The data table has no rows yet: fill it in before coding this step.'
        : `Create one local store for ${spec.objects}. The data table has no rows yet: fill it in before coding this step. Nothing leaves the browser.`
      : serverNeeded
        ? `Create the API server, the routes and the database tables for each row in the data table (${stored}).`
        : `Create one local store for ${spec.objects} with one record for each row in the data table. Nothing leaves the browser.`;

  const buildOrder: DagNode[] = [
    {
      id: 'shell',
      title: 'Set up the app shell',
      owner: 'architect',
      after: [],
      files: appFiles,
      summary:
        'Install the packages, add the `dev`, `typecheck`, `lint`, `build` and `test` scripts, load the fonts and the colour tokens from Design direction, and render an empty app shell that fits 1440px and 375px.',
    },
    {
      id: 'data',
      title: 'Build the data store',
      owner: 'architect',
      after: ['shell'],
      files: dataFiles,
      summary: dataSummary,
    },
    {
      id: 'screens',
      title: 'Build the screens in order',
      owner: 'architect',
      after: ['data'],
      files: screenFiles,
      summary: `Build ${screenOrder}. Use only the words and states from Words and states, and check 1440px and 375px in light and dark.`,
    },
    {
      id: 'checks',
      title: 'Wire the checks',
      owner: 'critic',
      after: ['screens'],
      files: [testFile],
      summary:
        'Turn each item under Checks before launch into one test or one manual check. Run them in this order: types, lint, build, tests, browser, then a read-only design check.',
    },
  ];

  const outOfScope = ['Anything not listed under Must-haves. Extras wait for a later version.'];
  if (answers.build.pace === 'fast') outOfScope.push('A second Critic pass. Fast pace stays on one pass.');
  if (answers.build.animations) {
    outOfScope.push('Large or looping animations. Extra animation polish stays small and under 300ms.');
  } else {
    outOfScope.push('Extra animation polish. Motion stays only where it helps someone understand the screen.');
  }

  const openItems: string[] = [];
  if (serverNeeded) {
    openItems.push(
      'NEEDS OWNER: pick a host for the API server and the database before accounts, payments or email go live.',
    );
  }
  if (spec.gap.active) {
    openItems.push(`NEEDS OWNER: plan the first build of ${spec.gap.addedLabel} before coding those screens.`);
  }

  const pace = BUILD_PACES.find((item) => item.id === answers.build.pace) ?? BUILD_PACES[1];
  const animationLine = answers.build.animations
    ? 'On. Add a small amount of motion polish beyond what the look needs. Keep every animation under 300ms and respect reduced motion.'
    : 'Off. Use motion only where it helps someone understand the screen. Respect reduced motion.';

  return {
    serverNeeded,
    reasonWords,
    chosen,
    other,
    files,
    buildOrder,
    outOfScope,
    openItems,
    paceLine: `${pace.label}. ${pace.line}`,
    animationLine,
  };
}
