import { describe, expect, it } from 'vitest';
import { BUILD_PACES, HOUSE_RULES, HOUSE_RULE_SOURCE } from '../src/content/questions';
import { fileBase } from '../src/engine/architecture';
import { workerFor } from '../src/engine/prompts';
import {
  SLOP_WORDS,
  buildSpec,
  countWords,
  customId,
  specContents,
  type SpecBuild,
} from '../src/engine/spec';
import type { Answers } from '../src/types';

const ALL_RULES = HOUSE_RULES.map((rule) => rule.id);

const base: Answers = {
  name: 'Chair & Comb',
  look: 'quiet-paper',
  purpose:
    'A booking page for a barber with one chair so clients can book a cut without texting back and forth.',
  audience: 'A barber with one chair who takes bookings by text message.',
  mustHaves: ['sign-in', 'phone', 'payments', 'email'],
  mustNots: ['no-ads', 'no-filler'],
  done: 'a client books and pays for a cut from their phone in under two minutes, and the barber sees it on one screen.',
  rules: ALL_RULES,
  clarify: {},
  build: { pace: 'balanced', animations: false },
};

const CASES: Array<{ label: string; answers: Answers }> = [
  {
    label: 'hosted build with a gap and a custom must-have',
    answers: { ...base, mustHaves: [...base.mustHaves, customId('Text reminders', [])] },
  },
  {
    label: 'on-device build with every must-have covered',
    answers: { ...base, mustHaves: ['phone', 'saves', 'search', 'upload', 'offline'] },
  },
  {
    label: 'custom must-have only',
    answers: { ...base, mustHaves: [customId('Text reminders', [])], mustNots: [] },
  },
  {
    label: 'hosted admin only, no stored rows yet',
    answers: { ...base, mustHaves: ['admin'] },
  },
  {
    label: 'two custom must-haves',
    answers: { ...base, mustHaves: [customId('Text reminders', []), customId('Loyalty stamps', [])] },
  },
  {
    label: 'no house rules and no never list',
    answers: { ...base, rules: [], mustNots: [] },
  },
  {
    label: 'fast pace with extra animations',
    answers: { ...base, build: { pace: 'fast', animations: true } },
  },
  {
    label: 'careful pace on another reference',
    answers: { ...base, look: 'night-instrument', build: { pace: 'careful', animations: false } },
  },
];

