// Lane B / L-07 + L-18 + L-19: beginner design screen contract and custom template lifecycle.
// Beginner view: three direction cards, one recommended, one primary action, one plain why line,
// Change per category, See all, Make my own always visible, no counts, scores, weights, gate names,
// INFERENCE.json or taxonomy filters. Custom palette and custom aesthetics keep a Yours lifecycle.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import DirectionStudioPanel from '../src/v2/DirectionStudioPanel.tsx';
import { fixtureInput } from '../src/designLibrary/slice5Directions.ts';
import {
  DEFAULT_COLORS,
  deletePaletteTemplate,
  duplicatePaletteTemplate,
  exportPaletteTemplateTokens,
  loadAestheticTemplates,
  loadPaletteTemplates,
  renamePaletteTemplate,
  saveAestheticTemplates,
  savePaletteTemplate,
} from '../src/v2/customTemplates.ts';

const root = join(import.meta.dirname, '..');
const panelSource = readFileSync(join(root, 'src/v2/DirectionStudioPanel.tsx'), 'utf8');
const appSource = readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8');
const count = (html: string, needle: string) => html.split(needle).length - 1;

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => { store.set(key, String(value)); },
    removeItem: (key: string) => { store.delete(key); },
  };
}

beforeEach(() => {
  (globalThis as { window?: unknown }).window = { localStorage: memoryStorage() };
});

describe('Lane B / L-07: beginner Design screen', () => {
  it('renders three direction cards with exactly one recommended and one plain why line each', () => {
    const html = renderToStaticMarkup(createElement(DirectionStudioPanel, { input: fixtureInput('calm-booking') }));
    expect(count(html, 'data-direction-card')).toBe(3);
    expect(count(html, 'data-testid="direction-reason"')).toBe(3);
    expect(count(html, 'data-testid="recommended-badge"')).toBe(1);
    expect(count(html, 'data-testid="direction-preview"')).toBe(3);
  });

  it('has one primary action, Change per category and Make my own visible on the beginner surface', () => {
    const html = renderToStaticMarkup(createElement(DirectionStudioPanel, { input: fixtureInput('calm-booking') }));
    const beginnerStart = panelSource.indexOf('data-testid="beginner-surface"');
    const proStart = panelSource.indexOf('<details className="s5-pro" data-testid="direction-pro-details">');
    const beginner = panelSource.slice(beginnerStart, proStart);
    expect(beginner).toContain('data-testid="accept-all"');
    expect(count(beginner, 's0-btn--primary')).toBe(1);
    expect(count(beginner, 'data-testid="change-one-category"')).toBe(1);
    expect(beginner).toContain('data-testid="custom-entry"');
    expect(beginner).toContain('Make my own');
    expect(beginner).not.toContain('direction-score');
    expect(beginner).not.toContain('/679');
    expect(beginner).not.toContain('quality-gated');
    expect(beginner).not.toContain('INFERENCE.json');
    expect(beginner).not.toContain('gate');
    // Beginner card text: no scores, counts or weights outside the collapsed Pro details.
    const cardSection = html.slice(html.indexOf('data-testid="direction-cards"'));
    const visibleHead = cardSection.split('data-testid="direction-card-pro"')[0];
    expect(visibleHead).not.toContain('quality-gated');
    expect(visibleHead).not.toContain('Direction score');
    expect(visibleHead).not.toContain('data-testid="direction-score"');
  });

  it('wires the design flow on the look screen with one header and See all', () => {
    const flowSource = readFileSync(join(root, 'src/designFlow/DesignFlow.tsx'), 'utf8');
    const colorsSource = readFileSync(join(root, 'src/designFlow/ColorStudio.tsx'), 'utf8');
    expect(appSource).toContain('<DesignFlow');
    expect(appSource).toContain("onOpenLibrary={() => go('library')}");
    expect(flowSource).toContain('data-testid="open-library"');
    expect(flowSource).toContain('See all styles and references');
    expect(flowSource).toContain('data-testid="design-preview"');
    // The five-color selector is shared with the design library and lives in ColorStudio.tsx.
    expect(flowSource).toContain('<ColorStudio');
    expect(colorsSource).toContain('data-testid="five-color-selector"');
    expect(flowSource).toContain('data-testid="motion-selector"');
    expect(appSource).not.toContain('Three coherent directions that differ in concept');
  });

  it('keeps pro controls inside the collapsed pro details, not on the beginner strip', () => {
    const pro = panelSource.slice(panelSource.indexOf('data-testid="direction-pro-details"'), panelSource.indexOf("panelMode === 'compare' ? ("));
    for (const hook of ['mix-by-category', 'lock-axis', 'direction-search', 'ban-trait', 'custom-aesthetic-panel', 'hybrid-composer']) {
      expect(pro, hook).toContain(`data-testid="${hook}"`);
    }
  });

  it('offers custom palette maker and Yours list labelled Yours, not canonical counts', () => {
    expect(panelSource).toContain('data-testid="custom-palette-maker"');
    expect(panelSource).toContain('data-testid="save-custom-palette"');
    expect(panelSource).toContain('data-testid="custom-palette-list"');
    expect(panelSource).toContain('>Yours<');
    expect(panelSource).toContain('not counted in the 50 starting styles');
    expect(panelSource).toContain('data-testid="custom-palette-export"');
  });
});

