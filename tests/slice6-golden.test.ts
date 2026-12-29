// Slice 6 golden briefs and held-out messy brief contracts, including Jatin's tattoo studio brief.
import { describe, expect, it } from 'vitest';
import { compileFlow } from '../src/compiler/index.ts';
import { buildDirections } from '../src/compiler/directions.ts';
import { goldenBriefs, JATIN_TATTOO_BRIEF } from '../src/designLibrary/slice6Golden.ts';

describe('Slice 6 / golden briefs and held-out messy briefs', () => {
  it('has the five named golden briefs, the held-out messy brief and Jatin tattoo studio brief', () => {
    const briefs = goldenBriefs();
    expect(briefs.map((b) => b.id)).toEqual(['learning-game', 'galaxy-red-black-beige', 'barber-booking', 'avalanche-outreach', 'held-out-messy', 'jatin-tattoo-studio']);
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('tattoo studio');
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('one artist');
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('two chairs');
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('no online payment');
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('single user');
    expect(JATIN_TATTOO_BRIEF.toLowerCase()).toContain('pro level');
  });

  for (const brief of goldenBriefs()) {
    it(`compiles ${brief.id} with valid outputs, visible signals, bans and distinct hashes`, () => {
      const { graph, lint, plan } = compileFlow(brief.input);
      const outputs = graph.outputs!;
      expect(outputs.designMd.length).toBeGreaterThan(500);
      expect(outputs.architectureMd.length).toBeGreaterThan(500);
      expect(outputs.promptMd.length).toBeGreaterThan(500);
      const inference = JSON.parse(outputs.inferenceJson) as Record<string, unknown>;
      expect(inference.tokens).toBeTruthy();
      expect(inference.answers ?? inference.sourceAnswers ?? inference.brief ?? inference).toBeTruthy();
      expect(outputs.promptMd).toContain('VORTEX');
      expect(outputs.designMd).toMatch(/Built from Vortex rules|Vortex/);
      expect(graph.design.aestheticName.length).toBeGreaterThan(2);
      expect(lint).toBeTruthy();
      expect(plan).toBeTruthy();
      const words = brief.input.answers.antiVision ?? '';
      if (words.trim()) expect(`${outputs.designMd}\n${outputs.promptMd}`.toLowerCase()).toContain('no ');
      // Brief words reach the readback/plan, never silently replaced by a preset.
      expect(`${outputs.designMd}\n${outputs.architectureMd}\n${outputs.inferenceJson}\n${JSON.stringify(plan)}`.toLowerCase()).toContain(brief.expect[0]!.toLowerCase());
      const joined = `${outputs.designMd}\n${outputs.architectureMd}\n${outputs.promptMd}\n${outputs.inferenceJson}`;
      expect(joined).not.toContain('http://');
      // Safe/Bold/Wild directions build for every golden brief, including the held-out messy brief.
      const directions = buildDirections(graph);
      expect(directions.directions).toHaveLength(3);
      expect(directions.directions[0]!.recommended).toBe(true);
      expect(new Set(directions.directions.map((d) => d.name)).size).toBe(3);
      expect(new Set(directions.directions.map((d) => d.stylePackId)).size).toBe(3);
    });
  }

  it("honours Jatin's tattoo studio constraints: one artist, two chairs, no online payment, single user, Pro", () => {
    const brief = goldenBriefs().find((b) => b.id === 'jatin-tattoo-studio')!;
    const { graph, plan } = compileFlow(brief.input);
    const outputs = graph.outputs!;
    const all = `${outputs.designMd}\n${outputs.architectureMd}\n${outputs.promptMd}\n${outputs.inferenceJson}\n${JSON.stringify(plan)}`.toLowerCase();
    expect(all).toContain('tattoo');
    expect(all).toContain('one artist');
    expect(all).toContain('two chairs');
    expect(all).toContain('no online payment');
    expect(all).toContain('single user');
    expect(brief.input.answers.skill).toBe('Pro');
    expect(all).toContain('pro');
    // No card checkout or payment integration should be planned when the brief bans online payment.
    expect(all).toMatch(/no checkout screen|payments are disabled by explicit ban/);
    expect(all).not.toMatch(/implement stripe|add a paypal button|create a payment intent entity/);
    // Single user must not get multi-user account scaffolding as a requirement.
    expect(graph.scaling?.mode ?? 'single-user').not.toBe('multi-user');
  });

  it('uses explicit style packs for the Galaxy red-black-beige and Avalanche golden briefs', () => {
    const briefs = goldenBriefs();
    const galaxy = compileFlow(briefs.find((b) => b.id === 'galaxy-red-black-beige')!.input).graph;
    expect(galaxy.design.packId).toBe('red-black-beige');
    expect(galaxy.outputs!.promptMd.toLowerCase()).toContain('red');
    const avalanche = compileFlow(briefs.find((b) => b.id === 'avalanche-outreach')!.input).graph;
    expect(avalanche.design.packId).toBe('avalanche-ink');
  });
});
