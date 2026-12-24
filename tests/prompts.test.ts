import { describe, expect, it } from 'vitest';
import { SUBAGENT_PACKET, WORKERS, buildSubagentBrief, workerFor } from '../src/engine/prompts';

describe('charter charter v2 helpers', () => {
  it('names the seven engine roles from the master context', () => {
    expect(WORKERS.map((worker) => worker.name)).toEqual([
      'Interviewer',
      'Reference hunter',
      'Design researcher',
      'Architect',
      'Spec writer',
      'Critic',
      'Conflict detector',
    ]);
    expect(new Set(WORKERS.map((worker) => worker.id)).size).toBe(7);
    expect(workerFor('critic').writes).toEqual(['Checks before launch']);
    WORKERS.forEach((worker) => {
      expect(worker.job.length).toBeGreaterThan(20);
      expect(worker.writes.length).toBeGreaterThan(0);
    });
  });

  it('stores the subagent delegation packet in the owner’s words', () => {
    expect(SUBAGENT_PACKET).toContain('ROLE: You are a subagent ([WORKER_ID]).');
    expect(SUBAGENT_PACKET).toContain('DO NOT reply to the user directly. DO NOT modify files outside your lease.');
    expect(SUBAGENT_PACKET).toContain('DO NOT modify shared contracts without halting and escalating.');
    expect(SUBAGENT_PACKET).toContain('LEASE (WRITE ACCESS):');
    expect(SUBAGENT_PACKET).toContain('BANNED PATTERNS (DESIGN/CODE FENCES):');
    expect(SUBAGENT_PACKET).toContain('VERIFICATION COMMANDS (RUN BEFORE RETURNING):');
    expect(SUBAGENT_PACKET).toContain('DONE CRITERIA:');
    expect(SUBAGENT_PACKET).toContain('RETURN ONLY THIS JSON RECEIPT (NO PROSE, NO FULL LOGS):');
    expect(SUBAGENT_PACKET).toContain('"failureClass": "NONE | SYNTAX | LOGIC | CONTRACT | FENCE | ENV"');
  });

  it('fills the packet with one concrete task', () => {
    const brief = buildSubagentBrief({
      workerId: 'architect',
      objective: 'Write the architecture section from the spec.',
      lease: 'src/engine/architecture.ts',
      readOnly: ['docs/ARCHITECT.md (section 4)', 'src/types/contracts.ts (ProjectBrief)'],
      banned: ['No invented facts.', 'No new dependencies.'],
      commands: ['npm run typecheck', 'npm test'],
      done: ['The section lists files and build order.', 'Tests pass.'],
    });
    expect(brief).toContain('ROLE: You are a subagent (architect).');
    expect(brief).toContain('OBJECTIVE: Write the architecture section from the spec.');
    expect(brief).toContain('LEASE (WRITE ACCESS): src/engine/architecture.ts');
    expect(brief).toContain('- No invented facts.');
    expect(brief).toContain('- npm run typecheck');
    expect(brief).toContain('- The section lists files and build order.');
    expect(brief).toContain('"worker": "architect"');
  });
});
