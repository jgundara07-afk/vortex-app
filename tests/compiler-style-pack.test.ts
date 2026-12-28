// Gate 1 slice 2 turn 2 tests plus Gate 6 avalanche-ink: thirteen deep style packs. Fixture proof only; no model lane.
import { describe, expect, it } from 'vitest';
import {
  STYLE_SPECS,
  SHIPPED_STYLE_PACK_IDS,
  buildStylePack,
  chooseStylePack,
  compileFlow,
  extractSignals,
  normalizeAnswers,
  provenanceProblems,
  proAxesFor,
  lintPromptText,
  styleSpecById,
  type StyleSpec,
} from '../src/compiler/index.ts';

const CUES: Record<string, string> = {
  'red-black-beige': 'red, black and beige museum reliquary',
  'analog-hardware': 'analog synth panel with knobs',
  'editorial-paper': 'editorial paper magazine look',
  'dark-calm': 'dark calm night look',
  'bright-playful': 'bright playful and cheerful',
  'brutalist': 'brutalist poster with raw concrete',
  'minimal-utility': 'minimal utility scandinavian calm',
  'cinematic': 'cinematic widescreen film noir',
  'handmade': 'handmade craft paper workshop',
  'retro-computer': 'retro computer beige desktop',
  'swiss-editorial': 'swiss editorial grid poster',
  'avalanche-ink': 'black-ink, weathered-print, goggles, maximum three UI colors',
};

const neutralInput = (look: string, idea = 'a simple todo tracker') => ({
  idea,
  answers: { idea, who: 'me', features: 'tasks and lists', look, success: 'tasks work and survive a reload', antiVision: 'no filler', skill: 'Beginner', time: 'one day', anythingElseSpecific: '' },
});

const largeOnly = (use: string) => /large|non-text|below 4\.5/i.test(use);

