// Gate 5: 50-brief corpus, deterministic judge, calibration, held-out split and artifacts.
// Model lane off; no model call.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileFlow, extractBans, judgeCompiled, lintPromptText } from '../src/compiler/index.ts';
import { CORPUS_BRIEFS, DEV_REGRESSION_BRIEFS, GATE5_SEED, HELD_OUT_IDS, REAL_BRIEFS, SYNTHETIC_BRIEFS } from './compiler-gate5.fixtures.ts';

const byId = (id: string) => CORPUS_BRIEFS.find((b) => b.id === id)!;

describe('Gate 5 corpus', () => {
  it('has 50 unique briefs: 9 real with named sources and 41 synthetic with difficulty and domain', () => {
    expect(CORPUS_BRIEFS).toHaveLength(50);
    expect(REAL_BRIEFS).toHaveLength(9);
    expect(SYNTHETIC_BRIEFS).toHaveLength(41);
    expect(new Set(CORPUS_BRIEFS.map((b) => b.id)).size).toBe(50);
    expect(new Set(CORPUS_BRIEFS.map((b) => b.input.idea)).size).toBe(50);
    for (const b of REAL_BRIEFS) {
      expect(b.source).toBe('real');
      expect(b.sourceRef.length).toBeGreaterThan(10);
      expect(b.sourceRef).not.toContain('synthetic');
    }
    for (const b of SYNTHETIC_BRIEFS) {
      expect(b.source).toBe('synthetic');
      expect(b.sourceRef).toContain('synthetic');
      expect(['easy', 'medium', 'hard']).toContain(b.difficulty);
      expect(b.domainCategory.length).toBeGreaterThan(2);
      expect(b.input.idea).toBeTruthy();
    }
  });

  it('covers the ten required domains, both user counts and all three levels', () => {
    const domains = new Set(CORPUS_BRIEFS.map((b) => b.domainCategory));
    for (const d of ['game', 'music library', 'booking', 'team board', 'reading tracker', 'recipe box', 'non-software', 'portfolio', 'event', 'marketplace']) {
      expect(domains.has(d), `missing domain ${d}`).toBe(true);
    }
    expect(new Set(CORPUS_BRIEFS.map((b) => b.users))).toEqual(new Set(['single-user', 'multi-user']));
    expect(new Set(CORPUS_BRIEFS.map((b) => b.level))).toEqual(new Set(['Beginner', 'Builder', 'Pro']));
  });

  it('marks exactly the fixed held-out 10', () => {
    expect(HELD_OUT_IDS).toHaveLength(10);
    expect(CORPUS_BRIEFS.filter((b) => b.heldOut).map((b) => b.id).sort()).toEqual([...HELD_OUT_IDS].sort());
    expect(new Set(HELD_OUT_IDS).size).toBe(10);
  });
});

