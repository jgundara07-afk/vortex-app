import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import type { Session } from '../../src/v3/schema.ts';
import { stackById } from '../../src/v3/stacks.ts';
import { cliCommand, compileV2 } from '../../src/v2/compileV2.ts';
import { applyEditThroughAdapter, callEditModel } from '../../src/v2/editAdapter.ts';
import { inferLocal, sessionFromInfer } from '../../src/v2/infer.ts';
import { fixSessionForRule, lintPrompt, type LintContext } from '../../src/v2/lint.ts';
import { cardById, resolveCardTokens } from '../../src/v2/refcards.ts';
import { applyLocalEdit, diffLines } from '../../src/v2/streamEdit.ts';

const BARBER = EXAMPLES[0].text;

function barberSession(): Session {
  return sessionFromInfer(BARBER, inferLocal(BARBER));
}

function contextFor(session: Session): LintContext & { tokens: NonNullable<LintContext['tokens']> } {
  const card = cardById(session.look.reference);
  const tokens = resolveCardTokens(card.id, session.look.accentFrom);
  const stack = stackById(session.stackId);
  return {
    cardName: card.name,
    stackName: stack.name,
    tokens: {
      ground: tokens.ground,
      surface: tokens.surface,
      ink: tokens.ink,
      soft: tokens.soft,
      accent: tokens.accent,
      line: tokens.line,
      radius: tokens.radius,
    },
  };
}

function promptFor(session: Session): string {
  return compileV2(session, 4).prompt;
}

describe('v4 prompt compile', () => {
  it('names hex tokens, layout rules, picked card, stack, anti-slop law and download file prompt.md', () => {
    const session = barberSession();
    const compiled = compileV2(session, 4);
    const ctx = contextFor(session);
    const prompt = compiled.prompt;
    expect(compiled.fileName).toBe('prompt.md');
    expect(prompt).toContain(`Colour tokens: ground ${ctx.tokens.ground}, surface ${ctx.tokens.surface}, ink ${ctx.tokens.ink}, soft ${ctx.tokens.soft}, accent ${ctx.tokens.accent}, line ${ctx.tokens.line}.`);
    expect(prompt).toContain('Layout must work at 1440px and 375px with no sideways scroll.');
    expect(prompt).toContain(`Reference: ${ctx.cardName}`);
    expect(prompt).toContain(`Recipe box: ${ctx.stackName}`);
    expect(prompt).toContain('## Anti-slop law (hard-coded)');
    expect(prompt).toContain('## Screenshot delta loop (required, last step)');
    expect(prompt).toContain('Written by Vortex v4');
    expect(prompt).not.toContain('\u2014');
    expect(lintPrompt(prompt, ctx).pass).toBe(true);
  });

  it('compiles the selected base and mixed accent into the tokens and reference lines', () => {
    const session: Session = { ...barberSession(), look: { reference: 'notion', accentFrom: 'linear' } };
    const compiled = compileV2(session, 4);
    const linear = resolveCardTokens('linear');
    expect(compiled.prompt).toContain('Reference: Notion');
    expect(compiled.prompt).toContain(`Mix: accent ${linear.accent} from Linear. Nothing else comes from Linear.`);
    expect(compiled.prompt).toContain(`accent ${linear.accent}, line`);
  });
});

