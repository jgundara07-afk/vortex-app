import { describe, expect, it } from 'vitest';
import { HOUSE_RULES } from '../src/content/questions';
import { buildClarify, clarifyLine, clarifySummary, clarifyValue, isChanged } from '../src/engine/clarify';
import { buildSpec } from '../src/engine/spec';
import type { Answers } from '../src/types';

const ALL_RULES = HOUSE_RULES.map((rule) => rule.id);

const base: Answers = {
  name: 'Chair & Comb',
  look: 'quiet-paper',
  purpose: 'A booking page for a barber with one chair so clients can book a cut without texting.',
  audience: 'A barber with one chair.',
  mustHaves: ['sign-in', 'payments', 'email'],
  mustNots: ['no-ads'],
  done: 'a client books and pays from their phone in under two minutes.',
  rules: ALL_RULES,
  clarify: {},
  build: { pace: 'balanced', animations: false },
};

describe('clarify questions', () => {
  it('asks one question per picked must-have plus one scope question', () => {
    const items = buildClarify(base);
    expect(items.map((item) => item.id)).toEqual(['sign-in-link', 'payments-provider', 'email-updates', 'scope']);
    expect(items.every((item) => item.kind === 'clarify')).toBe(true);
    expect(items.every((item) => item.suggested === true)).toBe(true);
    expect(items.every((item) => item.question.endsWith('?'))).toBe(true);
    const minimal = buildClarify({ ...base, mustHaves: ['phone'] });
    expect(minimal.map((item) => item.id)).toEqual(['scope']);
  });

  it('finds conflicts between answers and puts them first', () => {
    const items = buildClarify({
      ...base,
      mustHaves: ['offline', 'payments', 'admin', 'saves', 'share'],
      mustNots: ['no-signup', 'no-public'],
    });
    const conflicts = items.filter((item) => item.kind === 'conflict');
    expect(conflicts.map((item) => item.id)).toEqual([
      'conflict-offline-payments',
      'conflict-offline-admin',
      'conflict-no-signup-saves',
      'conflict-no-signup-admin',
      'conflict-no-public-share',
    ]);
    expect(items.slice(0, 5).map((item) => item.kind)).toEqual([
      'conflict',
      'conflict',
      'conflict',
      'conflict',
      'conflict',
    ]);
    const clash = conflicts[0];
    expect(clash.why).toContain('Works offline');
    expect(clash.yes).toContain('queued');
    expect(clash.no).toContain('pay button is hidden');
  });

  it('uses the suggested answer until the person changes it', () => {
    const items = buildClarify(base);
    const scope = items[items.length - 1];
    expect(clarifyValue(base, scope)).toBe(true);
    expect(isChanged(base, scope)).toBe(false);

    const changed = { ...base, clarify: { scope: false } };
    expect(clarifyValue(changed, scope)).toBe(false);
    expect(isChanged(changed, scope)).toBe(true);
    expect(clarifyLine(changed, scope)).toBe(
      'Add a short list of extras before the build and mark each one NEEDS OWNER.',
    );
    const summary = clarifySummary(changed, items);
    expect(summary).toEqual({ total: 4, conflicts: 0, onSuggested: 3, changed: 1 });
  });

  it('writes the settled answer for each conflict into the spec', () => {
    const answers: Answers = {
      ...base,
      mustHaves: ['payments', 'offline'],
      clarify: { 'conflict-offline-payments': true },
    };
    const md = buildSpec(answers).finalMarkdown;
    expect(md).toContain('Conflict detector found 1 clash in your answers.');
    expect(md).toContain('Payments need a connection.');
    expect(md).toContain('Answer: **Yes** — Offline: a payment can be queued and finished');
    expect(md).toContain('**Yes** (suggested)');
  });
});