describe('Gate 5 defects fixed from the 50 briefs', () => {
  it('IRIS is not misclassified as a music library and Signal is not a learning game or multi-user', () => {
    const iris = compileFlow(byId('iris-assistant').input);
    expect(iris.graph.classification.domain).not.toBe('music-library');
    expect(iris.graph.domainPackIds).toEqual(['generic-web-app']);
    const signal = compileFlow(byId('signal-classroom-access').input);
    expect(signal.graph.classification.domain).not.toBe('learning-game');
    expect(signal.graph.domainPackIds).toEqual(['generic-web-app']);
    expect(signal.graph.scaling.label).toBe('single-user');
    expect(signal.lint.pass).toBe(true);
  });

  it('multi-user learning-game no longer leaks the single-user phrase and passes scaling-label', () => {
    const history = compileFlow(byId('history-timeline-quiz').input);
    expect(history.graph.scaling.label).toBe('multi-user');
    expect(history.graph.outputs.promptMd).not.toMatch(/single-user/i);
    expect(history.lint.pass).toBe(true);
    expect(history.lint.blockingFailures).not.toContain('scaling-label');
  });

  it('redirect who text and anti-vision restatement do not trip the echo gate', () => {
    for (const id of ['repair-cafe', 'street-party', 'zotchella-planning']) {
      const { lint } = compileFlow(byId(id).input);
      expect(lint.pass, `${id} should pass all gates`).toBe(true);
      expect(lint.blockingFailures, id).not.toContain('echo-ratio');
    }
    // Echo detector still catches a pasted full who answer into the body.
    const galaxy = compileFlow(byId('galaxy-music-library').input);
    const clone = JSON.parse(JSON.stringify(galaxy));
    const who = clone.graph.answers.find((a: { id: string }) => a.id === 'who').text;
    clone.graph.outputs.promptMd += `\n${who}\n`;
    const judged = judgeCompiled(byId('galaxy-music-library').input, clone);
    expect(judged.rules.find((r) => r.id === 'no-echo')?.pass).toBe(false);
  });

  it('placeholder-free ignores banned placeholder wording, and Galaxy respects its auto-delete ban', () => {
    const wii = compileFlow(byId('wii-portfolio').input);
    expect(wii.lint.pass).toBe(true);
    expect(wii.lint.blockingFailures).not.toContain('placeholder-free');
    // A real placeholder in positive copy still fails the gate.
    const bad = lintPromptText(`${wii.graph.outputs.promptMd}\nTODO: replace this with real copy.\n`, wii.graph.answers, { stylePackIds: wii.graph.stylePackIds });
    expect(bad.blockingFailures).toContain('placeholder-free');
    const galaxy = compileFlow(byId('galaxy-music-library').input);
    const judged = judgeCompiled(byId('galaxy-music-library').input, galaxy);
    expect(judged.rules.find((r) => r.id === 'bans-respected')?.pass).toBe(true);
    expect(extractBans(byId('galaxy-music-library').input.answers.antiVision!)).toContain('auto-delete');
  });

  it('turn 2 dev regressions: an incidental song request does not make an RSVP a music library, and "no software" stays non-software', () => {
    expect(DEV_REGRESSION_BRIEFS).toHaveLength(2);
    for (const d of DEV_REGRESSION_BRIEFS) {
      expect(d.brief.source).toBe('synthetic');
      expect(d.brief.heldOut).toBe(false);
      expect(CORPUS_BRIEFS.some((b) => b.id === d.brief.id)).toBe(false);
    }
    const birthday = compileFlow(DEV_REGRESSION_BRIEFS[0].brief.input);
    expect(birthday.graph.classification.domain).not.toBe('music-library');
    expect(birthday.graph.domainPackIds).not.toContain('music-library');
    expect(birthday.lint.pass).toBe(true);
    const supper = compileFlow(DEV_REGRESSION_BRIEFS[1].brief.input);
    expect(supper.graph.classification.shape).toBe('non-software');
    expect(supper.graph.domainPackIds).toEqual(['generic-web-app']);
    expect(supper.graph.outputs.promptMd).toMatch(/redirect block/i);
    expect(supper.graph.outputs.promptMd).toMatch(/not a software idea/i);
    expect(supper.lint.pass).toBe(true);
    // Same shapes now hold on the held-out briefs, though the fixes were driven by the dev briefs above.
    const wedding = compileFlow(byId('wedding-rsvp').input);
    expect(wedding.graph.classification.domain).not.toBe('music-library');
    expect(wedding.graph.domainPackIds).toEqual(['generic-web-app']);
    const garden = compileFlow(byId('community-garden-supper').input);
    expect(garden.graph.classification.shape).toBe('non-software');
    expect(garden.graph.outputs.promptMd).toMatch(/redirect block/i);
    // Positive software wording still blocks the non-software redirect.
    const positive = compileFlow({ ...DEV_REGRESSION_BRIEFS[1].brief.input, answers: { ...DEV_REGRESSION_BRIEFS[1].brief.input.answers, anythingElseSpecific: 'Real-world event; a small website and an app are required.' } });
    expect(positive.graph.classification.shape).not.toBe('non-software');
  });

  it('each judge rule catches its negative control', () => {
    const b = byId('galaxy-music-library');
    const base = compileFlow(b.input);
    expect(judgeCompiled(b.input, base).pass).toBe(true);
    const check = (ruleId: string, mutate: (c: ReturnType<typeof compileFlow>) => void) => {
      const clone = JSON.parse(JSON.stringify(base));
      mutate(clone);
      const judged = judgeCompiled(b.input, clone);
      expect(judged.rules.find((r) => r.id === ruleId)?.pass, ruleId).toBe(false);
    };
    check('prompt-sections', (c) => { c.graph.outputs.promptMd = c.graph.outputs.promptMd.replace('# 8. SCALING AND CONCURRENCY', '# 8. SCALING'); });
    check('no-echo', (c) => { const who = c.graph.answers.find((a: { id: string }) => a.id === 'who').text; c.graph.outputs.promptMd += `\n${who}\n`; });
    check('no-invented-specifics', (c) => { c.graph.outputs.promptMd += '\nTrusted by 4,200 customers in 12 countries.\n'; });
    check('bans-respected', (c) => { c.graph.architecture.scope.v1.push('Auto-delete runs nightly after every play.'); });
    check('exact-tokens', (c) => { c.graph.outputs.promptMd = c.graph.outputs.promptMd.replaceAll('#120E1E', '#000000'); });
    check('honest-fallback', (c) => {
      c.graph.classification.genericFallback = true;
      c.graph.outputs.promptMd = c.graph.outputs.promptMd.replaceAll('no domain specificity claimed', 'domain matched');
      c.graph.outputs.inferenceJson = c.graph.outputs.inferenceJson.replaceAll('no domain specificity claimed', 'domain matched');
    });
  });
});

