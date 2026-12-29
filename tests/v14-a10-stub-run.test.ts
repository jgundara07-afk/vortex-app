import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STUB_CHECKS, STUB_LOG, STUB_STAGES, stubRunPercent } from '../src/v14/v14StubRunData.ts';

const ROOT = process.cwd();
const component = readFileSync(join(ROOT, 'src', 'v14', 'V14StubRun.tsx'), 'utf8');
const css = readFileSync(join(ROOT, 'src', 'v14', 'r6-stubrun.css'), 'utf8');
const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('V14-A10 labelled stub-run evidence', () => {
  it('uses honest demo labels and keeps A10 PARTIAL', () => {
    expect(component).toContain('Labeled stub run. Demo data from the built-in stub lane. No live agent, model or project folder is used.');
    expect(component).toContain('data-testid="a10-demo-label"');
    expect(component).toContain('data-testid="a10-stub-run"');
    expect(component).toContain('This is demo state. No live run is paused.');
    expect(component).not.toContain('http');
    expect(component).not.toMatch(emoji);
    expect(STUB_LOG.join(' ')).not.toMatch(emoji);
    expect(STUB_LOG.join(' ')).not.toMatch(/[{}]/);
  });

  it('shows orchestrator and stages, percentage boxes from verified checks, and plain log lines', () => {
    const { done, total, percent, openPercent } = stubRunPercent();
    expect(done).toBe(7);
    expect(total).toBe(10);
    expect(percent).toBe(70);
    expect(openPercent).toBe(30);
    expect(STUB_STAGES.map((stage) => stage.name)).toEqual(['Lead', 'Plan', 'Design', 'Build', 'QA']);
    expect(STUB_STAGES[0].role).toBe('Orchestrator');
    expect(STUB_LOG.length).toBeGreaterThanOrEqual(6);
    expect(component).toContain('data-testid="a10-percent"');
    expect(component).toContain('data-testid="a10-open-percent"');
    expect(component).toContain('data-testid="a10-stages"');
    expect(component).toContain('data-testid="a10-log"');
    expect(component).toContain('ORCHESTRATOR: LEAD');
    expect(STUB_CHECKS.every((check) => check.label.length > 5)).toBe(true);
  });

  it('exposes checkpoint, blocked, decision, auto and manual states with accessible controls', () => {
    for (const id of ['a10-checkpoint', 'a10-blocked', 'a10-decision', 'a10-modes', 'a10-mode-auto', 'a10-mode-manual', 'a10-accept', 'a10-sendback']) {
      expect(component).toContain(`data-testid="${id}"`);
    }
    expect(component).toContain('Paused at checkpoint 1 of 2');
    expect(component).toContain('BLOCKED');
    expect(component).toContain('DECISION NEEDED');
    expect(component).toContain('Auto: stages move on only after a verified check passes.');
    expect(component).toContain('Manual: each stage waits for your approval before the next stage starts.');
    expect(component).toContain('aria-pressed={mode === \'auto\'}');
    expect(component).toContain('aria-pressed={mode === \'manual\'}');
  });

  it('uses design-library tokens only and lands both screenshots in this row', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(emoji);
    expect(css).toContain('var(--s0-line)');
    expect(css).toContain('var(--s0-accent)');
    expect(css).toContain('var(--v2-ink)');
    for (const file of ['docs/v14/screenshots/a10-stub-run-1440x900.png', 'docs/v14/screenshots/a10-stub-run-375x812.png']) {
      expect(existsSync(join(ROOT, file)), file).toBe(true);
      const bytes = readFileSync(join(ROOT, file));
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    const wide = readFileSync(join(ROOT, 'docs/v14/screenshots/a10-stub-run-1440x900.png'));
    const narrow = readFileSync(join(ROOT, 'docs/v14/screenshots/a10-stub-run-375x812.png'));
    expect([wide.readUInt32BE(16), wide.readUInt32BE(20)]).toEqual([1440, 900]);
    expect([narrow.readUInt32BE(16), narrow.readUInt32BE(20)]).toEqual([375, 812]);
  });
});
