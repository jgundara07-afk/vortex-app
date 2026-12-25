import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/v3/extract.ts';
import { emptySession } from '../../src/v3/schema.ts';
import { compileV2 } from '../../src/v2/compileV2.ts';
import { buildModelMessages, callFreeLane, parseModelContent, readFreeLaneConfig } from '../../src/v2/freeLane.ts';
import { inferLocal, mergeModelResult, questionsFor, sessionFromInfer } from '../../src/v2/infer.ts';
import { CATEGORIES, LIBRARY, MAX_CARD_BYTES, categoryCounts } from '../../src/v2/library.ts';
import { rankLibrary } from '../../src/v2/rank.ts';
import { V2_CARDS, cardById, hasCard, resolveCardTokens, type DesignCard } from '../../src/v2/refcards.ts';
import { applyScope, scopeFromFunctions } from '../../src/v2/scope.ts';
import { searchGithubReferences } from '../../src/v2/supplement.ts';

const BARBER = EXAMPLES[0].text;
const BOOKING = 'A booking app for a barber shop: clients pick a chair, book a slot and pay a deposit.';
const MUSIC = 'A music app with playlists, albums and streaming for independent artists.';

function barberSession() {
  const result = inferLocal(BARBER);
  return sessionFromInfer(BARBER, result);
}

describe('v2 slice: local inference and assumptions', () => {
  it('reads a messy idea into brief, functions, stack and questions', () => {
    const result = inferLocal(BARBER);
    expect(result.source).toBe('local');
    expect(result.brief.name).toContain('Chair & Comb');
    expect(result.brief.users.length).toBeGreaterThan(3);
    expect(result.functions).toContain('capture');
    expect(result.functions).toContain('payments');
    expect(['local-web', 'hosted-web', 'cli-node']).toContain(result.stackId);
    expect(result.questions.length).toBeLessThanOrEqual(3);
    expect(hasCard(result.look)).toBe(true);
  });

  it('asks at most three questions and only for missing fields', () => {
    expect(questionsFor({ name: 'N', problem: 'P', users: 'U', goal: 'G' })).toHaveLength(0);
    const questions = questionsFor({ name: '', problem: '', users: '', goal: '' });
    expect(questions).toHaveLength(3);
    expect(questions.map((question) => question.id)).toEqual(['name', 'users', 'goal']);
  });

  it('edits the Scope line back into functions and own adds', () => {
    const session = applyScope(barberSession(), 'Main capture, Payments, Loyalty points for regulars');
    expect(session.functions).toContain('capture');
    expect(session.functions).toContain('payments');
    expect(session.ownAdds).toContain('Loyalty points for regulars');
    expect(scopeFromFunctions(['capture', 'payments'], ['Own thing'])).toBe('Main capture, Payments, Own thing');
  });

  it('merges checked model fields and rejects bad ids', () => {
    const local = inferLocal(BARBER);
    const merged = mergeModelResult(
      local,
      {
        brief: { name: 'Chair & Comb', goal: 'A client books and pays in under two minutes.' },
        functions: ['capture', 'payments', 'not-a-function'],
        look: 'notion',
        stackId: 'not-a-stack',
      },
      'free-model',
    );
    expect(merged.source).toBe('model');
    expect(merged.functions).not.toContain('not-a-function');
    expect(merged.look).toBe('notion');
    expect(merged.stackId).toBe(local.stackId);

    const badLook = mergeModelResult(local, { look: 'not-a-card' }, 'free-model');
    expect(hasCard(badLook.look)).toBe(true);
    expect(badLook.look).toBe(cardById(local.look).id);

    const legacy = mergeModelResult(local, { look: 'warm-ledger' }, 'free-model');
    expect(hasCard(legacy.look)).toBe(true);
  });
});

