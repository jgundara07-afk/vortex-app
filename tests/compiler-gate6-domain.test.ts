// Gate 6 turn 1: campaign-outreach domain pack tests. Deterministic compiler only; no model lane.
import { describe, expect, it } from 'vitest';
import { compileFlow, SHIPPED_DOMAIN_PACKS, CAMPAIGN_OUTREACH_PACK_ID } from '../src/compiler/index.ts';
import { CORPUS_BRIEFS, DEV_REGRESSION_BRIEFS } from './compiler-gate5.fixtures.ts';

const AVALANCHE = {
  idea: 'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
  name: { value: 'Avalanche', status: 'explicit' as const },
  answers: {
    idea: 'a precision tool for individuals to make cold outreach as easy as possible to track and send out',
    who: 'individuals doing cold outreach; Jatin is user zero',
    features: 'Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking.',
    look: 'Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries. Marketing hero: black-ink, weathered-print, low-resolution graphic energy.',
    success: 'A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter and progress updates.',
    antiVision: 'No volume cannons, no 200k emails/mo, no invented metrics; no sending without human approval; no invented personalization.',
    skill: 'Prototype brief, no repo yet',
    time: 'design prototype; no build timebox stated',
    anythingElseSpecific: 'Static site, no backend, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.',
  },
};

describe('Gate 6 campaign-outreach pack', () => {
  it('ships and classifies the Avalanche brief as campaign-outreach / tracker, not generic fallback', () => {
    expect(SHIPPED_DOMAIN_PACKS).toContain(CAMPAIGN_OUTREACH_PACK_ID);
    const { graph, lint } = compileFlow(AVALANCHE);
    expect(graph.classification.domain).toBe('campaign-outreach');
    expect(graph.classification.shape).toBe('tracker');
    expect(graph.domainPackIds).toEqual(['campaign-outreach']);
    expect(graph.classification.genericFallback).toBe(false);
    expect(graph.scaling.label).toBe('single-user');
    expect(lint.pass).toBe(true);
    expect(lint.checks.find((c) => c.id === 'honest-generic-label')?.pass).toBe(true);
  });

  it('has campaign board, next-action queue, follow-up planner, draft approval, import and outcomes screens', () => {
    const { graph } = compileFlow(AVALANCHE);
    const ids = graph.architecture.screens.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['campaign-board', 'next-action-queue', 'campaign-detail', 'prospect-research', 'draft-approval', 'follow-up-planner', 'import-outbox', 'replies-outcomes']));
    expect(ids.length).toBeGreaterThanOrEqual(8);
    for (const s of graph.architecture.screens) {
      expect(s.primaryAction.length).toBeGreaterThan(3);
      expect(s.states).toEqual(expect.arrayContaining(['empty', 'loading', 'error', 'success']));
    }
    const blob = `${graph.outputs.architectureMd}\n${graph.outputs.promptMd}`.toLowerCase();
    expect(blob).toContain('campaign board');
    expect(blob).toContain('next-action queue');
    expect(blob).toContain('follow-up planner');
    expect(blob).toContain('approval');
  });

  it('names dedupe by site and person, hand-edited outbox, approval hash and follow-up stop rules', () => {
    const { graph } = compileFlow(AVALANCHE);
    const systems = graph.architecture.systems.map((s) => `${s.name} ${s.responsibility}`).join(' ').toLowerCase();
    expect(systems).toContain('site and person dedupe');
    expect(systems).toContain('companies.csv');
    expect(systems).toContain('research/<slug>.json');
    expect(systems).toContain('state/outbox.json');
    expect(systems).toContain('queue.csv');
    expect(systems).toContain('queue.md');
    const algos = graph.architecture.algorithms.map((a) => `${a.id} ${a.rule} ${a.formula}`).join(' ').toLowerCase();
    expect(algos).toContain('sitekey');
    expect(algos).toContain('personkey');
    expect(algos).toContain('skip');
    expect(algos).toContain('hand-edited');
    expect(algos).toContain('sha-256');
    expect(algos).toContain('stop all follow-ups');
    expect(graph.architecture.entities.map((e) => e.name)).toEqual(expect.arrayContaining(['Campaign', 'Prospect', 'ResearchBrief', 'Draft', 'NextAction', 'FollowUp', 'Outcome', 'Suppression']));
    expect(graph.architecture.stateMachines.length).toBeGreaterThanOrEqual(2);
    expect(graph.architecture.acceptance.length).toBeGreaterThanOrEqual(8);
    expect(graph.architecture.edgeCases.length).toBeGreaterThanOrEqual(8);
    const edges = graph.architecture.edgeCases.map((e) => e.id);
    expect(edges).toEqual(expect.arrayContaining(['duplicate-site', 'duplicate-person', 'outbox-override', 'missing-research', 'reply-after-followup', 'third-touch', 'suppression-hit']));
  });

  it('labels the unreachable gtm-outreach folder as an assumption and never claims automatic sending', () => {
    const { graph } = compileFlow(AVALANCHE);
    const assumptions = graph.architecture.assumptions.join(' ').toLowerCase();
    expect(assumptions).toContain('gtm-outreach folder was not reachable');
    expect(assumptions).toContain('assumption');
    expect(graph.nodes.some((n) => n.id === 'assumption.campaign.gtm-folder' && n.status === 'assumption')).toBe(true);
    const blob = `${graph.outputs.promptMd}\n${graph.outputs.architectureMd}`.toLowerCase();
    expect(blob).toContain('automatic sending');
    expect(blob).toContain('duplicate site');
    expect(blob).toContain('duplicate person');
  });

  it('passes all gates on both real Avalanche briefs and leaves the rest of the 50-brief corpus alone', () => {
    const first = compileFlow(AVALANCHE);
    expect(first.lint.pass).toBe(true);
    expect(first.lint.blockingFailures).toEqual([]);
    const corpusMatches = CORPUS_BRIEFS.filter((b) => {
      const { graph } = compileFlow(b.input);
      return graph.classification.domain === 'campaign-outreach' || graph.domainPackIds[0] === 'campaign-outreach';
    }).map((b) => b.id);
    expect(corpusMatches).toEqual(['avalanche-outreach']);
    const real = CORPUS_BRIEFS.find((b) => b.id === 'avalanche-outreach')!;
    const { graph, lint } = compileFlow(real.input);
    expect(graph.domainPackIds).toEqual(['campaign-outreach']);
    expect(lint.pass).toBe(true);
    expect(lint.checks.every((c) => c.pass)).toBe(true);
    for (const d of DEV_REGRESSION_BRIEFS) {
      const result = compileFlow(d.brief.input);
      expect(result.graph.domainPackIds).not.toContain('campaign-outreach');
    }
    for (const id of ['galaxy-music-library', 'pipeline-job-search', 'zotchella-planning']) {
      const b = CORPUS_BRIEFS.find((x) => x.id === id)!;
      expect(compileFlow(b.input).graph.domainPackIds, id).not.toContain('campaign-outreach');
    }
  });
});