describe('Gate 1 slice 2 turn 2 plus Gate 6: thirteen shipped style packs', () => {
  it('ships thirteen packs: pixel-16bit plus twelve deep specs, including red-black-beige and avalanche-ink', () => {
    expect(SHIPPED_STYLE_PACK_IDS).toHaveLength(13);
    expect(new Set(SHIPPED_STYLE_PACK_IDS).size).toBe(13);
    expect(SHIPPED_STYLE_PACK_IDS[0]).toBe('pixel-16bit');
    expect(SHIPPED_STYLE_PACK_IDS).toContain('red-black-beige');
    expect(SHIPPED_STYLE_PACK_IDS).toContain('avalanche-ink');
    expect(SHIPPED_STYLE_PACK_IDS).not.toContain('default-clean');
    expect(STYLE_SPECS.map((s) => s.id)).toEqual(SHIPPED_STYLE_PACK_IDS.slice(1));
    expect(styleSpecById('red-black-beige')?.aestheticName).toMatch(/Red-black-beige/);
  });

  it('every pack carries references, tokens with computed contrast, type roles, layout, material, motion, effects, sound, bans, compatibility conflicts, screenshot check and one eval brief', () => {
    const palettes = new Set<string>();
    for (const spec of STYLE_SPECS) {
      const d = buildStylePack(spec.id);
      const where = spec.id;
      expect(d.packId, where).toBe(spec.id);
      expect(d.packVersion, where).toBe(1);
      expect(d.fallbackLabel, where).toMatch(new RegExp(spec.id));
      expect(d.aestheticName.length, where).toBeGreaterThan(4);
      expect(d.aestheticSummary.split(/\s+/).length, where).toBeGreaterThanOrEqual(15);
      // Tokens and contrast. Avalanche-ink is the one hard-capped three-colour pack.
      if (spec.maxUiColors) {
        expect(d.maxUiColors, where).toBe(spec.maxUiColors);
        expect(d.tokens.length, where).toBe(spec.maxUiColors);
        expect(d.tokens.length, where).toBeLessThanOrEqual(3);
      } else {
        expect(d.maxUiColors, where).toBeUndefined();
        expect(d.tokens.length, where).toBeGreaterThanOrEqual(4);
      }
      expect(new Set(d.tokens.map((t) => t.hex)).size, `${where} unique hexes`).toBe(d.tokens.length);
      palettes.add(d.tokens.map((t) => `${t.name}${t.hex}`).join(','));
      expect(d.contrastPairs.length, where).toBeGreaterThanOrEqual(4);
      const body = d.contrastPairs.filter((p) => !largeOnly(p.use));
      expect(body.length, `${where} body pairs`).toBeGreaterThanOrEqual(3);
      for (const p of body) expect(parseFloat(p.ratio), `${where}: ${p.pair} ${p.ratio}`).toBeGreaterThanOrEqual(4.5);
      for (const p of d.contrastPairs) expect(p.ratio, `${where}: ${p.pair}`).toMatch(/^\d+\.\d{2}:1$/);
      // Type roles.
      expect(d.typography.map((t) => t.role), where).toEqual(expect.arrayContaining(['Display', 'Body', 'Label']));
      for (const t of d.typography) {
        expect(t.font.length, where).toBeGreaterThan(2);
        expect(t.licence.length, where).toBeGreaterThan(3);
        expect(t.usage.length, where).toBeGreaterThan(10);
        expect(t.fallback.length, where).toBeGreaterThan(2);
      }
      // Rules per axis.
      for (const [key, list] of Object.entries({ layout: d.layout, rendering: d.rendering, material: d.material, motion: d.motion, effects: d.effects, sound: d.sound, bans: d.bans })) {
        expect(list.length, `${where} ${key}`).toBeGreaterThanOrEqual(key === 'sound' || key === 'effects' ? 1 : 2);
        for (const line of list) expect(line.split(/\s+/).length, `${where} ${key} line`).toBeGreaterThanOrEqual(5);
      }
      // References: at least three records with role, assumption and do-not-clone.
      expect(d.references.length, `${where} references`).toBeGreaterThanOrEqual(3);
      for (const r of d.references) {
        expect(r.name.length, where).toBeGreaterThan(6);
        expect(r.role, where).toMatch(/reference record/);
        expect(r.assumption, where).toMatch(/Pack reference/);
        expect(r.doNotClone, where).toMatch(/Do not copy/i);
      }
      // Traits and screenshot checks.
      expect(d.traits.length, where).toBeGreaterThanOrEqual(4);
      expect(d.screenshotChecks.length, where).toBeGreaterThanOrEqual(3);
      const checks = d.screenshotChecks.join(' ').toLowerCase();
      expect(checks, `${where} screenshot check desktop`).toContain('1440');
      expect(checks, `${where} screenshot check phone`).toContain('375');
      expect(checks, `${where} screenshot check contrast`).toMatch(/4\.5:1/);
      // Compatibility conflicts and eval brief.
      expect(d.compatConflicts?.length ?? 0, `${where} compat conflicts`).toBeGreaterThanOrEqual(2);
      for (const c of d.compatConflicts ?? []) expect(c).toMatch(/wins|yields?|holds|stays|swap|keep|never/i);
      expect(d.evalBrief?.id, where).toBeTruthy();
      expect(d.evalBrief?.brief.split(/\s+/).length, where).toBeGreaterThanOrEqual(10);
      expect(d.evalBrief?.expect.split(/\s+/).length, where).toBeGreaterThanOrEqual(8);
      // Selection cues and lint terms.
      expect(spec.match.length, where).toBeGreaterThanOrEqual(2);
      expect(spec.required.length, where).toBeGreaterThanOrEqual(3);
      expect(d.picks.cardId, where).toBe(spec.id);
      expect(d.picks.paletteName, where).toBe(d.paletteName);
    }
    expect(palettes.size).toBe(STYLE_SPECS.length);
  });

  it('ships pixel-16bit unchanged and keeps dark-calm on the Galaxy Night tokens for the Galaxy fixture', () => {
    const pixel = buildStylePack('pixel-16bit');
    expect(pixel.paletteName).toBe('Cavern Kingdom (pixel-16bit, limited)');
    expect(pixel.typography[0].font).toBe('Press Start 2P');
    const dark = buildStylePack('dark-calm');
    expect(dark.paletteName).toBe('Galaxy Night');
    const tokens = Object.fromEntries(dark.tokens.map((t) => [t.name, t.hex]));
    expect(tokens).toMatchObject({ ground: '#0B0B10', ink: '#F2F0EA', accent: '#A855F7' });
    expect(dark.typography[0].font).toBe('Space Grotesk');
    // The shipped dark-calm pack must not carry the old pixel-specific bans.
    expect(dark.bans.join(' ')).not.toMatch(/chiptune|16-bit|pixel art/i);
    // Music idea with a galaxy dark look selects dark-calm and keeps the Galaxy Night tokens.
    const galaxy = compileFlow({ idea: 'a private galaxy music library', answers: { idea: 'a private galaxy music library', look: 'dark calm galaxy, stars behind solid panels, purple accent, Space Grotesk headings', who: 'me first', features: 'playlists and play counts', success: 'imports and plays', antiVision: 'no ads', skill: 'Beginner', time: 'one day' } });
    expect(galaxy.graph.stylePackIds).toEqual(['dark-calm']);
    expect(galaxy.graph.domainPackIds).toEqual(['music-library']);
    expect(galaxy.lint.pass).toBe(true);
    expect(galaxy.graph.outputs.promptMd).toContain('#0B0B10');
    expect(galaxy.graph.outputs.promptMd).toContain('#A855F7');
    expect(galaxy.graph.outputs.promptMd).toContain('Space Grotesk');
  });

  for (const spec of STYLE_SPECS) {
    it(`${spec.id}: look cue selects the pack, prompt obeys it and DESIGN.md carries all pack fields`, () => {
      const cue = CUES[spec.id];
      const { graph, lint } = compileFlow(neutralInput(cue));
      expect(graph.stylePackIds).toEqual([spec.id]);
      expect(graph.design.packId).toBe(spec.id);
      expect(lint.pass).toBe(true);
      expect(provenanceProblems(graph.nodes, graph.answers)).toEqual([]);
      expect(graph.nodes.find((n) => n.id === `look.${spec.id}`)?.source).toBe('explicit');
      expect(graph.nodes.find((n) => n.id === 'style.pack')?.source).toBe('style-pack');
      expect(graph.nodes.find((n) => n.id === 'style.pack')?.packRule).toBe(`${spec.id}:aesthetic`);

      const prompt = graph.outputs.promptMd;
      for (const term of spec.required) expect(prompt.toLowerCase(), `${spec.id}: ${term}`).toContain(term.toLowerCase());
      expect(prompt).toContain(`Style pack: ${spec.id} style pack (explicit look intent)`);
      expect(prompt).toContain('Compatibility conflicts:');
      expect(prompt).toContain('Screenshot checks:');
      for (const hex of spec.tokens.map(([, hex]) => hex)) expect(prompt, `${spec.id} token ${hex} in prompt`).toContain(hex);
      for (const t of buildSpecStyleSafe(spec).typography) expect(prompt, `${spec.id} font ${t.font}`).toContain(t.font);

      const design = graph.outputs.designMd;
      for (const heading of ['## Aesthetic', '## Palette tokens', '## Contrast pairs', '## Typography', '## Layout', '## Rendering and material', '## Effects', '## Motion', '## Sound', '## References', '## Bans', '## Screenshot checks', '## Compatibility conflicts', '## Eval brief', '## Accessibility', '## Design picks resolved by the style pack']) {
        expect(design, `${spec.id} DESIGN.md heading ${heading}`).toContain(heading);
      }
      for (const r of buildSpecStyleSafe(spec).references) expect(design, `${spec.id} reference ${r.name}`).toContain(r.name);
      for (const c of buildSpecStyleSafe(spec).compatConflicts ?? []) expect(design, `${spec.id} compat conflict`).toContain(c);
      expect(design).toContain(spec.evalBrief.id);
      expect(design).toContain(spec.evalBrief.expect);
      // No old default-pack leakage for packs that are not dark-calm or pixel.
      if (!['dark-calm', 'pixel-16bit'].includes(spec.id)) {
        expect(prompt).not.toContain('Galaxy Night');
        expect(prompt).not.toContain('#0B0B10');
        expect(prompt).not.toContain('Press Start 2P');
      }
    });

    it(`${spec.id}: eval brief compiles under the pack and passes gates`, () => {
      const r = compileFlow(neutralInput(CUES[spec.id], spec.evalBrief.brief));
      expect(r.graph.stylePackIds).toEqual([spec.id]);
      expect(r.lint.pass, r.lint.blockingFailures.join(', ')).toBe(true);
      expect(r.graph.design.evalBrief?.id).toBe(spec.evalBrief.id);
    });
  }
});