describe('Lane B / L-19: custom palette template lifecycle', () => {
  it('saves, reuses in a second project, renames, duplicates, exports tokens and deletes', () => {
    const colors = { ...DEFAULT_COLORS, ground: '#101418', ink: '#F2EDE3', accent: '#E4572E' };
    const saved = savePaletteTemplate({ name: 'Dusk ledger', colors });
    expect(saved.name).toBe('Dusk ledger');
    expect(saved.colors.accent).toBe('#E4572E');
    // Reuse in a second project: a fresh read from storage finds the same template.
    const reread = loadPaletteTemplates();
    expect(reread.map((item) => item.name)).toEqual(['Dusk ledger']);
    expect(reread[0].colors.ground).toBe('#101418');

    const renamed = renamePaletteTemplate(saved.id, 'Dusk ledger neon');
    expect(renamed[0].name).toBe('Dusk ledger neon');
    const duplicated = duplicatePaletteTemplate(saved.id);
    expect(duplicated).toHaveLength(2);
    expect(duplicated[1].name).toBe('Dusk ledger neon copy');
    expect(duplicated[1].id).not.toBe(saved.id);

    const tokens = exportPaletteTemplateTokens(duplicated[0]);
    expect(tokens.css).toContain('--color-ground: #101418');
    expect(tokens.css).toContain('--color-accent: #E4572E');
    expect(JSON.parse(tokens.json)).toMatchObject({ name: 'Dusk ledger neon' });

    const afterDelete = deletePaletteTemplate(saved.id);
    expect(afterDelete).toHaveLength(1);
    expect(loadPaletteTemplates()).toHaveLength(1);
    // Templates never enter canonical counts: they live under their own storage key.
    const raw = (window as unknown as { localStorage: { getItem(k: string): string | null } }).localStorage.getItem('vortex.paletteTemplates.v1');
    expect(raw).toContain('Dusk ledger neon copy');
  });
});

describe('Lane B / L-19: custom aesthetic lifecycle', () => {
  it('saves, renames, duplicates and deletes with an explicit Yours version', () => {
    const items = [{ id: 'custom-1', name: 'Quiet brutalism', version: 1 }];
    saveAestheticTemplates(items);
    expect(loadAestheticTemplates<typeof items[number]>()).toEqual(items);
    saveAestheticTemplates([...items, { id: 'custom-2', name: 'Quiet brutalism copy', version: 1 }]);
    expect(loadAestheticTemplates<typeof items[number]>()).toHaveLength(2);
    const renamed = loadAestheticTemplates<typeof items[number]>().map((item) => item.id === 'custom-1' ? { ...item, name: 'Loud brutalism', version: 2 } : item);
    saveAestheticTemplates(renamed);
    expect(loadAestheticTemplates<typeof items[number]>()[0]).toMatchObject({ name: 'Loud brutalism', version: 2 });
    saveAestheticTemplates(loadAestheticTemplates<typeof items[number]>().filter((item) => item.id !== 'custom-2'));
    expect(loadAestheticTemplates<typeof items[number]>()).toHaveLength(1);
  });

  it('labels saved styles as Yours and keeps them out of canonical counts', () => {
    expect(panelSource).toContain('Yours: saved starting styles');
    expect(panelSource).toContain('data-testid="save-custom-aesthetic"');
    expect(panelSource).toContain('data-testid="duplicate-custom-aesthetic"');
    expect(panelSource).toContain('data-testid="rename-custom-aesthetic"');
    expect(panelSource).toContain('data-testid="delete-custom-aesthetic"');
    expect(panelSource).toContain('data-testid="export-custom-aesthetic"');
  });
});
