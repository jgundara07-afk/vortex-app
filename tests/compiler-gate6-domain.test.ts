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

  it('mirrors the real gtm-outreach files and never claims automatic sending', () => {
    const { graph } = compileFlow(AVALANCHE);
    const assumptions = graph.architecture.assumptions.join(' ').toLowerCase();
    // The old unreachable-folder assumption is gone; the real attached shape is mirrored and only the missing profile templates stay assumed.
    expect(assumptions).not.toContain('not reachable');
    expect(assumptions).not.toContain('unverified');
    expect(assumptions).not.toContain("user's description");
    expect(assumptions).toContain('run.py');
    expect(assumptions).toContain('does not execute python');
    expect(assumptions).toContain('profile/draft_template.md');
    expect(assumptions).toContain('profile/experience.md');
    expect(assumptions).toContain('edited true');
    expect(graph.nodes.some((n) => n.id === 'assumption.campaign.gtm-shape' && n.status === 'assumption')).toBe(true);
    expect(graph.nodes.some((n) => n.id === 'assumption.campaign.gtm-folder')).toBe(false);
    const blob = `${graph.outputs.promptMd}\n${graph.outputs.architectureMd}`.toLowerCase();
    expect(blob).toContain('automatic sending');
    expect(blob).toContain('duplicate site');
    expect(blob).toContain('duplicate person');
  });

  it('encodes the real companies.csv columns, research fields and 10-point score formula', () => {
    const { graph } = compileFlow(AVALANCHE);
    const blob = `${graph.outputs.promptMd}\n${graph.outputs.architectureMd}`.toLowerCase();
    for (const term of [
      'company,website,priority_note',
      'research/<slug',
      'state/outbox.json',
      'out/queue.csv',
      'out/queue.md',
      'signal', 'what', 'source_url', 'source_title',
      'open_gtm_role', 'role_url', 'gtm_role_score', 'remote_fit',
      'person', 'profile_url', 'contact_route', 'angle', 'subject', 'hook', 'signoff', 'notes',
      'signal_age_days', '14', '45', '120',
      'score desc, fresh desc, role desc, company name asc',
      'needs-research', 'no research file yet',
      'dup_row', 'dup_person', 'kept-your-edit', 'generated_draft',
      'draft_status', 'profile/experience.md', 'one_number', 'one_artefact', 'one_constraint',
      '--dry-run', 'writes nothing',
      'unknowns are blank on purpose', 'nothing here was sent',
    ]) expect(blob, term).toContain(term);
    expect(blob).not.toContain('not reachable');
  });

  it('describes how duplicate site rows, duplicate person rows and missing research really behave', () => {
    const { graph } = compileFlow(AVALANCHE);
    const systems = graph.architecture.systems.map((s) => `${s.name} ${s.responsibility}`).join(' ').toLowerCase();
    const algorithms = graph.architecture.algorithms.map((a) => `${a.id} ${a.rule} ${a.formula}`).join(' ').toLowerCase();
    const edges = graph.architecture.edgeCases.map((e) => `${e.id} ${e.detail} ${e.test}`).join(' ').toLowerCase();
    // Duplicate site: first row wins; later row is skipped and reported.
    expect(algorithms).toContain('first csv row');
    expect(algorithms).toContain('dup_row');
    expect(edges).toContain('skipped completely');
    // Duplicate person: row and draft stay; person fields are blanked; same site is allowed; subject email is not used for dedupe.
    expect(algorithms).toContain('person_index');
    expect(algorithms).toContain('dup_person');
    expect(algorithms).toContain('keeping the row and draft');
    expect(edges).toContain('same person on the same site is allowed');
    expect(edges).toContain('subject email is not used for dedupe');
    // Missing research: queue row stays with score 0 and needs-research.
    expect(edges).toContain('needs-research');
    expect(edges).toContain('score 0');
    // Hand-edited outbox: edited true + non-empty draft keeps rec.draft; blank draft is regenerated; run.py never sets edited.
    expect(algorithms).toContain('record.edited is true');
    expect(algorithms).toContain('kept-your-edit');
    expect(algorithms).toContain('generated_draft');
    expect(algorithms).toContain('run.py never sets edited');
    expect(edges).toContain('blank edited draft');
    // Queue output: exact 20 columns and markdown footer.
    expect(systems).toContain('out/queue.csv');
    expect(systems).toContain('out/queue.md');
    expect(systems).toContain('dry-run');
    expect(systems).toContain('unknowns are blank on purpose');
    expect(systems).toContain('nothing here was sent');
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