describe('v2 slice: compiled prompt', () => {
  it('references tokens, components, states, bans, checks, OpenCode first and ends with the screenshot loop', () => {
    const session = barberSession();
    expect(session.build.tool).toBe('opencode');
    const compiled = compileV2(session, 4);
    const prompt = compiled.prompt;
    expect(prompt).toContain('Paste into OpenCode first');
    expect(prompt).toContain('Colour tokens:');
    expect(prompt).toContain('## Part 8 - Screens and states');
    expect(prompt).toContain('Empty');
    expect(prompt).toContain('## Part 11 - Verification');
    expect(prompt).toContain('Acceptance checks');
    expect(prompt).toContain('## Anti-slop law (hard-coded)');
    expect(prompt).toContain('No purple-blue gradients');
    expect(prompt).toContain('## Screenshot delta loop (required, last step)');
    expect(prompt).toContain('./screenshots/');
    expect(prompt).toContain('1440 x 900 and 375 x 812');
    expect(prompt.trim().split('\n').pop()).toContain('delta list');
    expect(compiled.lintPass).toBe(true);
    expect(compiled.parts).toBe(12);
  });

  it('uses library card tokens and mixes one accent from another card', () => {
    const base = barberSession();
    const notion = resolveCardTokens('notion');
    const field = compileV2({ ...base, look: { reference: 'notion', accentFrom: null } }, 4);
    expect(field.prompt).toContain(`Colour tokens: ground ${notion.ground}, surface ${notion.surface}, ink ${notion.ink}, soft ${notion.soft}, accent ${notion.accent}, line ${notion.line}.`);
    expect(field.prompt).toContain('Reference screenshot: public/library/notion.jpg');

    const linear = resolveCardTokens('linear');
    const mixed = compileV2({ ...base, look: { reference: 'notion', accentFrom: 'linear' } }, 4);
    expect(mixed.prompt).toContain(`Mix: accent ${linear.accent} from Linear. Nothing else comes from Linear.`);
    expect(mixed.prompt).toContain(`accent ${linear.accent}, line`);
    expect(mixed.prompt).toContain('public/library/notion.jpg');
    expect(mixed.prompt).not.toContain('public/refs/');
  });

  it('maps old saved look ids to a real library card', () => {
    expect(cardById('quiet-paper').id).toBe('notion');
    expect(cardById('swiss-grid').id).toBe('linear');
    expect(cardById('night-instrument').id).toBe('raycast');
    expect(hasCard(cardById('unknown-style').id)).toBe(true);
  });

  it('scales the prompt with the input dial', () => {
    const session = barberSession();
    const layman = compileV2(session, 0);
    const pro = compileV2(session, 9);
    expect(layman.prompt).toContain('## Build pace - layman');
    expect(layman.prompt).not.toContain('## Pro depth - maxed');
    expect(pro.prompt).toContain('## Pro depth - maxed');
    expect(pro.wordCount).toBeGreaterThan(layman.wordCount);
  });
});

describe('v2 slice: reference library', () => {
  it('has 50+ cards across all ten categories, at least five per category', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(50);
    expect(V2_CARDS).toHaveLength(LIBRARY.length);
    const counts = categoryCounts();
    expect(Object.keys(counts).sort()).toEqual([...CATEGORIES].sort());
    for (const category of CATEGORIES) {
      expect(counts[category]).toBeGreaterThanOrEqual(5);
    }
    const ids = new Set(LIBRARY.map((card) => card.id));
    expect(ids.size).toBe(LIBRARY.length);
  });

  it('gives every card a local real screenshot under 400 KB and full metadata', () => {
    for (const card of V2_CARDS) {
      expect(card.image).toBe(`/library/${card.id}.jpg`);
      expect(existsSync(`public${card.image}`)).toBe(true);
      const bytes = statSync(`public${card.image}`).size;
      expect(bytes).toBeGreaterThan(8000);
      expect(bytes).toBeLessThanOrEqual(MAX_CARD_BYTES);
      expect(card.url.startsWith('https://')).toBe(true);
      expect(card.why.length).toBeGreaterThan(12);
      expect(card.layout.length).toBeGreaterThan(5);
      expect(card.components.length).toBeGreaterThan(5);
      expect(card.stack.length).toBeGreaterThan(3);
      expect(card.palette.ground).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(card.palette.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(card.tokens.displayPx).toBeGreaterThan(0);
      expect(card.tokens.bodyPx).toBeGreaterThan(0);
      expect(card.tokens.spacing).toBeGreaterThan(0);
    }
  });

  it('ranks the whole library per idea: booking and music show different top cards', () => {
    const bookingRanked = rankLibrary(BOOKING, ['bookings', 'payments', 'notifications']);
    const musicRanked = rankLibrary(MUSIC, ['music', 'share']);
    expect(bookingRanked).toHaveLength(LIBRARY.length);
    expect(musicRanked).toHaveLength(LIBRARY.length);
    const bookingTop = bookingRanked.slice(0, 3).map((entry) => entry.card.id);
    const musicTop = musicRanked.slice(0, 3).map((entry) => entry.card.id);
    expect(bookingTop.some((id) => musicTop.includes(id))).toBe(false);
    expect(['booking', 'commerce', 'mobile']).toContain(bookingRanked[0].card.category);
    expect(musicRanked[0].card.category).toBe('music');
    expect(bookingRanked[0].score).toBeGreaterThan(6);
    expect(musicRanked[0].score).toBeGreaterThan(6);
    expect(inferLocal(BOOKING).look).toBe(bookingRanked[0].card.id);
  });

  it('mixes accents in the compiled prompt across library cards', () => {
    const base = barberSession();
    const bookBase = rankLibrary(BOOKING, ['bookings'])[0].card;
    const accent = rankLibrary(MUSIC, ['music'])[0].card;
    const compiled = compileV2({ ...base, look: { reference: bookBase.id, accentFrom: accent.id } }, 4);
    expect(compiled.prompt).toContain(bookBase.name);
    expect(compiled.prompt).toContain(`from ${accent.name}`);
  });

  it('builds a live GitHub card without adding it to the local library', async () => {
    const fake = (async () =>
      new Response(
        JSON.stringify({
          items: [
            {
              full_name: 'acme/slotbook',
              name: 'slotbook',
              html_url: 'https://github.com/acme/slotbook',
              description: 'Open source booking and deposits for small shops.',
              language: 'TypeScript',
              topics: ['booking', 'appointments'],
              stargazers_count: 420,
            },
          ],
        }),
        { status: 200 },
      )) as unknown as typeof fetch;
    const cards = await searchGithubReferences(BOOKING, fake, 3);
    expect(cards).toHaveLength(1);
    const live = cards[0] as DesignCard;
    expect(live.source).toBe('github');
    expect(live.id).toBe('gh-acme-slotbook');
    expect(live.image).toBe('https://opengraph.githubassets.com/1/acme/slotbook');
    expect(live.why).toContain('booking');
    expect(live.category).toBe('booking');
    expect(live.palette.accent).toBe('#3178C6');
    expect(hasCard(live.id)).toBe(false);
    expect(LIBRARY.some((card) => card.id === live.id)).toBe(false);

    const empty = await searchGithubReferences('a', fake);
    expect(empty).toEqual([]);
    await expect(
      searchGithubReferences(
        BOOKING,
        (async () => {
          throw new Error('offline');
        }) as unknown as typeof fetch,
      ),
    ).rejects.toThrow('offline');
    await expect(searchGithubReferences(BOOKING, (async () => new Response('no', { status: 503 })) as unknown as typeof fetch)).rejects.toThrow('503');
  });
});

