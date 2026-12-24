import { describe, expect, it } from 'vitest';
import { INTAKE_MAX_CHARS, parseIntake } from '../src/engine/intake';
import { freshAnswers } from '../src/engine/storage';

describe('messy idea intake', () => {
  it('reads a rough dump into name, look, purpose, people, must-haves and done', () => {
    const raw =
      'An app for my barber called Chair & Comb. Clients should book and pay from their phone. ' +
      'No ads or tracking. Warm paper look. Done when a client books a cut in under two minutes.';
    const result = parseIntake(raw, freshAnswers());
    expect(result.ok).toBe(true);
    expect(result.patch.name).toBe('Chair & Comb');
    expect(result.patch.look).toBe('quiet-paper');
    expect(result.patch.purpose).toContain('Clients should book and pay from their phone');
    expect(result.patch.audience).toBe('A barber.');
    expect(result.patch.mustHaves).toEqual(['phone', 'payments']);
    expect(result.patch.mustNots).toEqual(['no-ads']);
    expect(result.patch.done).toContain('A client books a cut in under two minutes');
    expect(result.found).toEqual(['Name', 'Look', 'What it is for', 'Who it is for', 'Done', 'Must-haves', 'Never']);
    expect(result.missing).toEqual([]);
    expect(result.complete).toBe(true);
    expect(result.nextStep).toBe(9);
    expect(result.truncated).toBe(false);
  });

  it('reads a markdown brief with bullets, a custom must-have and labelled answers', () => {
    const raw = [
      '# Ledger',
      '',
      'Purpose: A quiet expense tracker for freelancers to log receipts and export one clean sheet.',
      'Audience: A freelance designer who keeps receipts in a phone folder.',
      '',
      '## Must-haves',
      '- People can search',
      '- CSV export',
      '',
      '## Never',
      '- No ads or tracking',
      '- No filler copy',
      '',
      'Done looks like: a freelancer logs a receipt in 20 seconds and exports a clean sheet.',
    ].join('\n');
    const result = parseIntake(raw, freshAnswers());
    expect(result.patch.name).toBe('Ledger');
    expect(result.patch.look).toBe('warm-ledger');
    expect(result.patch.purpose).toBe(
      'A quiet expense tracker for freelancers to log receipts and export one clean sheet.',
    );
    expect(result.patch.audience).toBe('A freelance designer who keeps receipts in a phone folder.');
    expect(result.patch.mustHaves).toEqual(['search', 'custom:CSV export']);
    expect(result.patch.mustNots).toEqual(['no-ads', 'no-filler']);
    expect(result.patch.done).toContain('A freelancer logs a receipt in 20 seconds');
    expect(result.complete).toBe(true);
  });

  it('does not invent must-haves from sentences that say no', () => {
    const raw = 'No ads or tracking. No sign-up needed to try it. No card details stored.';
    const result = parseIntake(raw, freshAnswers());
    expect(result.patch.mustHaves).toBeUndefined();
    expect(result.patch.mustNots).toEqual(['no-ads', 'no-signup', 'no-card']);
    expect(result.patch.name).toBeUndefined();
    expect(result.patch.purpose).toBeUndefined();
    expect(result.complete).toBe(false);
    expect(result.nextStep).toBe(0);
    expect(result.found).toEqual(['Look', 'Never']);
    expect(result.missing).toEqual(['Name', 'What it is for', 'Who it is for', 'Must-haves', 'Done']);
  });

  it('reads build options and cuts text that is over the limit', () => {
    const raw = `Extra animations please. Careful pass. ${'A long note. '.repeat(2500)}`;
    const result = parseIntake(raw, freshAnswers());
    expect(result.truncated).toBe(true);
    expect(result.patch.build).toEqual({ pace: 'careful', animations: true });
    expect(raw.length).toBeGreaterThan(INTAKE_MAX_CHARS);
  });

  it('says no to empty or useless text', () => {
    expect(parseIntake('', freshAnswers()).ok).toBe(false);
    expect(parseIntake('   ', freshAnswers()).ok).toBe(false);
  });
});
