// Gate 2 turn 1 tests: dump-first flow, readback provenance, three directions, palette three ways,
// Pro axes and the multi-user / single-user scaling label gates. All fixtures, no model lane.
import { describe, expect, it } from 'vitest';
import {
  compileFlow,
  parseDump,
  mergeDumpIntoAnswers,
  buildSignalReadback,
  buildDirections,
  parseCustomHexes,
  describePalette,
  extractPaletteFromPixels,
  buildStylePack,
  proAxesFor,
  buildScalingPlan,
  lintPromptText,
  type CompileInput,
} from '../src/compiler/index.ts';
import { HELD_OUT, MUSIC_PICKS } from './compiler-slice2.fixtures.ts';

const GOLDEN: CompileInput = {
  idea: 'a video game that can teach me anything really easily and fun.',
  answers: {
    idea: 'a video game that can teach me anything really easily and fun.',
    build: 'a video game that can teach me anything really easily and fun.',
    who: 'me and other students who have a hard time studying hard things.',
    features: 'get me excited and happy to play, make it easy to study in small segments, reward good results without penalizing bad ones, purely additive not subtractive, think Krillion as the perfect example.',
    look: 'simple, pixel art, Super Nintendo or Sega Genesis peak.',
    success: 'teaches anything easily and fun, looks appealing and aesthetic, shareable with friends, catchy theme or idea.',
    antiVision: 'no filler.',
    skill: 'Beginner.',
    time: 'one day.',
    name: '',
    anythingElseSpecific: 'studying data science, AI engineering, consulting, and chromatic music theory; browser on desktop and phone; data saved on this device to start.',
  },
  picks: { cardId: 'c1', paletteId: 'galaxy-night', fontId: 'space-grotesk', materialId: 'star-depth', compositionId: 'center', motionId: 'standard', tasteIds: [] },
};

export const MULTI_USER: CompileInput = {
  idea: 'a team task board where 500 people sign in and upload files with realtime comments',
  answers: {
    idea: 'a team task board where 500 people sign in and upload files with realtime comments',
    who: 'our team of 500 people across three offices',
    features: 'Create tasks, assign owners, upload attachments, comment in realtime, filter by project and see an activity feed.',
    look: 'minimal utility, calm and clear',
    success: 'Fifty people use it at the same time and every task change appears for everyone within two seconds.',
    antiVision: 'No ads, no tracking.',
    skill: 'Builder',
    time: 'one day',
    anythingElseSpecific: 'Every person has an account; data is shared per workspace.',
  },
};

export const SINGLE_USER: CompileInput = {
  idea: 'a private reading tracker for my own books',
  answers: {
    idea: 'a private reading tracker for my own books',
    who: 'Me, one reader on my own laptop',
    features: 'Add books, log pages read each day, keep notes and quotes, show a finished shelf and reading streak.',
    look: 'minimal utility, paper and ink, calm',
    success: 'I log a book and three reading sessions, reload and nothing is lost.',
    antiVision: 'No accounts, no social feed, no cloud sync.',
    skill: 'Beginner',
    time: 'one day',
    anythingElseSpecific: 'Saved on this device only, no login.',
  },
};

const DUMP = `Build me a small team board for our 500-person studio, everyone signs in and uploads screenshots with realtime comments. Think https://example.com/board and reference shot-board.png.
Who it is for: our team of 500 people.
It should let people create tasks, upload files and comment in realtime.
Look: minimal utility, calm and clear.
Done when fifty people use it at once and changes show in two seconds.
Never add ads. I am a Builder. Time is one day.`;

describe('Gate 2: dump-first flow', () => {
  it('fills answers from a messy dump with an exact quote span and skips those questions', () => {
    const parsed = parseDump(DUMP);
    expect(parsed.fills.length).toBeGreaterThanOrEqual(4);
    for (const fill of parsed.fills) {
      expect(DUMP).toContain(fill.quote);
      expect(fill.value.length).toBeGreaterThan(2);
      expect(fill.rule.length).toBeGreaterThan(2);
    }
    const merged = mergeDumpIntoAnswers({ idea: DUMP, who: '', features: '', look: '', success: '', not: '', skill: '', time: '', specifics: '' }, parsed);
    expect(merged.applied.length).toBeGreaterThanOrEqual(4);
    expect(merged.answers.who).toContain('500');
    expect(merged.answers.time).toBe('one day');
  });

  it('captures links and named images as notes only, with no fetch', () => {
    const parsed = parseDump(DUMP);
    expect(parsed.links.map((l) => l.url)).toContain('https://example.com/board');
    expect(parsed.imageNotes.map((i) => i.url)).toContain('shot-board.png');
    expect(parsed.links[0].label).toMatch(/not fetched/i);
    expect(parsed.imageNotes[0].label).toMatch(/not decoded/i);
  });
});