/** Checks one exported file as a coding tool would read it: structure, links and open items. */
function validate(label: string, spec: SpecBuild): void {
  const md = spec.finalMarkdown;
  const tag = (message: string) => `${label}: ${message}`;

  // Title, date and the local-rules statement.
  expect(md.startsWith(`# ${spec.name} — Product Spec\n`), tag('title')).toBe(true);
  expect(md).toContain('Made with Vortex on 24 December 2026 from plain-English answers. Written by local rules, not a model.');
  expect(md.endsWith('\n')).toBe(true);
  expect(md.endsWith('\n\n')).toBe(false);
  expect(md, tag('no triple blank lines')).not.toMatch(/\n{3,}/);
  expect(spec.finalWords).toBe(countWords(md));

  // 16 sections in fixed order, each with real content.
  const rows = specContents(md);
  expect(rows, tag('section count')).toHaveLength(16);
  expect(rows.map((row) => row.title)).toEqual([
    'How to use this file',
    'The short version',
    'What it is for',
    'Who it is for',
    'Must-haves',
    'What it must never do',
    'Done looks like',
    'Build options',
    'Quick answers',
    'Design references',
    `Design direction — ${spec.reference.name}`,
    'Architecture for the first build',
    'Words and states',
    'Conflicts settled',
    'Checks before launch',
    'House rules',
  ]);
  rows.forEach((row) => expect(row.words, tag(`${row.title} has words`)).toBeGreaterThan(0));
  expect(md.match(/^# /gm), tag('one H1')).toHaveLength(1);
  expect(md.match(/^## /gm), tag('sixteen H2')).toHaveLength(16);
  expect(md.match(/^### /gm)?.length ?? 0).toBeGreaterThanOrEqual(8);
  const howTo = md.slice(0, md.indexOf('\n## The short version'));
  for (const title of ['Architecture for the first build', 'Design direction', 'Checks before launch']) {
    expect(howTo, tag(`how-to points at ${title}`)).toContain(`"${title}"`);
  }

  // Code fences: four markers (two blocks), all closed, rest of the file has no template leftovers.
  const lines = md.split('\n');
  const fenceIdx = lines.map((line, i) => (line.startsWith('```') ? i : -1)).filter((i) => i >= 0);
  expect(fenceIdx.length, tag('two code fences')).toBe(4);
  for (let i = 0; i < fenceIdx.length; i += 2) {
    expect(lines[fenceIdx[i]], tag('fence opens as text')).toBe('```text');
    expect(lines[fenceIdx[i + 1]], tag('fence closes')).toBe('```');
  }
  const outside: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const inFence = fenceIdx.some((f, k) => k % 2 === 0 && i > f && i < fenceIdx[k + 1]);
    if (!inFence) outside.push(lines[i]);
  }
  const outsideText = outside.join('\n');
  expect(outsideText, tag('no empty values')).not.toMatch(/undefined|NaN|\[object Object\]/);
  expect(outsideText, tag('no double period')).not.toContain('..');
  expect(outsideText, tag('no placeholders')).not.toMatch(/TODO|TBD|FIXME|Lorem ipsum/);
  expect(outsideText, tag('no template braces')).not.toMatch(/[{}]/);
  expect(outsideText.replace(/- \[ \] /g, ''), tag('no stray brackets')).not.toMatch(/[[\]]/);
  expect(md, tag('no machine paths')).not.toMatch(/\/workspace|\/tmp\/|file:\/\//);
  for (const line of lines) expect(line, tag('no trailing spaces')).toBe(line.trimEnd());

  // Files list and the four build steps.
  const filesBlock = lines.slice(fenceIdx[0] + 1, fenceIdx[1]);
  expect(filesBlock, tag('files list matches plan')).toEqual(spec.architecture.files);
  expect(new Set(filesBlock).size, tag('files list is unique')).toBe(filesBlock.length);
  expect(filesBlock.every((file) => /^[A-Za-z0-9_./-]+$/.test(file)), tag('plain relative paths')).toBe(true);
  const scaffold = ['package.json', 'tsconfig.json', 'vite.config.ts', 'eslint.config.js'];
  scaffold.forEach((file) => expect(filesBlock, tag(`scaffold ${file}`)).toContain(file));

  const archSection = spec.sections.find((section) => section.id === 'architecture')?.markdown ?? '';
  const buildStart = lines.findIndex((line) => line === '### Build order');
  const buildEnd = lines.indexOf('### Out of scope for the first build');
  expect(buildStart, tag('build order heading')).toBeGreaterThan(-1);
  expect(buildEnd, tag('out of scope heading')).toBeGreaterThan(buildStart);
  const buildLines = lines.slice(buildStart + 1, buildEnd).filter((line) => line !== '');
  expect(buildLines, tag('four steps with files lines')).toHaveLength(8);

  const stepPattern = /^(\d)\. \*\*(.+)\*\* — owner: ([^;]+); after: ([^.]+)\. (.+)$/;
  const steps: Array<{ title: string; owner: string; after: string[]; files: string[] }> = [];
  for (let i = 0; i < buildLines.length; i += 2) {
    const match = buildLines[i].match(stepPattern);
    expect(match, tag(`step line ${buildLines[i]}`)).not.toBeNull();
    const [, number, title, owner, afterRaw, summary] = match as RegExpMatchArray;
    expect(Number(number), tag('step number')).toBe(i / 2 + 1);
    expect(summary.length, tag(`${title} has a summary`)).toBeGreaterThan(20);
    const filesMatch = buildLines[i + 1].match(/^ {3}Files: (.+)\.$/);
    expect(filesMatch, tag(`files line ${buildLines[i + 1]}`)).not.toBeNull();
    const stepFiles = [...(filesMatch as RegExpMatchArray)[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    expect(stepFiles.length, tag(`${title} lists files`)).toBeGreaterThan(0);
    const after = afterRaw === 'none' ? [] : afterRaw.split(', ');
    after.forEach((titleAfter) => {
      expect(steps.map((step) => step.title), tag(`${title} after ${titleAfter}`)).toContain(titleAfter);
    });
    steps.push({ title, owner, after, files: stepFiles });
  }
  expect(steps.map((step) => step.title)).toEqual(spec.architecture.buildOrder.map((node) => node.title));
  expect(steps.map((step) => step.owner)).toEqual(
    spec.architecture.buildOrder.map((node) => workerFor(node.owner).name),
  );
  expect(steps.map((step) => step.after)).toEqual(
    spec.architecture.buildOrder.map((node) =>
      node.after.map((id) => spec.architecture.buildOrder.find((item) => item.id === id)?.title ?? id),
    ),
  );
  steps.flatMap((step) => step.files).forEach((file) => expect(filesBlock, tag(`${file} in files list`)).toContain(file));
  expect(new Set(steps.flatMap((step) => step.files)), tag('every file has a step')).toEqual(new Set(filesBlock));
  scaffold.forEach((file) => expect(steps[0].files, tag(`step 1 creates ${file}`)).toContain(file));

  // Every check command in Checks before launch is defined by the scaffold the spec asks for.
  ['dev', 'typecheck', 'lint', 'build', 'test'].forEach((script) =>
    expect(md, tag(`script ${script} defined`)).toContain(`\`${script}\` (`),
  );
  expect(md, tag('scaffold line')).toContain(
    '- Scaffold: `package.json` with scripts `dev` (`vite`), `typecheck` (`tsc --noEmit`), `lint` (`eslint .`), `build` (`tsc --noEmit && vite build`) and `test` (`vitest run`); `tsconfig.json`; `vite.config.ts` with the React plugin; `eslint.config.js` (flat config with TypeScript, React hooks and browser globals).',
  );
  expect(md, tag('packages line')).toContain(
    '- Packages: `react`, `react-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals`.',
  );
  expect(md, tag('eslint config file in scaffold')).toContain('`eslint.config.js`');

  // Screens and flow match the plan, and every screen has a file.
  expect(archSection, tag('flow intro')).toContain('First visit to done:\n\n');
  const flowBlock = archSection.split('First visit to done:\n\n')[1].split('\n\nScreens:')[0];
  const screenBlock = archSection.split('\n\nScreens:\n')[1].split('\n\n### Files to create')[0];
  const flowNames = [...flowBlock.matchAll(/^\d+\. \*\*(.+)\*\* — .+$/gm)].map((m) => m[1]);
  const screenNames = [...screenBlock.matchAll(/^- \*\*(.+)\*\*: .+$/gm)].map((m) => m[1]);
  expect(flowNames, tag('flow names')).toEqual(spec.screensFinal.map((screen) => screen.name));
  expect(screenNames, tag('screen names')).toEqual(spec.screensFinal.map((screen) => screen.name));
  const screenFiles = spec.screensFinal.map((screen) => `src/screens/${fileBase(screen.name)}.tsx`);
  screenFiles.forEach((file) => expect(filesBlock, tag(`screen file ${file}`)).toContain(file));
  expect(steps.find((step) => step.title === 'Build the screens in order')?.files).toEqual(screenFiles);
  spec.screensFinal.forEach((screen) => {
    expect(screenBlock, tag(`${screen.name} says what it does`)).toContain(`- **${screen.name}**: ${screen.elements}.`);
  });

  // Data table matches the entities, or says plainly that it has no rows yet.
  if (spec.entities.length === 0) {
    expect(archSection, tag('empty data table')).toContain(
      'No must-have names anything to store yet. Before building, list what a person creates, sees or sends.',
    );
    expect(steps.find((step) => step.title === 'Build the data store')?.files.join(' ')).toContain('.ts');
  } else {
    const tableLines = archSection.split('\n').filter((line) => line.startsWith('|'));
    expect(tableLines[0], tag('data table header')).toBe('| Thing | Fields | Needed for |');
    expect(tableLines[1], tag('data table rule')).toBe('|---|---|---|');
    expect(tableLines).toHaveLength(spec.entities.length + 2);
    spec.entities.forEach((entity) => expect(archSection).toContain(`| ${entity.thing} |`));
  }

  // Design direction and references carry the exact local pack values.
  const ref = spec.reference;
  Object.values(ref.palette).forEach((hex) => expect(md, tag(`palette ${hex}`)).toContain(hex));
  expect(md, tag('design heading')).toContain(`## Design direction — ${ref.name}`);
  expect(md, tag('type numbers')).toContain(`Headlines ${ref.type.displayPx}px`);
  expect(md, tag('body numbers')).toContain(`body ${ref.type.bodyPx}px`);
  expect(md, tag('shape numbers')).toContain(
    `${ref.shape.radius}px corners, ${ref.shape.base}px spacing base, buttons ${ref.shape.buttonHeight}px tall.`,
  );
  expect(md, tag('design rules heading')).toContain('### Design rules');
  expect(md, tag('accent rule')).toContain(
    '- Accent: use it for one thing per screen, such as the main link or the active step. Never add a seventh colour.',
  );
  expect(md, tag('contrast rule')).toContain('- Support light and dark from the first screen. Keep text at 4.5:1 or better on its background.');
  expect(md, tag('banned patterns')).toContain('- Never: ');
  ref.sources.forEach((source) => expect(md, tag(`source ${source.label}`)).toContain(source.url));
  expect(md, tag('no live search claim')).toContain('Live reference search was not run.');

  // Words and states.
  expect(md, tag('slop list')).toContain(`- Never use: ${SLOP_WORDS.join(', ')}.`);
  expect(md, tag('empty state')).toMatch(/- Empty: “No \w+ yet\. Use the main button to add the first one\.”/);
  expect(md, tag('error state')).toContain('- Error: “That did not go through. Check your details and try again.”');
  expect(md, tag('success state')).toContain('- Success: “Saved. You will see it on this screen.”');
  if (spec.mustHaves.includes('admin')) {
    expect(md, tag('delete state')).toContain('- Delete: “Delete this ');
  } else {
    expect(md, tag('no delete state')).not.toContain('- Delete: “');
  }

  // Build options and out of scope agree with the answers.
  const pace = BUILD_PACES.find((item) => item.id === spec.answers.build.pace) ?? BUILD_PACES[1];
  expect(md, tag('pace label')).toContain(`- Team pace: ${pace.label}. ${pace.line}`);
  expect(md, tag('animation option')).toContain(
    spec.answers.build.animations ? '- Extra animations: On.' : '- Extra animations: Off.',
  );
  const scope = archSection.split('### Out of scope for the first build\n\n')[1].split('\n\n### Brief each helper')[0];
  expect(scope, tag('scope point')).toContain('- Anything not listed under Must-haves.');
  if (spec.answers.build.animations) {
    expect(scope, tag('animation scope on')).toContain('Large or looping animations.');
    expect(scope, tag('animation scope on')).not.toContain('separate, optional pass');
  } else {
    expect(scope, tag('animation scope off')).toContain('Extra animation polish.');
  }
  if (spec.answers.build.pace === 'fast') expect(scope, tag('fast scope')).toContain('A second Critic pass.');

  // Helper brief keeps the bracketed fill-in format inside its fence only.
  const packet = lines.slice(fenceIdx[2] + 1, fenceIdx[3]).join('\n');
  expect(packet, tag('helper brief role')).toContain('ROLE: You are a subagent ([WORKER_ID]).');
  expect(packet, tag('helper brief receipt')).toContain('RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):');
  expect(() => JSON.parse(packet.slice(packet.indexOf('{'))), tag('receipt is valid JSON')).not.toThrow();
  // The exported brief points only at files this spec tells the reader to create or read.
  expect(packet, tag('helper brief inputs')).toContain(
    '- This spec file (sections: [exact headings])\n- Files named in your lease (paths: [exact files])',
  );
  expect(packet, tag('helper brief lease')).toContain(
    'LEASE (WRITE ACCESS): [exact paths or glob from "Files to create", e.g., src/screens/**]',
  );
  expect(packet, tag('helper brief has no vortex docs')).not.toContain('docs/ARCHITECT.md');
  expect(packet, tag('helper brief has no vortex contracts')).not.toContain('src/types/contracts.ts');
  expect(packet, tag('helper brief read-only inputs')).toContain('READ-ONLY INPUTS:\n- This spec file');

  // Checks before launch: six gates in order, every must-have, must-not and selected rule.
  const checks = spec.sections.find((section) => section.id === 'checks')?.markdown ?? '';
  const order = checks.match(/^Run these in order: (.+)$/m)?.[1] ?? '';
  const gates = [
    '`npm run typecheck`',
    '`npm run lint`',
    '`npm run build`',
    '`npm test`',
    'open the app in a browser at 1440px and 375px, in light and dark',
    'separate read-only checker does a design check',
  ];
  let cursor = -1;
  gates.forEach((gate, index) => {
    const at = order.indexOf(gate);
    expect(at, tag(`gate ${index + 1} present`)).toBeGreaterThan(-1);
    expect(at, tag(`gate ${index + 1} in order`)).toBeGreaterThan(cursor);
    cursor = at;
  });
  spec.mustHaveLabels.forEach((item) =>
    expect(checks, tag(`check for ${item}`)).toContain(`- [ ] Works without help: ${item}`),
  );
  spec.mustNotLabels.forEach((item) =>
    expect(checks, tag(`check for never ${item}`)).toContain(`- [ ] Holds true everywhere: ${item}`),
  );
  expect(checks, tag('done check')).toContain('- [ ] Done when: ');
  if (spec.openItems.length > 0) expect(checks, tag('open items listed')).not.toContain('Open items: none');

  // House rules block matches the selection.
  if (spec.ruleIds.length === 0) {
    expect(md, tag('no rules line')).toContain('No house rules were selected. Add your own before building.');
  } else {
    expect(md, tag('rule source')).toContain(HOUSE_RULE_SOURCE);
    HOUSE_RULES.filter((rule) => spec.ruleIds.includes(rule.id)).forEach((rule) => {
      expect(md, tag(`rule ${rule.id}`)).toContain(`- ${rule.title}: ${rule.line}`);
    });
    HOUSE_RULES.filter((rule) => !spec.ruleIds.includes(rule.id)).forEach((rule) => {
      expect(md, tag(`unselected rule ${rule.id}`)).not.toContain(`- ${rule.title}: ${rule.line}`);
    });
  }
  if (spec.ruleIds.includes('check-order')) {
    expect(checks, tag('check-order rule')).toContain(
      '- [ ] Run typecheck, lint, build, tests, a browser check, then a read-only design check, in that order.',
    );
  }

  // Open items: one list in Checks before launch that covers every unknown in the file.
  const openAt = checks.indexOf('\nOpen items:');
  expect(openAt, tag('open items block')).toBeGreaterThan(-1);
  const openBlock = checks.slice(openAt);
  expect(openBlock, tag('open items are not buried')).not.toContain('\n## ');
  spec.openItems.forEach((item) => expect(openBlock, tag(`open item ${item}`)).toContain(`\n- ${item}`));
  spec.architecture.openItems.forEach((item) => expect(spec.openItems, tag(`plan open item ${item}`)).toContain(item));
  if (spec.entities.length === 0) {
    expect(spec.openItems, tag('empty data open item')).toContain(
      `NEEDS OWNER: list what ${spec.name} must remember.`,
    );
  }
  spec.mustHaves
    .filter((id) => id.startsWith('custom:'))
    .forEach((id) => {
      const customLabel = id.slice('custom:'.length);
      expect(openBlock, tag(`custom open item ${customLabel}`)).toContain(
        `NEEDS OWNER: name and detail the screen for “${customLabel}”.`,
      );
      expect(openBlock, tag(`custom plan item ${customLabel}`)).toContain(`placeholder screen for “${customLabel}”`);
    });
  if (spec.openItems.length === 0) {
    expect(openBlock, tag('no open items copy')).toBe(
      '\nOpen items: none. Every line in this spec comes from your answers.',
    );
    expect(md, tag('no unknown markers')).not.toContain('NEEDS OWNER:');
  } else {
    const listed = openBlock
      .split('\n')
      .filter((line) => line.startsWith('- NEEDS OWNER:'))
      .map((line) => line.slice(2));
    expect(listed, tag('open items exact')).toEqual(spec.openItems);
  }
  // NEEDS OWNER only ever appears in a list item, a numbered step or the how-to rule.
  md.split('\n')
    .filter((line) => line.includes('NEEDS OWNER:'))
    .forEach((line) => {
      const allowed = line.startsWith('- ') || /^\d+\. \*\*/.test(line);
      expect(allowed, tag(`stray unknown line: ${line}`)).toBe(true);
    });
}

describe('exported spec is complete, valid and self-contained', () => {
  CASES.forEach(({ label, answers }) => {
    it(label, () => {
      validate(label, buildSpec(answers));
    });
  });

  it('lists fixable gaps and host choices as open items and nothing else', () => {
    const hosted = buildSpec(base);
    expect(hosted.openItems).toEqual([
      'NEEDS OWNER: pick a host for the API server and the database before accounts, payments or email go live.',
      'NEEDS OWNER: plan the first build of Checkout before coding those screens.',
    ]);
    const onDevice = buildSpec({ ...base, mustHaves: ['phone', 'saves'] });
    expect(onDevice.openItems).toEqual([]);
    expect(onDevice.finalMarkdown).toContain('Open items: none. Every line in this spec comes from your answers.');
    const custom = buildSpec({ ...base, mustHaves: [customId('Text reminders', [])] });
    expect(custom.architecture.serverNeeded).toBe(false);
    expect(custom.openItems).toEqual([
      'NEEDS OWNER: plan the first build of a placeholder screen for “Text reminders” before coding those screens.',
      'NEEDS OWNER: list what Chair & Comb must remember.',
      'NEEDS OWNER: name and detail the screen for “Text reminders”.',
    ]);
  });

  it('keeps every helper brief in the exported architecture section', () => {
    const spec = buildSpec(base);
    const arch = spec.sections.find((section) => section.id === 'architecture')?.markdown ?? '';
    expect(arch).toContain('### Brief each helper');
    expect(arch).toContain('Send this brief to each helper or agent that works on the build.');
    expect(arch).toContain('```text\nROLE: You are a subagent ([WORKER_ID]).');
  });

  it('names the exact scaffold and files a coding tool must create for the reference barber build', () => {
    const spec = buildSpec({ ...base, mustHaves: [...base.mustHaves, customId('Text reminders', [])] });
    expect(spec.architecture.files).toEqual([
      'package.json',
      'tsconfig.json',
      'vite.config.ts',
      'eslint.config.js',
      'index.html',
      'src/main.tsx',
      'src/App.tsx',
      'src/styles/index.css',
      'server/index.ts',
      'server/db.ts',
      'server/routes/bookings.ts',
      'src/data/bookings.ts',
      ...spec.screensFinal.map((screen) => `src/screens/${fileBase(screen.name)}.tsx`),
      'tests/bookings.test.ts',
    ]);
    const arch = spec.sections.find((section) => section.id === 'architecture')?.markdown ?? '';
    const firstStep = arch.split('### Build order\n\n')[1].split('\n').slice(0, 2).join('\n');
    [
      'package.json',
      'tsconfig.json',
      'vite.config.ts',
      'eslint.config.js',
      'index.html',
      'src/main.tsx',
      'src/App.tsx',
      'src/styles/index.css',
    ].forEach((file) => expect(firstStep).toContain(`\`${file}\``));
  });
});