function buildSpecStyleSafe(spec: StyleSpec) {
  return buildStylePack(spec.id);
}

describe('Gate 6: Avalanche black ink style pack and three-colour hard limit', () => {
  const AVALANCHE_LOOK = 'Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries. Marketing hero: black-ink, weathered-print, low-resolution graphic energy.';
  const avalancheBrief = (look = AVALANCHE_LOOK) => ({
    idea: 'a precision tool for individuals to make cold outreach easy to track and send out',
    answers: {
      idea: 'a precision tool for individuals to make cold outreach easy to track and send out',
      who: 'one person running their own outreach campaigns',
      features: 'campaign board, next-action queue, follow-up planner, human approval before send',
      look,
      success: 'a campaign has a researched prospect, an approved draft, one checked-off action and a planned follow-up',
      antiVision: 'no auto-send, no invented metrics, no rider portrait',
      skill: 'Builder',
      time: 'one weekend',
      anythingElseSpecific: 'Local static prototype.',
    },
  });

  it('selects avalanche-ink from the Avalanche look and ships exactly three UI colours', () => {
    const answers = normalizeAnswers(avalancheBrief());
    expect(chooseStylePack(answers).packId).toBe('avalanche-ink');
    const design = buildStylePack('avalanche-ink');
    expect(design.maxUiColors).toBe(3);
    expect(design.tokens.map((t) => t.hex)).toEqual(['#EDE6D6', '#121212', '#1B4D6B']);
    expect(design.tokens).toHaveLength(3);
    expect(design.paletteName).toContain('Avalanche');
    expect(design.bans.join(' ')).toContain('maximum three UI colors');
    const { graph, lint } = compileFlow(avalancheBrief());
    expect(graph.stylePackIds).toEqual(['avalanche-ink']);
    expect(graph.outputs.promptMd).toContain('maximum three UI colors');
    expect(lint.pass, lint.blockingFailures.join(', ')).toBe(true);
    const obedience = lint.checks.find((c) => c.id === 'style-obedience');
    expect(obedience?.pass).toBe(true);
    expect(obedience?.detail).toContain('Colour limit holds: maximum 3 UI colors');
  });

  it('fails style-obedience when a fourth colour is added to the prompt', () => {
    const { graph, lint } = compileFlow(avalancheBrief());
    expect(lint.checks.find((c) => c.id === 'style-obedience')?.pass).toBe(true);
    const fourth = graph.outputs.promptMd.replace('Design bans:', 'Extra accent: #FF00FF.\nDesign bans:');
    const result = lintPromptText(fourth, graph.answers, { stylePackIds: graph.stylePackIds });
    const obedience = result.checks.find((c) => c.id === 'style-obedience');
    expect(obedience?.pass).toBe(false);
    expect(obedience?.detail).toContain('Colour limit FAILED');
    expect(obedience?.detail).toContain('#FF00FF');
    expect(result.pass).toBe(false);
  });

  it('fails style-obedience when a custom palette adds a fourth hex', () => {
    const { graph, lint } = compileFlow({ ...avalancheBrief(), paletteInput: { mode: 'custom-hex', value: '#EDE6D6 #121212 #1B4D6B #FF00FF' } });
    expect(graph.stylePackIds).toEqual(['avalanche-ink']);
    const obedience = lint.checks.find((c) => c.id === 'style-obedience');
    expect(obedience?.pass).toBe(false);
    expect(obedience?.detail).toContain('Colour limit FAILED');
    expect(lint.pass).toBe(false);
  });

  it('exposes the three-colour limit only on avalanche-ink Pro axes', () => {
    const ink = proAxesFor(buildStylePack('avalanche-ink'));
    expect(ink.axes.find((a) => a.id === 'colour-limit')?.value).toEqual(['Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B']);
    const minimal = proAxesFor(buildStylePack('minimal-utility'));
    expect(minimal.axes.some((a) => a.id === 'colour-limit')).toBe(false);
  });
});