describe('Gate 2: signal readback with provenance and recompile', () => {
  it('splits understood, assumed and unknown with provenance and dump quotes', () => {
    const parsed = parseDump(DUMP);
    const merged = mergeDumpIntoAnswers(MULTI_USER.answers ?? {}, parsed);
    const input: CompileInput = { ...MULTI_USER, answers: { ...MULTI_USER.answers, ...merged.answers } };
    const { graph } = compileFlow(input);
    const board = buildSignalReadback(graph, parsed);
    expect(board.understood.length).toBeGreaterThan(0);
    expect(board.assumed.length).toBeGreaterThan(0);
    expect(board.unknown.length).toBeGreaterThan(0);
    const whoLine = board.understood.find((l) => l.id === 'answer.who');
    expect(whoLine?.provenance).toBe('dump');
    expect(whoLine?.quote).toBeTruthy();
    expect(DUMP).toContain(whoLine!.quote!);
    const all = [...board.understood, ...board.assumed, ...board.unknown];
    expect(all.every((l) => typeof l.provenance === 'string' && l.provenance.length > 0 && l.detail.length > 0)).toBe(true);
  });

  it('editing a readback line changes the recompiled graphs', () => {
    const before = compileFlow(SINGLE_USER);
    const edited = compileFlow({ ...SINGLE_USER, answers: { ...SINGLE_USER.answers, who: 'Two readers sharing one laptop' } });
    expect(before.graph.outputs.promptMd).not.toBe(edited.graph.outputs.promptMd);
    expect(edited.graph.answers.find((a) => a.id === 'who')?.text).toBe('Two readers sharing one laptop');
    const board = buildSignalReadback(edited.graph);
    expect(board.understood.find((l) => l.id === 'answer.who')?.value).toBe('Two readers sharing one laptop');
  });
});

describe('Gate 2: three coherent directions', () => {
  it('gives exactly three concept-distinct directions with stances, trade-off and one recommended reason', () => {
    const { graph } = compileFlow(GOLDEN);
    const { directions } = buildDirections(graph);
    expect(directions).toHaveLength(3);
    expect(new Set(directions.map((d) => d.stylePackId)).size).toBe(3);
    expect(new Set(directions.map((d) => d.screenArchetype)).size).toBeGreaterThanOrEqual(2);
    expect(new Set(directions.map((d) => d.typeStance)).size).toBe(3);
    expect(directions.filter((d) => d.recommended)).toHaveLength(1);
    const rec = directions.find((d) => d.recommended)!;
    expect(rec.reason.length).toBeGreaterThan(20);
    for (const d of directions) {
      expect(d.summary.length).toBeGreaterThan(10);
      expect(d.layoutStance.length).toBeGreaterThan(3);
      expect(d.tradeoff.length).toBeGreaterThan(10);
      expect(d.screenArchetype.length).toBeGreaterThan(3);
    }
  });

  it('obeys explicit colour bans and gives non-software briefs no directions', () => {
    const bannedInput: CompileInput = { ...SINGLE_USER, answers: { ...SINGLE_USER.answers, antiVision: 'No purple anywhere' } };
    const { graph } = compileFlow(bannedInput);
    const { directions } = buildDirections(graph);
    expect(directions).toHaveLength(3);
    expect(directions.some((d) => /purple|violet/i.test(buildStylePack(d.stylePackId).aestheticSummary + buildStylePack(d.stylePackId).tokens.map((t) => t.hex).join(' ')))).toBe(false);
    const cinema = HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema')!;
    const non = compileFlow(cinema.input);
    expect(non.graph.architecture.redirect?.length).toBeGreaterThan(0);
    expect(buildDirections(non.graph).directions).toEqual([]);
    expect(buildDirections(non.graph).hiddenReason).toMatch(/not a software idea/i);
  });
});

