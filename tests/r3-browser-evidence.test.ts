// R3 Lane C browser evidence.
// The Playwright e2e command cannot launch a browser in this VM (missing libglib-2.0.so.0
// and Firefox executable). These tests are a DISCLOSED HEADLESS DOM CONTRACT SUBSTITUTE,
// not e2e and not a passing browser run. They render the two panels in Node and check the
// same key DOM anchors the browser flow relies on. The pixel oracle separately checks
// rendered screenshot pixels for text contrast.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import DirectionStudioPanel from '../src/v2/DirectionStudioPanel.tsx';
import ProAxesPanel from '../src/v2/ProAxesPanel.tsx';
import { fixtureInput } from '../src/designLibrary/slice5Directions.ts';

const root = join(import.meta.dirname, '..');
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe('R3 Lane C: headless DOM contract SUBSTITUTE (NOT Playwright e2e)', () => {
  it('renders the direction studio DOM anchors: three tier previews, same archetype/content, beginner and Pro surfaces', () => {
    const html = renderToStaticMarkup(createElement(DirectionStudioPanel, { input: fixtureInput('calm-booking') }));
    expect(html).toContain('data-testid="direction-studio"');
    expect(count(html, 'data-testid="direction-preview"')).toBe(3);
    expect(html).toContain('data-tier="Safe"');
    expect(html).toContain('data-tier="Bold"');
    expect(html).toContain('data-tier="Wild"');
    const archetypes = [...html.matchAll(/data-testid="direction-preview"[^>]*data-archetype="([^"]+)"/g)].map((m) => m[1]);
    expect(archetypes).toHaveLength(3);
    expect(new Set(archetypes).size).toBe(1);
    const packs = [...html.matchAll(/data-direction-card[^>]*data-pack="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(packs).size).toBe(3);
    const titles = [...html.matchAll(/<div class="s5-preview__top"><strong>([^<]+)<\/strong>/g)].map((m) => m[1]);
    expect(titles).toHaveLength(3);
    expect(new Set(titles).size).toBe(1);
    const grounds = [...html.matchAll(/class="s5-preview(?: tex-[a-z]+)?" style="background:([^;]+)/g)].map((m) => m[1].trim());
    expect(new Set(grounds).size).toBe(3);
    expect(html).toContain('data-testid="beginner-surface"');
    expect(html).toContain('Use this direction');
    expect(html).toContain('data-testid="direction-pro-details"');
    expect(html).toContain('data-testid="direction-cards"');
    expect(count(html, 'data-testid="direction-feedback"')).toBe(7);
    expect(html).not.toContain('Why recommended:');
  });

  it('renders the Pro axes DOM anchors: 14 axis tabs, trait preview, details and warnings', () => {
    const html = renderToStaticMarkup(createElement(ProAxesPanel, {}));
    expect(html).toContain('data-testid="pro-axes-panel"');
    expect(count(html, 'data-testid="pro-axis"')).toBe(14);
    expect(html).toContain('data-testid="pro-axis-preview"');
    expect(html).toContain('data-testid="pro-axis-trait"');
    expect(html).toContain('data-testid="pro-axis-details"');
    expect(html).toContain('data-testid="pro-axis-option"');
    expect(html).toContain('data-testid="pro-axis-apply"');
    expect(html).toContain('data-testid="pro-axis-plain"');
  });

  it('documents that the real e2e attempt is blocked and is not claimed as passed', () => {
    // This test intentionally checks the recorded attempt, not a browser launch.
    const log = readFileSync(join(root, 'docs/design-library/SWARM-R3-LANE-C.md'), 'utf8');
    expect(log).toContain('NOT RUN');
    expect(log).toContain('libglib-2.0.so.0');
    expect(log).toContain('substitute');
  });
});