describe('v4 acceptance linter', () => {
  it('runs 13 blocking checks and passes the fresh barber prompt', () => {
    const session = barberSession();
    const report = lintPrompt(promptFor(session), contextFor(session));
    expect(report.checks).toBe(13);
    expect(report.rules.every((rule) => rule.blocking)).toBe(true);
    expect(report.pass).toBe(true);
    expect(report.failed).toEqual([]);
    expect(report.rules.map((rule) => rule.id)).toEqual([
      'no-em-dash',
      'no-negated-assertion',
      'no-vague-adjective',
      'sections-present',
      'hex-valid',
      'no-placeholder',
      'one-end-goal',
      'one-screenshot-checkpoint',
      'card-named',
      'stack-named',
      'layout-rules-named',
      'no-emoji',
      'no-fake-metrics',
    ]);
  });

  it('catches every required rule failure with the exact matched text', () => {
    const session = barberSession();
    const ctx = contextFor(session);
    const base = promptFor(session);

    const em = lintPrompt(`${base}\n- Make it pop \u2014 now.`, ctx);
    const emRule = em.rules.find((rule) => rule.id === 'no-em-dash');
    expect(emRule?.pass).toBe(false);
    expect(emRule?.matched.join(' ')).toContain('\u2014');

    const neg = lintPrompt(`${base}\nIt is not just fast but calm.`, ctx);
    const negRule = neg.rules.find((rule) => rule.id === 'no-negated-assertion');
    expect(negRule?.pass).toBe(false);
    expect(negRule?.matched[0]).toBe('It is not just fast but calm.');

    const vague = lintPrompt(`${base}\nMake the header modern and sleek.`, ctx);
    const vagueRule = vague.rules.find((rule) => rule.id === 'no-vague-adjective');
    expect(vagueRule?.pass).toBe(false);
    expect(vagueRule?.matched).toContain('Make the header modern and sleek.');
    expect(vagueRule?.detail).toContain('modern');
    const vagueWithToken = promptFor({ ...session, ownAdds: ['Make the header modern with accent #006AFF.'] });
    expect(lintPrompt(vagueWithToken, ctx).rules.find((rule) => rule.id === 'no-vague-adjective')?.pass).toBe(true);

    const missing = lintPrompt(base.replace('## Part 5 - Design direction', '## Notes'), ctx);
    const sectionRule = missing.rules.find((rule) => rule.id === 'sections-present');
    expect(sectionRule?.pass).toBe(false);
    expect(sectionRule?.matched.join(' ')).toContain('## Part 5');

    const badHex = lintPrompt(base.replace(ctx.tokens.accent, '#00GAFF'), ctx);
    const hexRule = badHex.rules.find((rule) => rule.id === 'hex-valid');
    expect(hexRule?.pass).toBe(false);
    expect(hexRule?.matched.join(' ')).toContain('#00GAFF');

    const placeholder = lintPrompt(`${base}\nTODO add prices.`, ctx);
    const placeholderRule = placeholder.rules.find((rule) => rule.id === 'no-placeholder');
    expect(placeholderRule?.pass).toBe(false);
    expect(placeholderRule?.matched.join(' ')).toContain('TODO');

    const twoGoals = lintPrompt(`${base}\n- Done: Another goal line.`, ctx);
    const goalRule = twoGoals.rules.find((rule) => rule.id === 'one-end-goal');
    expect(goalRule?.pass).toBe(false);
    expect(goalRule?.matched).toHaveLength(2);
    const vagueGoal = lintPrompt(base.replace(/- Done: .+/, '- Done: ship it'), ctx);
    expect(vagueGoal.rules.find((rule) => rule.id === 'one-end-goal')?.pass).toBe(false);

    const twoShots = lintPrompt(`${base}\n2. Start the app and take real screenshots at 1440 x 900 and 375 x 812 for each screen in Part 8.`, ctx);
    const shotRule = twoShots.rules.find((rule) => rule.id === 'one-screenshot-checkpoint');
    expect(shotRule?.pass).toBe(false);
    expect(shotRule?.matched.length).toBeGreaterThan(1);

    const wrongCard = lintPrompt(base, { ...ctx, cardName: 'Notion' });
    expect(wrongCard.rules.find((rule) => rule.id === 'card-named')?.pass).toBe(false);

    const wrongStack = lintPrompt(base, { ...ctx, stackName: 'Not a stack' });
    expect(wrongStack.rules.find((rule) => rule.id === 'stack-named')?.pass).toBe(false);

    const noLayout = lintPrompt(base.replace(/Layout must work at 1440px and 375px[^\n]*\n?/, ''), ctx);
    const layoutRule = noLayout.rules.find((rule) => rule.id === 'layout-rules-named');
    expect(layoutRule?.pass).toBe(false);
    expect(noLayout.pass).toBe(false);
  });

  it('fixes vague, negation, placeholder, hex and goal failures in one pass each', () => {
    const base = barberSession();
    const ctx = contextFor(base);

    const vagueSession = applyLocalEdit(base, 'make it feel modern and sleek').session;
    const vagueBefore = promptFor(vagueSession);
    expect(lintPrompt(vagueBefore, ctx).failed).toContain('no-vague-adjective');
    const vagueFix = fixSessionForRule(vagueSession, 'no-vague-adjective', ctx.tokens);
    const vagueAfter = promptFor(vagueFix.session);
    expect(vagueFix.changed).toBe(true);
    expect(vagueFix.corrected[0]).toContain(`ground ${ctx.tokens.ground}`);
    expect(lintPrompt(vagueAfter, ctx).pass).toBe(true);
    expect(diffLines(vagueBefore, vagueAfter).some((line) => line.type === 'add' && line.text.includes('Use tokens:'))).toBe(true);

    const negSession: Session = { ...base, ownAdds: ['It is not just fast but calm for the desk'] };
    expect(lintPrompt(promptFor(negSession), ctx).failed).toContain('no-negated-assertion');
    const negFix = fixSessionForRule(negSession, 'no-negated-assertion', ctx.tokens);
    expect(lintPrompt(promptFor(negFix.session), ctx).pass).toBe(true);

    const placeholderSession: Session = { ...base, ownAdds: ['TODO add the prices'] };
    expect(lintPrompt(promptFor(placeholderSession), ctx).failed).toContain('no-placeholder');
    const placeholderFix = fixSessionForRule(placeholderSession, 'no-placeholder', ctx.tokens);
    expect(lintPrompt(promptFor(placeholderFix.session), ctx).pass).toBe(true);

    const hexSession: Session = { ...base, ownAdds: ['Use #12GGGG on the button'] };
    expect(lintPrompt(promptFor(hexSession), ctx).failed).toContain('hex-valid');
    const hexFix = fixSessionForRule(hexSession, 'hex-valid', ctx.tokens);
    expect(lintPrompt(promptFor(hexFix.session), ctx).pass).toBe(true);

    const goalSession: Session = { ...base, brief: { ...base.brief, goal: 'ship it' } };
    expect(lintPrompt(promptFor(goalSession), ctx).failed).toContain('one-end-goal');
    const goalFix = fixSessionForRule(goalSession, 'one-end-goal', ctx.tokens);
    expect(goalFix.corrected[0]).toBe('The core task works and the acceptance checks pass.');
    expect(lintPrompt(promptFor(goalFix.session), ctx).pass).toBe(true);
  });
});