describe('Gate 2: palette three ways with provenance', () => {
  it('custom hex accepts explicit hexes and fills missing roles from the style pack', () => {
    expect(parseCustomHexes('#102A2E #F4EFE6 #E4572E').tokens.map((t) => t.hex)).toContain('#102A2E');
    const { graph, lint } = compileFlow({ ...SINGLE_USER, paletteInput: { mode: 'custom-hex', value: '#102A2E #F4EFE6 #E4572E #FFC857' } });
    expect(graph.design.paletteMode).toBe('custom-hex');
    const prov = graph.design.paletteProvenance ?? [];
    expect(prov).toHaveLength(graph.design.tokens.length);
    expect(prov.every((p) => (p.provenance === 'explicit' || p.provenance === 'style-pack') && p.source.length > 0)).toBe(true);
    expect(prov.some((p) => p.provenance === 'explicit')).toBe(true);
    expect(graph.design.tokens.map((t) => t.hex)).toContain('#102A2E');
    expect(graph.outputs.promptMd).toContain('Palette provenance');
    expect(lint.checks.find((c) => c.id === 'palette-provenance')?.pass).toBe(true);
    expect(lint.pass).toBe(true);
  });

  it('described words resolve to hex tokens with source labels, not vibes', () => {
    const { graph, lint } = compileFlow({ ...SINGLE_USER, paletteInput: { mode: 'describe', value: 'warm cream background, charcoal text, coral button' } });
    expect(graph.design.paletteMode).toBe('describe');
    expect(graph.design.tokens.every((t) => /^#[0-9A-F]{6}$/i.test(t.hex))).toBe(true);
    const prov = graph.design.paletteProvenance ?? [];
    expect(prov.find((p) => p.name === 'ground')?.provenance).toBe('explicit');
    expect(prov.find((p) => p.name === 'ink')?.provenance).toBe('explicit');
    expect(prov.find((p) => p.name === 'accent')?.provenance).toBe('explicit');
    expect(prov.every((p) => p.source.length > 0)).toBe(true);
    expect(describePalette('mossy green background with ink text').tokens.length).toBeGreaterThanOrEqual(4);
    expect(lint.checks.find((c) => c.id === 'palette-provenance')?.pass).toBe(true);
  });

  it('extracted pixels give labelled values with cluster source and style-pack fallback', () => {
    const pixels: number[] = [];
    const push = (r: number, g: number, b: number, n: number) => { for (let i = 0; i < n; i++) pixels.push(r, g, b, 255); };
    push(16, 42, 46, 40);   // dark teal ground
    push(244, 239, 230, 25); // cream ink
    push(228, 87, 46, 10);  // orange accent
    const { graph, lint } = compileFlow({ ...SINGLE_USER, paletteInput: { mode: 'extract', value: pixels, imageName: 'fixture.png' } });
    expect(graph.design.paletteMode).toBe('extract');
    const prov = graph.design.paletteProvenance ?? [];
    expect(prov.length).toBe(graph.design.tokens.length);
    expect(prov.some((p) => p.provenance === 'explicit' && /image: fixture\.png cluster/.test(p.source))).toBe(true);
    expect(prov.every((p) => (p.provenance === 'explicit' || p.provenance === 'style-pack') && p.source.length > 0)).toBe(true);
    expect(lint.checks.find((c) => c.id === 'palette-provenance')?.pass).toBe(true);
    expect(extractPaletteFromPixels([], 'minimal-utility').paletteProvenance?.every((p) => p.provenance === 'style-pack')).toBe(true);
  });
});

describe('Gate 2: Pro axes only for shipped packs', () => {
  it('exposes implemented axes and hides unimplemented ones, without fakes', () => {
    const minimal = proAxesFor(buildStylePack('minimal-utility'));
    expect(minimal.axes.length).toBeGreaterThanOrEqual(5);
    expect(minimal.axes.every((a) => a.implemented === true && a.value.length > 0)).toBe(true);
    expect(minimal.axes.some((a) => a.id === 'tokens')).toBe(true);
    expect(minimal.axes.some((a) => a.id === 'pixel-assets')).toBe(false);
    expect(minimal.hidden).toEqual(expect.arrayContaining(['Component recipes', 'Charts and data display', 'Pixel tile and sprite pipeline']));
    const pixel = proAxesFor(buildStylePack('pixel-16bit'));
    expect(pixel.axes.some((a) => a.id === 'pixel-assets')).toBe(true);
    expect(pixel.hidden).toEqual(expect.arrayContaining(['Component recipes', 'Generated illustration set']));
    expect(pixel.hidden).not.toContain('Pixel tile and sprite pipeline');
  });
});

describe('Gate 2: multi-user scaling vs single-user label gates both ways', () => {
  it('multi-user brief gets PostgreSQL, Redis, queue, cache keys, indexes, pagination, rate limits, pooling, object storage, observability, load test and cost caps; never the single-user label', () => {
    const plan = buildScalingPlan({ text: MULTI_USER.idea ?? '', domainPack: 'generic-web-app', shape: 'tracker' });
    expect(plan.label).toBe('multi-user');
    expect(plan.asks.map((a) => a.id)).toEqual(expect.arrayContaining(['concurrent', 'ratio', 'realtime', 'uploads', 'auth', 'data']));
    const { graph, lint } = compileFlow(MULTI_USER);
    expect(graph.scaling.label).toBe('multi-user');
    expect(graph.scaling.label).not.toBe('single-user');
    expect(graph.outputs.promptMd).toContain('# 8. SCALING AND CONCURRENCY');
    expect(graph.outputs.promptMd).toContain('Scaling label: multi-user.');
    expect(graph.outputs.inferenceJson).toMatch(/"label":\s*"multi-user"/);
    for (const term of ['multi-user', 'PostgreSQL', 'Redis', 'queue', 'retries', 'idempotency', 'Cache key', 'TTL', 'invalidation', 'Index', 'Pagination', 'Rate limit', 'Connection pooling', 'Stateless API', 'Object storage', 'Observability', 'Load test', 'Cost cap']) {
      expect(graph.outputs.promptMd.toLowerCase(), term).toContain(term.toLowerCase());
    }
    expect(graph.outputs.promptMd).not.toMatch(/Scaling label: single-user\./);
    expect(graph.outputs.promptMd).not.toMatch(/single-user/i);
    expect(graph.outputs.promptMd).not.toMatch(/SQLite/i);
    expect(graph.outputs.inferenceJson).not.toMatch(/single-user/i);
    expect(lint.checks.find((c) => c.id === 'scaling-label')?.pass).toBe(true);
    expect(lint.pass).toBe(true);
  });

  it('single-user brief stays SQLite and labelled single-user; never the multi-user label', () => {
    const plan = buildScalingPlan({ text: SINGLE_USER.idea ?? '', domainPack: 'generic-web-app', shape: 'tracker' });
    expect(plan.label).toBe('single-user');
    const { graph, lint } = compileFlow(SINGLE_USER);
    expect(graph.scaling.label).toBe('single-user');
    expect(graph.outputs.promptMd).toContain('Scaling label: single-user.');
    expect(graph.outputs.promptMd).toMatch(/SQLite/);
    expect(graph.outputs.promptMd).not.toMatch(/Scaling label: multi-user\./);
    expect(graph.outputs.inferenceJson).toMatch(/"label":\s*"single-user"/);
    expect(graph.outputs.inferenceJson).not.toMatch(/"label":\s*"multi-user"/);
    expect(graph.outputs.architectureMd).not.toMatch(/PostgreSQL|Redis/);
    expect(graph.outputs.promptMd).not.toMatch(/Scaling label: multi-user\./);
    expect(lint.checks.find((c) => c.id === 'scaling-label')?.pass).toBe(true);
    expect(lint.pass).toBe(true);
  });

  it('text gate rejects a mismatched label both ways', () => {
    const multi = compileFlow(MULTI_USER);
    const goodMulti = lintPromptText(multi.graph.outputs.promptMd, multi.graph.answers, { stylePackIds: multi.graph.stylePackIds });
    const badMulti = lintPromptText(multi.graph.outputs.promptMd.replace('Scaling label: multi-user.', 'Scaling label: single-user.'), multi.graph.answers, { stylePackIds: multi.graph.stylePackIds });
    expect(goodMulti.checks.find((c) => c.id === 'template-order')?.pass).toBe(true);
    const single = compileFlow(SINGLE_USER);
    expect(single.lint.checks.find((c) => c.id === 'scaling-label')?.detail).toMatch(/Single-user label/);
    expect(badMulti.checks.find((c) => c.id === 'sections-complete')).toBeTruthy();
  });

  it('existing golden, held-out and non-software briefs still pass their gates with the new section', () => {
    const golden = compileFlow(GOLDEN);
    expect(golden.graph.scaling.label).toBe('single-user');
    expect(golden.lint.pass).toBe(true);
    expect(golden.lint.checks.find((c) => c.id === 'scaling-label')?.pass).toBe(true);
    expect(golden.graph.outputs.promptMd).toContain('# 8. SCALING AND CONCURRENCY');
    const music = compileFlow({ ...HELD_OUT.find((f) => f.id === 'heldout-music-vinyl')!.input, picks: MUSIC_PICKS });
    expect(music.lint.pass).toBe(true);
    expect(music.graph.scaling.label).toBe('single-user');
    const booking = compileFlow(HELD_OUT.find((f) => f.id === 'heldout-booking-barber')!.input);
    expect(booking.lint.pass).toBe(true);
    expect(booking.graph.scaling.label).toBe('single-user');
    const cinema = compileFlow(HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema')!.input);
    expect(cinema.lint.pass).toBe(true);
    expect(cinema.graph.scaling.label).toBe('single-user');
    expect(cinema.graph.outputs.promptMd).toMatch(/not a software idea|redirect block/i);
    // A non-software brief never gets a design screen or palette override.
    const nonWithPalette = compileFlow({ ...HELD_OUT.find((f) => f.id === 'heldout-non-software-cinema')!.input, paletteInput: { mode: 'custom-hex', value: '#102A2E #F4EFE6' } });
    expect(nonWithPalette.graph.design.paletteMode).toBeUndefined();
  });
});