describe('Gate 1 slice 2 turn 2: style selection and fallback', () => {
  it('negated cues never select a pack; the positive cue in the same sentence does', () => {
    const neg = compileFlow(neutralInput('not brutalist, calm minimal utility'));
    expect(neg.graph.stylePackIds).toEqual(['minimal-utility']);
    expect(neg.lint.pass).toBe(true);
    const answers = normalizeAnswers({ idea: 'a todo tracker', answers: { idea: 'a todo tracker', look: 'not cinematic and no noir' } });
    expect(chooseStylePack(answers).packId).toBe('default-clean');
  });

  it('an unknown or ambiguous look stays on the labelled default-clean pack and asks one question', () => {
    const r = compileFlow(neutralInput('not sure, whatever works'));
    expect(r.graph.stylePackIds).toEqual(['default-clean']);
    expect(r.graph.design.packId).toBe('default-clean');
    expect(r.lint.pass).toBe(true);
    expect(r.graph.conflicts.some((c) => c.id === 'style-ambiguity' && !c.resolved)).toBe(true);
    expect(r.graph.clarifyingQuestions).toHaveLength(1);
  });

  it('explicit pixel intent still wins over other style words', () => {
    const r = compileFlow(neutralInput('pixel art, like a SNES game, but dark and cinematic'));
    expect(r.graph.stylePackIds).toEqual(['pixel-16bit']);
    expect(extractSignals(r.graph.answers).some((s) => s.normalized === 'style:pixel-16bit')).toBe(true);
  });
});