describe('Gate 5 artifacts', () => {
  it('writes the corpus, judge calibration, two-run stability and every failure by name', () => {
    const root = join(process.cwd(), 'docs', 'evals', 'gate5');
    for (const file of ['CORPUS.md', 'CALIBRATION.md', 'RESULTS.md', 'RESULTS.json', 'corpus.json', 'DEV-REGRESSIONS.md', 'HELDOUT-BEFORE-AFTER.md', 'turn1-results.json']) {
      expect(existsSync(join(root, file)), file).toBe(true);
    }
    const results = JSON.parse(readFileSync(join(root, 'RESULTS.json'), 'utf8'));
    expect(results.lane).toBe('off');
    expect(results.laneLabel).toBe('Built from Vortex rules. No model lane ran.');
    expect(results.seed).toBe(GATE5_SEED);
    expect(results.corpus).toEqual({ total: 50, real: 9, synthetic: 41 });
    expect(results.stability.runs).toBe(2);
    expect(results.stability.identical).toBe(true);
    expect(results.stability.run1Hash).toBe(results.stability.run2Hash);
    expect(results.briefs).toHaveLength(50);
    expect(results.briefs.every((r: { pass: boolean }) => r.pass)).toBe(true);
    expect(results.distribution.pass).toBe(50);
    expect(results.heldOutIds).toEqual([...HELD_OUT_IDS]);
    expect(results.heldOut.count).toBe(10);
    expect(results.heldOut.pass).toBe(10);
    expect(results.negativeControls).toHaveLength(6);
    expect(results.negativeControls.every((n: { caught: boolean }) => n.caught)).toBe(true);
    expect(results.calibration).toHaveLength(6);
    expect(results.calibration.every((c: { pass: boolean }) => c.pass)).toBe(true);
    expect(results.devRegressions).toHaveLength(2);
    expect(results.devRegressions.every((d: { source: string; inCorpus: boolean; heldOut: boolean; expectationMet: boolean; pass: boolean }) => d.source === 'synthetic' && !d.inCorpus && !d.heldOut && d.expectationMet && d.pass)).toBe(true);
    expect(results.heldOutBeforeAfter).toHaveLength(10);
    expect(results.heldOutBeforeAfter.every((r: { before: { score: number } | null; after: { score: number; pass: boolean } | null }) => r.before?.score === 100 && r.after?.score === 100 && r.after?.pass === true)).toBe(true);
    expect(results.heldOutBeforeAfter.filter((r: { scoreChanged: boolean }) => r.scoreChanged)).toEqual([]);
    const changed = Object.fromEntries(results.heldOutBeforeAfter.filter((r: { classificationChanged: boolean }) => r.classificationChanged).map((r: { id: string; before: { domain: string; shape: string; pack: string }; after: { domain: string; shape: string; pack: string } }) => [r.id, r]));
    expect(changed['wedding-rsvp'].before.pack).toBe('music-library');
    expect(changed['wedding-rsvp'].after.pack).toBe('generic-web-app');
    expect(changed['community-garden-supper'].before.shape).toBe('feed');
    expect(changed['community-garden-supper'].after.shape).toBe('non-software');
    const md = readFileSync(join(root, 'RESULTS.md'), 'utf8');
    expect(md).toContain('Built from Vortex rules. No model lane ran.');
    expect(md).toContain('All 50 briefs pass');
    const corpusMd = readFileSync(join(root, 'CORPUS.md'), 'utf8');
    for (const id of HELD_OUT_IDS) expect(corpusMd).toContain(id);
    expect(corpusMd).toContain('Cloud 9 was not used as a real brief');
  });
});
