import { describe, expect, it } from 'vitest';
import { HOUSE_RULES } from '../src/content/questions';
import { autoSecondsFor, buildLoop, progressAt } from '../src/engine/loop';
import { customId } from '../src/engine/spec';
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

const customIdOne = customId('Text reminders', []);

describe('loop plan', () => {
  it('uses the seven engine roles from the master context', () => {
    const plan = buildLoop(base);
    expect(Object.keys(plan.agentTotals)).toEqual([
      'interviewer',
      'references',
      'design',
      'architect',
      'spec',
      'critic',
      'conflicts',
    ]);
    expect(plan.turns[0].agent).toBe('interviewer');
    expect(plan.turns[4].agent).toBe('references');
    expect(plan.turns[8].agent).toBe('design');
    expect(plan.turns[12].agent).toBe('architect');
    expect(plan.turns[16].agent).toBe('spec');
    expect(plan.turns[20].agent).toBe('conflicts');
    expect(plan.turns[24].agent).toBe('critic');
  });

  it('builds 28 balanced turns, and 32 when Critic finds a gap', () => {
    const plain = buildLoop({ ...base, mustHaves: ['sign-in', 'phone', 'email', 'saves', 'search'] });
    expect(plain.turns).toHaveLength(28);
    expect(plain.agentTotals).toEqual({
      interviewer: 4,
      references: 4,
      design: 4,
      architect: 4,
      spec: 4,
      critic: 4,
      conflicts: 4,
    });
    expect(plain.spec.gap.active).toBe(false);

    const plan = buildLoop({ ...base, mustHaves: [...base.mustHaves, customIdOne] });
    expect(plan.turns).toHaveLength(32);
    expect(plan.agentTotals).toEqual({
      interviewer: 4,
      references: 4,
      design: 4,
      architect: 7,
      spec: 4,
      critic: 5,
      conflicts: 4,
    });
    expect(new Set(plan.turns.map((t) => t.id)).size).toBe(32);

    plan.turns.forEach((turn) => {
      expect(turn.entry.length).toBeGreaterThan(12);
      expect(turn.entry.endsWith('.')).toBe(true);
      expect(turn.now.length).toBeGreaterThan(8);
      expect(turn.eyebrow.length).toBeGreaterThan(5);
      [turn.entry, turn.now, turn.eyebrow].forEach((text) => {
        expect(text).not.toMatch(/undefined|NaN|\[object/);
      });
    });

    expect(plan.turns[0].entry).toBe(
      'The orchestrator asked Interviewer to check the quick answers before the build.',
    );
    expect(plan.turns[0].eyebrow).toBe('ORCHESTRATOR → INTERVIEWER');
    expect(plan.turns[1].unlocks).toBe('clarify');
    expect(plan.turns[5].unlocks).toBe('references');
    expect(plan.turns[9].unlocks).toBe('design');
    expect(plan.turns[13].unlocks).toBe('architecture');
    expect(plan.turns[17].unlocks).toBe('copy');
    expect(plan.turns[21].unlocks).toBe('conflicts');
    expect(plan.turns[25].unlocks).toBeUndefined();
    expect(plan.turns[27].entry).toBe('The orchestrator sent the gap back to Architect.');
    expect(plan.turns[28].entry).toBe(
      'The orchestrator asked Architect to cover “Takes payments” and “Text reminders”.',
    );
    expect(plan.turns[29].entry).toBe(
      'Architect added Checkout and a placeholder screen for “Text reminders” to the screens and flow.',
    );
    expect(plan.turns[29].revises).toBe('architecture');
    expect(plan.turns[31].entry).toBe(
      'Critic confirmed the gap is closed. The orchestrator added the final checks to your spec.',
    );
    expect(plan.turns[31].unlocks).toBe('checks');
  });

  it('runs 21 turns on Fast pace, and 24 when a gap exists', () => {
    const fast = { ...base, build: { ...base.build, pace: 'fast' as const } };
    const plain = buildLoop({ ...fast, mustHaves: ['sign-in', 'phone', 'email', 'saves', 'search'] });
    expect(plain.turns).toHaveLength(21);
    expect(plain.turns.some((turn) => turn.kind === 'handback')).toBe(false);
    expect(plain.agentTotals).toEqual({
      interviewer: 3,
      references: 3,
      design: 3,
      architect: 3,
      spec: 3,
      critic: 3,
      conflicts: 3,
    });
    expect(plain.turns[19].unlocks).toBe('checks');

    const gapped = buildLoop({ ...base, ...fast, mustHaves: [...base.mustHaves, customIdOne] });
    expect(gapped.turns).toHaveLength(24);
    expect(gapped.turns.some((turn) => turn.kind === 'fix-back')).toBe(false);
    expect(gapped.turns[21].kind).toBe('fix-ask');
    expect(gapped.turns[22].kind).toBe('fix-work');
    expect(gapped.turns[23].kind).toBe('fix-verdict');
    expect(gapped.turns[23].unlocks).toBe('checks');
    expect(gapped.agentTotals.architect).toBe(5);
    expect(gapped.agentTotals.critic).toBe(4);
  });

  it('adds a second read-only Critic pass on Careful pace', () => {
    const careful = { ...base, build: { ...base.build, pace: 'careful' as const } };
    const plain = buildLoop({ ...careful, mustHaves: ['sign-in', 'phone', 'email', 'saves', 'search'] });
    expect(plain.turns).toHaveLength(32);
    expect(plain.agentTotals.critic).toBe(8);
    expect(plain.turns[28].kind).toBe('care-ask');
    expect(plain.turns[29].entry).toBe(
      'Critic re-read every section against your answers and found nothing new to fix.',
    );
    expect(plain.turns[31].entry).toBe('The orchestrator closed the loop after the second Critic pass.');

    const gapped = buildLoop({ ...careful, mustHaves: [...base.mustHaves, customIdOne] });
    expect(gapped.turns).toHaveLength(36);
    expect(gapped.agentTotals.critic).toBe(9);
    expect(gapped.turns[35].kind).toBe('care-verdict');
  });

  it('reports clashes in plain words through the Interviewer and Conflict detector', () => {
    const withClash = buildLoop({
      ...base,
      mustHaves: ['phone', 'payments', 'offline', 'saves', 'share'],
      mustNots: ['no-signup', 'no-public'],
    });
    expect(withClash.turns[1].entry).toBe(
      'Interviewer settled 7 quick answers, including 3 clashes between your answers.',
    );
    expect(withClash.turns[21].entry).toBe(
      'Conflict detector found 3 clashes between your answers and recorded how each one was settled.',
    );
    expect(withClash.turns[25].entry).toBe('Critic found a gap: “Takes payments” has no screen yet.');
    const calm = buildLoop(base);
    expect(calm.turns[1].entry).toBe(
      'Interviewer settled 4 quick answers. No clashes were found in your answers.',
    );
    expect(calm.turns[21].entry).toBe('Conflict detector checked your answers and found no clashes.');
  });

  it('uses singular words where the count is one', () => {
    const oneScreen = buildLoop({ ...base, mustHaves: ['phone'] });
    expect(oneScreen.turns[13].entry).toBe(
      'Architect picked on this device and planned 1 screen in 4 build steps.',
    );
    const twoScreens = buildLoop({ ...base, mustHaves: ['phone', 'sign-in'] });
    expect(twoScreens.turns[13].entry).toBe(
      'Architect picked one small server and hosted database and planned 2 screens in 4 build steps.',
    );
    expect(twoScreens.turns[25].entry).toBe(
      'Critic tested every must-have and found no gaps. Critic checked 1 thing to store against your must-haves.',
    );
    const nothing = buildLoop({ ...base, mustHaves: ['phone', 'offline'] });
    expect(nothing.turns[25].entry).toBe(
      'Critic tested every must-have and found no gaps. Critic found nothing to store yet and marked it NEEDS OWNER.',
    );
  });

  it('computes the auto time from the real turn count', () => {
    expect(autoSecondsFor(28)).toBe(44);
    expect(autoSecondsFor(32)).toBe(50);
    expect(autoSecondsFor(36)).toBe(57);
    expect(autoSecondsFor(21)).toBe(33);
    expect(autoSecondsFor(24)).toBe(38);
  });
});

describe('loop progress', () => {
  const plan = buildLoop({ ...base, mustHaves: [...base.mustHaves, customIdOne] });

  it('starts empty at zero percent', () => {
    const p = progressAt(plan, 0);
    expect(p.percent).toBe(0);
    expect(p.band).toBe('Not started');
    expect(p.done).toEqual([]);
    expect(p.next?.id).toBe('interviewer-ask');
    expect(p.activeAgent).toBeNull();
    expect(p.words).toBe(plan.spec.baseWords);
    expect(p.complete).toBe(false);
  });

  it('unlocks one section per finished work turn, in order', () => {
    const afterAsk = progressAt(plan, 1);
    expect(afterAsk.percent).toBe(3);
    expect(afterAsk.band).toBe('Just started');
    expect(afterAsk.activeAgent).toBe('interviewer');
    expect(afterAsk.next?.id).toBe('interviewer-work');
    expect(afterAsk.done).toEqual([]);

    const afterInterviewer = progressAt(plan, 4);
    expect(afterInterviewer.done).toEqual(['clarify']);
    expect(afterInterviewer.activeAgent).toBe('references');
    expect(afterInterviewer.markdown).toContain('## Quick answers');
    expect(afterInterviewer.markdown).not.toContain('## Design references');

    const afterDesign = progressAt(plan, 12);
    expect(afterDesign.done).toEqual(['clarify', 'references', 'design']);
    expect(afterDesign.markdown).toContain('## Design direction — Quiet paper');

    const afterArchitect = progressAt(plan, 16);
    expect(afterArchitect.done).toEqual(['clarify', 'references', 'design', 'architecture']);
    expect(afterArchitect.markdown).toContain('## Architecture for the first build');
    expect(afterArchitect.markdown).not.toContain('## Words and states');

    const afterCopy = progressAt(plan, 20);
    expect(afterCopy.done).toEqual(['clarify', 'references', 'design', 'architecture', 'copy']);
    expect(afterCopy.markdown).not.toContain('## Checks before launch');
  });

  it('keeps the architecture revised only after the fix turn', () => {
    const beforeFix = progressAt(plan, 29);
    expect(beforeFix.next?.id).toBe('fix-work');
    expect(beforeFix.activeAgent).toBe('architect');
    expect(beforeFix.markdown).toContain('## Architecture for the first build');
    expect(beforeFix.markdown).not.toContain('**Checkout**');
    expect(beforeFix.markdown).not.toContain('## Checks before launch');

    const afterFix = progressAt(plan, 30);
    expect(afterFix.revised).toEqual(['architecture']);
    expect(afterFix.markdown).toContain('**Checkout**');
    expect(afterFix.markdown).toContain('**To be named**');
    expect(afterFix.words).toBeGreaterThan(beforeFix.words);
    expect(afterFix.done).not.toContain('checks');
  });

  it('reaches a complete spec at 100 percent', () => {
    const p = progressAt(plan, 32);
    expect(p.percent).toBe(100);
    expect(p.band).toBe('Done');
    expect(p.complete).toBe(true);
    expect(p.next).toBeNull();
    expect(p.activeAgent).toBeNull();
    expect(p.done).toEqual(['clarify', 'references', 'design', 'architecture', 'copy', 'conflicts', 'checks']);
    expect(p.revised).toEqual(['architecture']);
    expect(p.markdown).toBe(plan.spec.finalMarkdown);
    expect(p.words).toBe(plan.spec.finalWords);
  });

  it('never goes backwards, never overflows and clamps bad indexes', () => {
    let lastPercent = -1;
    let lastWords = -1;
    for (let i = 0; i <= plan.turns.length; i += 1) {
      const p = progressAt(plan, i);
      expect(p.percent).toBeGreaterThanOrEqual(lastPercent);
      expect(p.words).toBeGreaterThanOrEqual(lastWords);
      lastPercent = p.percent;
      lastWords = p.words;
    }
    expect(progressAt(plan, 999).turnIndex).toBe(32);
    expect(progressAt(plan, -4).turnIndex).toBe(0);
    expect(progressAt(plan, 7.9).turnIndex).toBe(7);
  });

  it('tracks finished turns for each helper', () => {
    const p = progressAt(plan, 26);
    expect(p.agentDone).toEqual({
      interviewer: 4,
      references: 4,
      design: 4,
      architect: 4,
      spec: 4,
      critic: 2,
      conflicts: 4,
    });
    expect(p.next?.id).toBe('critic-back');
    expect(p.activeAgent).toBe('critic');
    const end = progressAt(plan, 32);
    expect(end.agentDone).toEqual({
      interviewer: 4,
      references: 4,
      design: 4,
      architect: 7,
      spec: 4,
      critic: 5,
      conflicts: 4,
    });
  });
});
