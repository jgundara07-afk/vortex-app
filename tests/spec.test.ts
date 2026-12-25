import { describe, expect, it } from 'vitest';
import { HOUSE_RULES, HOUSE_RULE_SOURCE } from '../src/content/questions';
import { REFERENCES, referenceFences, suggestReference } from '../src/content/references';
import { createLocalStubAdapter, orchestratorAdapter } from '../src/engine/adapter';
import { buildLoop } from '../src/engine/loop';
import {
  FILE_OPTIONS,
  SLOP_WORDS,
  assembleSpec,
  bandFor,
  buildSpec,
  countWords,
  customId,
  fileNameFor,
  percentFor,
  pickObject,
  specContents,
} from '../src/engine/spec';
import type { Answers } from '../src/types';

const ALL_RULES = HOUSE_RULES.map((rule) => rule.id);

export const barber: Answers = {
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

describe('spec builder', () => {
  it('writes every wizard answer into the final markdown', () => {
    const spec = buildSpec(barber);
    const md = spec.finalMarkdown;
    expect(md.startsWith('# Chair & Comb — Product Spec')).toBe(true);
    expect(md).toContain('## How to use this file');
    expect(md).toContain('Do not invent facts. Any fact marked NEEDS OWNER is unknown: stop and ask.');
    expect(md).toContain(barber.purpose);
    expect(md).toContain(barber.audience);
    expect(md).toContain(barber.done);
    ['People can sign in', 'Works well on a phone', 'Takes payments', 'Sends email updates'].forEach((item) => {
      expect(md).toContain(`- ${item}`);
    });
    expect(md).toContain('- No ads or tracking');
    expect(md).toContain('- No filler or hype copy');
    expect(HOUSE_RULES).toHaveLength(14);
    HOUSE_RULES.forEach((rule) => expect(md).toContain(`- ${rule.title}: ${rule.line}`));
    expect(md).toContain(HOUSE_RULE_SOURCE);
    expect(md).toContain('Made with Vortex on 24 December 2026');
    expect(md).toContain('Written by local rules, not a model.');
    expect(md).not.toContain('undefined');
    expect(md).not.toContain('NaN');
  });

  it('keeps the design direction exact for the picked reference', () => {
    const spec = buildSpec(barber);
    const ref = REFERENCES[0];
    expect(spec.reference.id).toBe('quiet-paper');
    Object.values(ref.palette).forEach((hex) => expect(spec.finalMarkdown).toContain(hex));
    expect(spec.finalMarkdown).toContain('## Design direction — Quiet paper');
    expect(spec.finalMarkdown).toContain('Headlines 40px (32px on a phone), body 18px (17px on a phone).');
    expect(spec.finalMarkdown).toContain('### Design rules');
    expect(spec.finalMarkdown).toContain('- Texture: 4% warm paper grain, still.');
    expect(spec.finalMarkdown).toContain(
      '- Never: pure white; cold blue; heavy drop shadows; gradient glows; glass blur; emoji icons.',
    );
    expect(spec.finalMarkdown).toContain('- Support light and dark from the first screen.');
    const fences = referenceFences(ref);
    expect(fences.some((fence) => fence.kind === 'required')).toBe(true);
    expect(fences.some((fence) => fence.kind === 'banned')).toBe(true);
  });

  it('gives every reference its own colours, type numbers, rules and links', () => {
    const ids = REFERENCES.map((ref) => ref.id);
    const markdowns = ids.map((look) => buildSpec({ ...barber, look }).finalMarkdown);
    ids.forEach((id, index) => {
      const ref = REFERENCES[index];
      expect(markdowns[index]).toContain(ref.palette.ground);
      expect(markdowns[index]).toContain(ref.palette.accent);
      expect(markdowns[index]).toContain(`Headlines ${ref.type.displayPx}px`);
      expect(markdowns[index]).toContain(`body ${ref.type.bodyPx}px`);
      expect(markdowns[index]).toContain(`${ref.shape.radius}px corners`);
      expect(markdowns[index]).toContain(ref.grain);
      expect(markdowns[index]).toContain(ref.sources[0].url);
      expect(markdowns[index]).toContain('Live reference search was not run.');
    });
    expect(new Set(markdowns).size).toBe(ids.length);
    expect(suggestReference('A calm paper journal')).toBe('quiet-paper');
    expect(suggestReference('An admin dashboard for a register')).toBe('swiss-grid');
    expect(suggestReference('A booking page for a barber')).toBe('warm-ledger');
    expect(suggestReference('A night console for developers')).toBe('night-instrument');
  });

  it('writes the architecture: stack, data home, files, build order and helper brief', () => {
    const spec = buildSpec(barber);
    const md = spec.finalMarkdown;
    expect(md).toContain('## Architecture for the first build');
    expect(md).toContain('### Stack');
    expect(md).toContain('- App: React 18 + TypeScript + Vite.');
    // Sign-in, payments and email need a small server.
    expect(spec.architecture.serverNeeded).toBe(true);
    expect(md).toContain('- Data: One small server and hosted database.');
    expect(md).toContain('NEEDS OWNER: pick a host for the API server and the database');
    expect(md).toContain('server/routes/bookings.ts');
    expect(md).toContain('src/screens/Checkout.tsx');
    expect(md).toContain('### Build order');
    expect(spec.architecture.buildOrder.map((node) => node.id)).toEqual(['shell', 'data', 'screens', 'checks']);
    expect(md).toContain('1. **Set up the app shell** — owner: Architect; after: none.');
    expect(md).toContain('ROLE: You are a subagent ([WORKER_ID]).');
    expect(md).toContain('RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):');
  });

  it('keeps the first build on-device when no must-have needs a server', () => {
    const spec = buildSpec({ ...barber, mustHaves: ['phone', 'search'] });
    expect(spec.architecture.serverNeeded).toBe(false);
    expect(spec.finalMarkdown).toContain('- Data: On this device.');
    expect(spec.finalMarkdown).toContain('src/data/bookings.ts');
    expect(spec.finalMarkdown).not.toContain('server/index.ts');
    expect(spec.finalMarkdown).not.toContain('pick a host for the API');
  });

  it('lists only the data that selected must-haves ask for', () => {
    const full = buildSpec({ ...barber, mustHaves: ['sign-in', 'payments', 'email', 'saves', 'share', 'upload'] });
    expect(full.entities.map((e) => e.thing)).toEqual([
      'Account',
      'Payment',
      'Message',
      'Record',
      'Share link',
      'File',
    ]);
    const light = buildSpec({ ...barber, mustHaves: ['sign-in', 'phone'] });
    expect(light.entities.map((e) => e.thing)).toEqual(['Account']);
    expect(light.finalMarkdown).not.toContain('| Payment |');
    expect(light.finalMarkdown).not.toContain('| File |');
  });

  it('marks a spec NEEDS OWNER when no must-have names anything to store', () => {
    const spec = buildSpec({ ...barber, mustHaves: ['phone', 'offline'] });
    expect(spec.entities).toEqual([]);
    expect(spec.finalMarkdown).toContain('No must-have names anything to store yet.');
    expect(spec.openItems[0]).toBe('NEEDS OWNER: list what Chair & Comb must remember.');
    expect(spec.finalMarkdown).toContain('Open items:\n- NEEDS OWNER: list what Chair & Comb must remember.');
  });

  it('flags payments and custom must-haves as a gap, then adds screens and files to close it', () => {
    const custom = customId('Text reminders', []);
    const spec = buildSpec({ ...barber, mustHaves: [...barber.mustHaves, custom] });
    expect(spec.gap.active).toBe(true);
    expect(spec.gap.labels).toEqual(['\u201CTakes payments\u201D', '\u201CText reminders\u201D']);
    expect(spec.gap.summary).toBe('\u201CTakes payments\u201D and \u201CText reminders\u201D have no screen yet.');
    expect(spec.gap.addedLabel).toBe('Checkout and a placeholder screen for \u201CText reminders\u201D');
    expect(spec.screensInitial.map((s) => s.name)).toEqual(['Home', 'Sign in']);
    expect(spec.screensInitial.some((s) => s.name === 'Checkout')).toBe(false);
    expect(spec.screensFinal.map((s) => s.name)).toEqual(['Home', 'Sign in', 'Checkout', 'To be named']);
    expect(spec.finalMarkdown).toContain('- **Checkout**: order summary, total, pay button, receipt line.');
    expect(spec.finalMarkdown).toContain('NEEDS OWNER: name and detail the screen for \u201CText reminders\u201D.');
    expect(spec.finalMarkdown).toContain('| Account | name, email, sign-in method, created date | People can sign in |');
    expect(spec.finalMarkdown).toContain('src/screens/ToBeNamed.tsx');
  });

  it('has no gap and no open items when an on-device plan covers every must-have', () => {
    const spec = buildSpec({ ...barber, mustHaves: ['phone', 'saves', 'search', 'upload', 'offline'] });
    expect(spec.architecture.serverNeeded).toBe(false);
    expect(spec.gap.active).toBe(false);
    expect(spec.openItems).toEqual([]);
    expect(spec.finalMarkdown).toContain('Open items: none. Every line in this spec comes from your answers.');
    expect(spec.finalMarkdown).not.toContain('Checkout');
    expect(spec.finalMarkdown).not.toContain('NEEDS OWNER: pick a host');
  });

  it('puts every open item in one list: host, gap and custom screens', () => {
    const custom = customId('Text reminders', []);
    const spec = buildSpec({ ...barber, mustHaves: [...barber.mustHaves, custom] });
    expect(spec.openItems).toEqual([
      'NEEDS OWNER: pick a host for the API server and the database before accounts, payments or email go live.',
      'NEEDS OWNER: plan the first build of Checkout and a placeholder screen for \u201CText reminders\u201D before coding those screens.',
      'NEEDS OWNER: name and detail the screen for \u201CText reminders\u201D.',
    ]);
    const md = spec.finalMarkdown;
    const openBlock = md.slice(md.indexOf('Open items:'));
    spec.openItems.forEach((item) => expect(openBlock).toContain(`- ${item}`));
    expect(md).toContain('Open items:\n- NEEDS OWNER: pick a host for the API server and the database');
  });

  it('writes quick answers and settled conflicts in plain words', () => {
    const withConflict = {
      ...barber,
      mustHaves: ['phone', 'payments', 'offline'],
      mustNots: ['no-signup', 'no-public', 'no-ads'],
      clarify: { 'conflict-offline-payments': false, 'payments-provider': true },
    };
    const spec = buildSpec(withConflict);
    expect(spec.finalMarkdown).toContain('## Quick answers');
    expect(spec.finalMarkdown).toContain('## Conflicts settled');
    expect(spec.finalMarkdown).toContain('**No** (changed from suggested)');
    expect(spec.finalMarkdown).toContain('Conflict detector found 1 clash in your answers.');
    expect(spec.finalMarkdown).toContain(
      'Offline: the pay button is hidden and one plain line says payments need a connection.',
    );
    const calm = buildSpec(barber);
    expect(calm.finalMarkdown).toContain('No conflicts found between your answers.');
    expect(calm.finalMarkdown).toContain('Rapid yes or no questions settled before the build.');
  });

  it('writes the build options the person picked', () => {
    const fast = buildSpec({ ...barber, build: { pace: 'fast', animations: true } });
    expect(fast.finalMarkdown).toContain('- Team pace: Fast.');
    expect(fast.finalMarkdown).toContain('- Extra animations: On.');
    expect(fast.finalMarkdown).toContain('- Team pace: Fast. No hand-back turns. Fewer turns and the fewest tokens.');
    expect(fast.finalMarkdown).toContain('- Extra animations: On. Add a small amount of motion polish');
    const balanced = buildSpec(barber);
    expect(balanced.finalMarkdown).toContain('- Team pace: Balanced.');
    expect(balanced.finalMarkdown).toContain('- Extra animations: Off.');
    const careful = buildSpec({ ...barber, build: { pace: 'careful', animations: false } });
    expect(careful.finalMarkdown).toContain('- Team pace: Careful.');
  });

  it('only includes finished sections when assembling a partial file', () => {
    const empty = assembleSpec(barber, []);
    expect(empty).not.toContain('## Design direction');
    expect(empty).not.toContain('## Architecture for the first build');
    expect(empty).not.toContain('## Checks before launch');
    expect(empty).toContain('## House rules');

    const withDesign = assembleSpec(barber, ['design']);
    expect(withDesign).toContain('## Design direction — Quiet paper');
    expect(withDesign).not.toContain('## Architecture for the first build');

    const beforeFix = assembleSpec(barber, ['architecture'], []);
    expect(beforeFix).toContain('**Sign in**');
    expect(beforeFix).not.toContain('**Checkout**');

    const afterFix = assembleSpec(barber, ['architecture'], ['architecture']);
    expect(afterFix).toContain('**Checkout**');
  });

  it('writes plain defaults when optional answers are empty', () => {
    const spec = buildSpec({ ...barber, mustNots: [], rules: [] });
    expect(spec.finalMarkdown).toContain('- Nothing specific. Follow the rules in this file.');
    expect(spec.finalMarkdown).toContain('No house rules were selected. Add your own before building.');
    expect(spec.finalMarkdown).not.toContain(`## House rules\n\n${HOUSE_RULE_SOURCE}`);
  });

  it('quotes the user object word in the copy lines and keeps slop words banned', () => {
    const spec = buildSpec(barber);
    expect(spec.object).toBe('booking');
    expect(spec.finalMarkdown).toContain('- Tone: calm and plain.');
    expect(spec.finalMarkdown).toContain('- Empty: \u201CNo bookings yet. Use the main button to add the first one.\u201D');
    expect(spec.finalMarkdown).toContain(`- Never use: ${SLOP_WORDS.join(', ')}.`);
    expect(spec.finalMarkdown).toContain('- Use these words: booking, account, payment, update.');
    const expenses = buildSpec({
      ...barber,
      name: 'Ledger',
      purpose: 'A quiet expense tracker for freelancers to log receipts.',
      done: 'a freelancer logs a receipt in 20 seconds.',
      mustHaves: ['saves'],
    });
    expect(expenses.object).toBe('expense');
    expect(expenses.finalMarkdown).toContain('- Use these words: expense, record.');
    expect(pickObject('A recipe box for family dinners.')).toBe('recipe');
    expect(pickObject('A place to keep links.')).toBe('item');
  });

  it('keeps custom must-nots in the spec and in the checks', () => {
    const custom = customId('No pop-ups', []);
    const spec = buildSpec({ ...barber, mustNots: [...barber.mustNots, custom] });
    expect(spec.finalMarkdown).toContain('- No pop-ups');
    expect(spec.finalMarkdown).toContain('- [ ] Holds true everywhere: No pop-ups.');
  });

  it('lists the 16 sections in a fixed reading order with real word counts', () => {
    const spec = buildSpec(barber);
    expect(spec.finalWords).toBe(countWords(spec.finalMarkdown));
    expect(spec.finalWords).toBeGreaterThan(spec.baseWords);
    const rows = specContents(spec.finalMarkdown);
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
      'Design direction — Quiet paper',
      'Architecture for the first build',
      'Words and states',
      'Conflicts settled',
      'Checks before launch',
      'House rules',
    ]);
    expect(rows.every((row) => row.words > 0)).toBe(true);
    expect(percentFor(0, 24)).toBe(0);
    expect(percentFor(1, 24)).toBe(4);
    expect(percentFor(12, 24)).toBe(50);
    expect(percentFor(24, 24)).toBe(100);
    expect(percentFor(5, 0)).toBe(100);
    expect(bandFor(0)).toBe('Not started');
    expect(bandFor(10)).toBe('Just started');
    expect(bandFor(30)).toBe('About a third');
    expect(bandFor(50)).toBe('Halfway');
    expect(bandFor(70)).toBe('Over halfway');
    expect(bandFor(95)).toBe('Nearly done');
    expect(bandFor(100)).toBe('Done');
  });

  it('checks before launch include the fixed order and the charter rules', () => {
    const spec = buildSpec(barber);
    expect(spec.finalMarkdown).toContain(
      'Run these in order: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, then open the app in a browser at 1440px and 375px, in light and dark, and compare it with Design direction. Last, a separate read-only checker does a design check and confirms every rule in this file is met.',
    );
    expect(spec.finalMarkdown).toContain('after: Set up the app shell.');
    expect(spec.finalMarkdown).toContain('- [ ] Works without help: People can sign in.');
    expect(spec.finalMarkdown).toContain('- [ ] Done when: a client books and pays');
    expect(spec.finalMarkdown).toContain('- [ ] A separate read-only checker verifies every gate.');
    expect(spec.finalMarkdown).toContain('- [ ] Append decisions, gotchas and dead ends to docs/ARCHITECT.md after every wave.');
  });

  it('maps every file option to a real markdown name and keeps the loop a local stub', () => {
    expect(FILE_OPTIONS).toHaveLength(5);
    expect(fileNameFor('any')).toBe('VORTEX-SPEC.md');
    expect(fileNameFor('agents')).toBe('AGENTS.md');
    expect(fileNameFor('claude')).toBe('CLAUDE.md');
    expect(fileNameFor('gemini')).toBe('GEMINI.md');
    expect(fileNameFor('copilot')).toBe('copilot-instructions.md');
    expect(createLocalStubAdapter().kind).toBe('local-stub');
    expect(orchestratorAdapter.kind).toBe('local-stub');
    const plan = buildLoop(barber);
    expect(plan.stub).toBe(true);
  });
});
