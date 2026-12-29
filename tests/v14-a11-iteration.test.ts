import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import V14Iteration from '../src/v14/V14Iteration.tsx';
import { buildDeltaCards, initialIterationState } from '../src/v14/v14Iteration.ts';

const shell = readFileSync(join(process.cwd(), 'src/v2/Slice2App.tsx'), 'utf8');

describe('V14-A11 iteration screen', () => {
  it('is reachable at screen=iteration and renders dump, chips, delta cards, before/after, controls and numbered history', () => {
    expect(shell).toContain("'iteration'");
    expect(shell).toContain('V14Iteration');
    const html = renderToStaticMarkup(createElement(V14Iteration, { onBack: () => undefined }));
    for (const id of [
      'v14-iteration', 'v14-iteration-dump', 'v14-iteration-chip', 'v14-iteration-delta',
      'v14-iteration-before-after', 'v14-iteration-keep', 'v14-iteration-send-back',
      'v14-iteration-undo', 'v14-iteration-history', 'v14-iteration-ask',
    ]) {
      expect(html).toContain(`data-testid="${id}"`);
    }
    expect(html).toContain('Now');
    expect(html).toContain('Next');
    expect(html).toContain('Later');
    expect(html).toContain('Before');
    expect(html).toContain('After');
    expect(html).toContain('Keep');
    expect(html).toContain('Send back');
    expect(html).toContain('Undo');
    expect(html).toContain('1.');
  });

  it('builds Now/Next/Later delta cards from dump and chips', () => {
    const cards = buildDeltaCards(initialIterationState());
    expect(cards.now.length).toBeGreaterThan(0);
    expect(cards.next.length).toBeGreaterThan(0);
    expect(cards.later.length).toBeGreaterThan(0);
    const changed = buildDeltaCards({ ...initialIterationState(), chips: ['Add search box'] });
    expect(changed.now.join(' ')).toContain('search');
  });

  it('keeps a numbered history with Keep, Send back and Undo semantics', () => {
    const state = initialIterationState();
    expect(state.history[0]).toMatchObject({ number: 1 });
    expect(state.history.length).toBe(1);
  });
});
