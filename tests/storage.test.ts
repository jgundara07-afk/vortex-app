import { beforeEach, describe, expect, it } from 'vitest';
import { HOUSE_RULES } from '../src/content/questions';
import {
  STORAGE_KEY,
  answersComplete,
  continueHint,
  freshAnswers,
  freshState,
  hasAnswers,
  isStepValid,
  loadState,
  sanitizeAnswers,
  saveState,
} from '../src/engine/storage';
import type { Answers, AppState } from '../src/types';

class MemoryStorage {
  private map = new Map<string, string>();
  throwOnSet = false;

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw new Error('QuotaExceededError');
    this.map.set(key, String(value));
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

let memory: MemoryStorage;

beforeEach(() => {
  memory = new MemoryStorage();
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = memory;
});

const valid: Answers = {
  name: 'Chair & Comb',
  look: 'quiet-paper',
  purpose: 'A booking page for a barber with one chair so clients can book a cut without texting.',
  audience: 'A barber with one chair.',
  mustHaves: ['sign-in', 'phone'],
  mustNots: ['no-ads'],
  done: 'a client books and pays from their phone in under two minutes.',
  rules: HOUSE_RULES.map((rule) => rule.id),
  clarify: {},
  build: { pace: 'balanced', animations: false },
};

describe('answers and steps', () => {
  it('starts dark, empty, on one project, with every house rule on and balanced build options', () => {
    const fresh = freshAnswers();
    expect(fresh.name).toBe('');
    expect(fresh.look).toBeNull();
    expect(fresh.clarify).toEqual({});
    expect(fresh.build).toEqual({ pace: 'balanced', animations: false });
    expect(fresh.rules).toHaveLength(HOUSE_RULES.length);
    expect(HOUSE_RULES).toHaveLength(14);
    expect(answersComplete(fresh)).toBe(false);
    expect(answersComplete(valid)).toBe(true);
    expect(freshState().theme).toBe('dark');
    expect(hasAnswers(fresh)).toBe(false);
    expect(hasAnswers(valid)).toBe(true);
  });

  it('validates each of the ten steps and gives a plain hint when it is not ready', () => {
    const empty = freshAnswers();
    expect(isStepValid(0, empty)).toBe(false);
    expect(continueHint(0, empty)).toBe('Write a name to continue.');
    expect(isStepValid(1, empty)).toBe(false);
    expect(continueHint(1, empty)).toBe('Pick one look to continue.');
    expect(isStepValid(2, empty)).toBe(false);
    expect(continueHint(2, empty)).toBe('Write one plain sentence to continue.');
    expect(isStepValid(3, empty)).toBe(false);
    expect(continueHint(3, empty)).toBe('Describe who it is for to continue.');
    expect(isStepValid(4, empty)).toBe(false);
    expect(continueHint(4, empty)).toBe('Pick at least one must-have to continue.');
    expect(isStepValid(5, empty)).toBe(true);
    expect(continueHint(5, empty)).toBe('');
    expect(isStepValid(6, empty)).toBe(false);
    expect(continueHint(6, empty)).toBe('Write one result you could check.');
    expect(isStepValid(7, empty)).toBe(true);
    expect(continueHint(7, empty)).toBe('');
    expect(isStepValid(8, empty)).toBe(true);
    expect(isStepValid(9, empty)).toBe(false);

    expect(isStepValid(0, valid)).toBe(true);
    expect(isStepValid(1, valid)).toBe(true);
    expect(isStepValid(2, valid)).toBe(true);
    expect(isStepValid(3, valid)).toBe(true);
    expect(isStepValid(4, valid)).toBe(true);
    expect(isStepValid(5, valid)).toBe(true);
    expect(isStepValid(6, valid)).toBe(true);
    expect(isStepValid(7, valid)).toBe(true);
    expect(isStepValid(8, valid)).toBe(true);
    expect(isStepValid(9, valid)).toBe(true);
    expect(continueHint(9, valid)).toBe('');
  });
});

describe('sanitizeAnswers', () => {
  it('keeps real answers, quick answers and build options, drops junk and clamps lengths', () => {
    const clean = sanitizeAnswers({
      name: 'x'.repeat(100),
      look: 'neon-vaporwave',
      purpose: 'p'.repeat(900),
      audience: 42,
      mustHaves: ['sign-in', 'sign-in', 'bogus', 'custom:Text reminders', 9, 'payments'],
      mustNots: ['no-ads', 'nope', 'custom:No pop-ups'],
      done: 'd'.repeat(900),
      rules: ['plain-words', 'made-up-rule', 'no-secrets'],
      clarify: { 'sign-in-link': false, 'conflict-offline-payments': true, bad: 'yes', x: 3 },
      build: { pace: 'turbo', animations: true },
    });
    expect(clean.look).toBeNull();
    expect(clean.name).toHaveLength(60);
    expect(clean.purpose).toHaveLength(500);
    expect(clean.done).toHaveLength(500);
    expect(clean.audience).toBe('');
    expect(clean.mustHaves).toEqual(['sign-in', 'custom:Text reminders', 'payments']);
    expect(clean.mustNots).toEqual(['no-ads', 'custom:No pop-ups']);
    expect(clean.rules).toEqual(['plain-words', 'no-secrets']);
    expect(clean.clarify).toEqual({ 'sign-in-link': false, 'conflict-offline-payments': true });
    expect(clean.build).toEqual({ pace: 'balanced', animations: true });
  });

  it('returns fresh answers for anything that is not an object', () => {
    expect(sanitizeAnswers(null)).toEqual(freshAnswers());
    expect(sanitizeAnswers('nope')).toEqual(freshAnswers());
    expect(sanitizeAnswers({ rules: 'all' }).rules).toEqual(freshAnswers().rules);
  });
});

describe('state persistence', () => {
  it('round-trips a running loop, the theme and the build options', () => {
    const state: AppState = {
      view: 'loop',
      step: 9,
      answers: { ...valid, clarify: { scope: false }, build: { pace: 'careful', animations: true } },
      loop: { turnIndex: 7, mode: 'manual' },
      theme: 'light',
    };
    saveState(state);
    expect(loadState()).toEqual(state);
  });

  it('round-trips the interop screen', () => {
    const state: AppState = {
      view: 'interop',
      step: 9,
      answers: valid,
      loop: { turnIndex: 20, mode: 'auto' },
      theme: 'dark',
    };
    saveState(state);
    expect(loadState()).toEqual(state);
  });

  it('falls back cleanly for missing or broken storage and defaults the theme to dark', () => {
    expect(loadState()).toBeNull();
    memory.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toBeNull();
    memory.setItem(STORAGE_KEY, 'null');
    expect(loadState()).toBeNull();
    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({ view: 'wizard', step: 2, answers: valid, loop: null, theme: 'neon' }),
    );
    expect(loadState()?.theme).toBe('dark');
    expect(loadState()?.answers.build).toEqual({ pace: 'balanced', animations: false });
  });

  it('sends an unfinished spec back to the wizard instead of an empty loop', () => {
    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({ view: 'loop', step: 9, answers: freshAnswers(), loop: { turnIndex: 4, mode: 'auto' }, theme: 'dark' }),
    );
    const loaded = loadState();
    expect(loaded?.view).toBe('wizard');
    expect(loaded?.step).toBe(8);
    expect(loaded?.loop).toEqual({ turnIndex: 4, mode: 'auto' });
  });

  it('clamps bad steps and loop values', () => {
    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({ view: 'loop', step: 99, answers: valid, loop: { turnIndex: -5, mode: 'turbo' } }),
    );
    const loaded = loadState();
    expect(loaded?.step).toBe(9);
    expect(loaded?.loop).toEqual({ turnIndex: 0, mode: 'auto' });

    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({ view: 'somewhere', step: -3, answers: valid, loop: { turnIndex: 2.7, mode: 'manual' } }),
    );
    const second = loadState();
    expect(second?.view).toBe('wizard');
    expect(second?.step).toBe(0);
    expect(second?.loop).toEqual({ turnIndex: 2, mode: 'manual' });
  });

  it('keeps working in memory when storage is full', () => {
    memory.throwOnSet = true;
    expect(() => saveState(freshState())).not.toThrow();
    expect(loadState()).toBeNull();
  });
});