describe('v4 stream edit: local rules, diff and single adapter', () => {
  it('applies rename, add, remove and generic edits with line-level diffs', () => {
    const base = barberSession();
    const before = promptFor(base);

    const renamed = applyLocalEdit(base, 'rename to Comb Studio');
    expect(renamed.ok).toBe(true);
    expect(renamed.source).toBe('local');
    expect(renamed.session.brief.name).toBe('Comb Studio');
    const renameDiff = diffLines(before, promptFor(renamed.session));
    expect(renameDiff.some((line) => line.type === 'del' && line.text.includes('Chair & Comb'))).toBe(true);
    expect(renameDiff.some((line) => line.type === 'add' && line.text.includes('Comb Studio'))).toBe(true);

    const added = applyLocalEdit(base, 'add SMS reminder 24 hours before each booking');
    expect(added.session.ownAdds).toContain('SMS reminder 24 hours before each booking');
    expect(promptFor(added.session)).toContain('SMS reminder 24 hours before each booking');
    expect(diffLines(before, promptFor(added.session)).some((line) => line.type === 'add' && line.text.includes('SMS reminder'))).toBe(true);
    expect(applyLocalEdit(added.session, 'add SMS reminder 24 hours before each booking').ok).toBe(false);

    const removed = applyLocalEdit(base, 'remove loyalty points');
    expect(removed.session.nonGoals.some((item) => item.includes('loyalty points'))).toBe(true);
    expect(promptFor(removed.session)).toContain('No loyalty points in v1.');
    expect(diffLines(before, promptFor(removed.session)).some((line) => line.type === 'add' && line.text.includes('No loyalty points'))).toBe(true);

    const generic = applyLocalEdit(base, 'show the chair name beside each booking time');
    expect(generic.session.ownAdds).toContain('Show the chair name beside each booking time');
    expect(diffLines(before, promptFor(generic.session)).length).toBeGreaterThan(0);

    expect(applyLocalEdit(base, '  ').ok).toBe(false);
    expect(applyLocalEdit(base, 'rename to').ok).toBe(false);
  });

  it('falls back to local rules when the model path is offline or returns nothing', async () => {
    const base = barberSession();
    const offline = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const fallback = await applyEditThroughAdapter(base, 'rename to Comb Studio', offline);
    expect(fallback.ok).toBe(true);
    expect(fallback.source).toBe('local');
    expect(fallback.session.brief.name).toBe('Comb Studio');

    const notConfigured = (async () => new Response(JSON.stringify({ ok: false, source: 'local', reason: 'no model configured' }), { status: 200 })) as unknown as typeof fetch;
    const localOnly = await applyEditThroughAdapter(base, 'add SMS reminder', notConfigured);
    expect(localOnly.source).toBe('local');
    expect(localOnly.session.ownAdds).toContain('SMS reminder');

    const modelFetch = (async () =>
      new Response(
        JSON.stringify({
          ok: true,
          source: 'model',
          model: 'free-test',
          payload: { brief: { name: 'Comb Studio' }, ownAdds: ['SMS reminder 24 hours before each booking'] },
        }),
        { status: 200 },
      )) as unknown as typeof fetch;
    const modeled = await applyEditThroughAdapter(base, 'rename and add texts', modelFetch);
    expect(modeled.ok).toBe(true);
    expect(modeled.source).toBe('model');
    expect(modeled.session.brief.name).toBe('Comb Studio');
    expect(modeled.session.ownAdds).toContain('SMS reminder 24 hours before each booking');
  });

  it('calls the single server-side model leg and parses its JSON, with local fallback on failure', async () => {
    const config = { url: 'http://model.test/v1/chat/completions', model: 'free-test', label: 'free-test' };
    const okFetch = (async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: '```json\n{"brief":{"name":"Comb Studio"},"ownAdds":["SMS reminder"],"nonGoals":["No loyalty points in v1."]}\n```' } }] }),
        { status: 200 },
      )) as unknown as typeof fetch;
    const reply = await callEditModel('rename to Comb Studio', { brief: { name: 'Chair & Comb' } }, config, okFetch);
    expect(reply.ok).toBe(true);
    expect(reply.source).toBe('model');
    expect(reply.payload?.brief?.name).toBe('Comb Studio');
    expect(reply.payload?.ownAdds).toEqual(['SMS reminder']);

    const prose = (async () => new Response(JSON.stringify({ choices: [{ message: { content: 'Sure, done!' } }] }), { status: 200 })) as unknown as typeof fetch;
    const bad = await callEditModel('rename', {}, config, prose);
    expect(bad.ok).toBe(false);
    expect(bad.reason).toContain('JSON');

    const down = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const unreachable = await callEditModel('rename', {}, config, down);
    expect(unreachable.ok).toBe(false);
    expect(unreachable.source).toBe('local');
  });
});