describe('v2 slice: optional free lane', () => {
  it('reads env when present and returns null when absent', () => {
    expect(readFreeLaneConfig({})).toBeNull();
    const direct = readFreeLaneConfig({ VORTEX_FREE_MODEL_URL: 'http://localhost:11434/v1', VORTEX_FREE_MODEL: 'qwen' });
    expect(direct?.url).toBe('http://localhost:11434/v1/chat/completions');
    expect(direct?.model).toBe('qwen');
    expect(direct?.key).toBeUndefined();
    const ollama = readFreeLaneConfig({ OLLAMA_HOST: '127.0.0.1:11434' });
    expect(ollama?.url).toBe('http://127.0.0.1:11434/v1/chat/completions');
    const openrouter = readFreeLaneConfig({ OPENROUTER_API_KEY: 'x' });
    expect(openrouter?.url).toContain('openrouter.ai');
  });

  it('parses JSON model output and rejects prose', () => {
    expect(parseModelContent('```json\n{"look":"raycast"}\n```')).toEqual({ look: 'raycast' });
    expect(parseModelContent('no json here')).toBeNull();
    expect(buildModelMessages('idea')[0].content).toContain('JSON');
  });

  it('uses the free lane when it replies and falls back to local on failure', async () => {
    const local = inferLocal(BARBER);
    const config = { url: 'http://model.test/v1/chat/completions', model: 'free', label: 'free' };
    const okFetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"brief":{"name":"Chair & Comb"},"functions":["capture","payments"],"look":"notion","stackId":"hosted-web"}' } }],
        }),
        { status: 200 },
      )) as unknown as typeof fetch;
    const ok = await callFreeLane(BARBER, local, config, okFetch);
    expect(ok.ok).toBe(true);
    expect(ok.result.source).toBe('model');
    expect(ok.result.look).toBe('notion');

    const badFetch = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch;
    const bad = await callFreeLane(BARBER, local, config, badFetch);
    expect(bad.ok).toBe(false);
    expect(bad.result).toEqual(local);

    const throwFetch = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const thrown = await callFreeLane(BARBER, local, config, throwFetch);
    expect(thrown.ok).toBe(false);
    expect(thrown.result).toEqual(local);
    const none = await callFreeLane(BARBER, local, null);
    expect(none.ok).toBe(false);
    expect(none.result).toEqual(local);
  });

  it('keeps a session valid for the reused schema and lands on ranked library cards', () => {
    const first = inferLocal(EXAMPLES[1].text);
    const built = sessionFromInfer(EXAMPLES[1].text, first, emptySession());
    expect(built.version).toBe(3);
    expect(hasCard(built.look.reference)).toBe(true);
    const music = inferLocal(MUSIC);
    const musicSession = sessionFromInfer(MUSIC, music, emptySession());
    expect(cardById(musicSession.look.reference).category).toBe('music');
  });
});
