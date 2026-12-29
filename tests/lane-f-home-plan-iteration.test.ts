// Next pass / L-01 Home, L-13 Plan, L-17 Iteration.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import V14Iteration from '../src/v14/V14Iteration.tsx';
import { buildChangeMarkers, initialIterationState, previewFlags } from '../src/v14/v14Iteration.ts';

const root = join(import.meta.dirname, '..');
const app = readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8');
const homeBlock = app.slice(app.indexOf("{screen === 'home'"), app.indexOf("{screen === 'settings'"));
const planBlock = app.slice(app.indexOf("{screen === 'plan'"), app.indexOf("{screen === 'design'"));

describe('L-01 Home: one empty line and one focal action', () => {
  it('removes the old three empty states from the visible Home surface', () => {
    expect(homeBlock).not.toContain('Past compiled projects');
    expect(homeBlock).not.toContain('Read from this computer');
    expect(homeBlock).not.toContain('No compiled projects saved on this computer yet');
    expect(homeBlock.indexOf('Recent projects')).toBeGreaterThan(homeBlock.indexOf('projects.length > 0 &&'));
    expect(homeBlock).toContain('data-testid="v14-home-empty-line"');
    expect(homeBlock.match(/No projects yet\. Start a new build and it will show up here\./g)).toHaveLength(1);
    expect(app).toContain('data-testid="recent-projects"');
    expect(app).toContain('data-testid="v14-home-recent"');
  });

  it('keeps a single primary action in the hero and moves disk files into one collapsed disclosure', () => {
    const hero = homeBlock.slice(0, homeBlock.indexOf('v14-home__open'));
    expect((hero.match(/s0-btn--primary/g) ?? []).length).toBe(1);
    expect(homeBlock).toContain('<details className="s0-fold v14-home__open" data-testid="disk-history">');
    expect(homeBlock).not.toMatch(/data-testid="disk-history"[^>]*\sopen\b/);
  });
});

describe('L-13 Plan: no score theater on the beginner screen', () => {
  it('shows a plain prompt note with no line counts, character counts or gates', () => {
    expect(planBlock.indexOf('Excellent')).toBeGreaterThan(planBlock.indexOf('data-testid="plan-pro-score"'));
    expect(planBlock).not.toContain('47/50');
    expect(planBlock).not.toContain('Checked delta');
    expect(planBlock).toContain('Your edits are kept in the prompt');
    expect(planBlock).toContain('This prompt matches your answers.');
    expect(planBlock).toContain('<strong>Checked:</strong> your bans, answers and one-day scope are kept in this plan.');
  });

  it('keeps the numbers only for Pro, collapsed', () => {
    const proNumbers = planBlock.indexOf('data-testid="plan-pro-numbers"');
    const proTweakOpen = planBlock.indexOf('{pro ? (');
    expect(proNumbers).toBeGreaterThan(proTweakOpen);
    const scoreAt = planBlock.indexOf('data-testid="plan-pro-score"');
    expect(scoreAt).toBeGreaterThan(-1);
    expect(planBlock.slice(0, scoreAt).lastIndexOf('{pro && (')).toBeGreaterThan(-1);
    expect(planBlock.indexOf('data-testid="plan-pro-score"')).toBeLessThan(planBlock.indexOf('Design check'));
    expect(planBlock).not.toMatch(/data-testid="plan-pro-score"[^>]*\sopen\b/);
    // The prompt stream is still first inside the plan tools.
    expect(planBlock.indexOf('v14-plan-stream-edit')).toBeLessThan(planBlock.indexOf('v14-plan-copy-prompt'));
  });
});

describe('L-17 Iteration: before/after with change markers, local preview labelled', () => {
  it('renders before and after mocks, change markers, Keep, Send back and Undo', () => {
    const html = renderToStaticMarkup(createElement(V14Iteration, { onBack: () => undefined }));
    for (const id of ['v14-iteration-before', 'v14-iteration-after', 'v14-iteration-before-mock', 'v14-iteration-after-mock', 'v14-iteration-markers', 'v14-iteration-marker', 'v14-iteration-keep', 'v14-iteration-send-back', 'v14-iteration-undo', 'v14-iteration-view-before', 'v14-iteration-view-after']) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    expect(html).toContain('data-search-box="true"');
    expect(html).toContain('data-bigger-heading="true"');
    expect(html).toContain('data-purple="true"');
    expect(html).toContain('Local preview works in this build. Live provider edit and live provider undo are not proven in this build.');
    expect(html.toLowerCase()).not.toContain('jatin');
    expect(html.toLowerCase()).not.toContain('unproven');
    expect((html.match(/data-testid="v14-iteration-marker"/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('derives change markers and visual flags from chips, dump and ask', () => {
    const state = initialIterationState();
    const markers = buildChangeMarkers(state);
    expect(markers.map((m) => m.kind)).toEqual(expect.arrayContaining(['kept', 'added', 'changed']));
    expect(markers.some((m) => m.mark === '+')).toBe(true);
    const flags = previewFlags(state);
    expect(flags).toMatchObject({ biggerHeading: true, searchBox: true, purpleAccent: true, dropPanel: true });
    const none = previewFlags({ dump: '', chips: [], ask: '', history: [] });
    expect(none).toMatchObject({ biggerHeading: false, searchBox: false, purpleAccent: false, dropPanel: false });
    expect(buildChangeMarkers({ dump: '', chips: ['Drop sample panel'], ask: '', history: [] })[0]).toMatchObject({ mark: '-', kind: 'removed' });
  });
});