describe('v4 paste line and repo CLI', () => {
  it('builds the real node bin/vortex.mjs line for the selected tool and quotes the idea', () => {
    const line = cliCommand(BARBER, 'opencode');
    expect(line.startsWith('node bin/vortex.mjs "')).toBe(true);
    expect(line.endsWith(' --tool opencode --out .vortex')).toBe(true);
    expect(cliCommand('title says "hi"', 'claude')).toBe('node bin/vortex.mjs "title says \'hi\'" --tool claude --out .vortex');
    expect(cliCommand('', 'opencode')).toBe('');
  });

  it('runs the built command shape against the real CLI and writes .vortex files', () => {
    const idea = BARBER;
    const line = cliCommand(idea, 'opencode');
    const match = line.match(/^node bin\/vortex\.mjs "(.+)" --tool (\w+) --out (\.vortex)$/);
    expect(match).not.toBeNull();
    const dir = mkdtempSync(join(tmpdir(), 'vortex-v4-cli-'));
    try {
      const run = spawnSync(process.execPath, ['bin/vortex.mjs', match![1], '--tool', match![2], '--out', dir], { encoding: 'utf8' });
      expect(run.status).toBe(0);
      const files = readdirSync(dir);
      expect(files).toContain('VORTEX-PROMPT.md');
      expect(files).toContain('VORTEX-SPEC.md');
      expect(files).toContain('vortex-session.json');
      expect(existsSync(join(dir, 'VORTEX-PROMPT.md'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
