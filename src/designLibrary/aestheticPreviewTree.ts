// Pure structural preview tree for the 50 aesthetic previews. AestheticPreview.tsx renders this tree,
// and the quality gate asserts traits on the same tree, so the gate checks what the preview draws.
// Built from Vortex rules. No model lane ran.
import { aestheticTraitSpec, type AestheticLayoutKind } from './aestheticTraits.ts';
import type { DesignOption } from './schema.ts';
import { SLICE2_ARCHETYPE_CONTENT } from './slice2Constants.ts';

export interface PreviewNode {
  tag: string;
  className?: string;
  dataTrait?: string;
  style?: Record<string, string>;
  attrs?: Record<string, string>;
  children?: Array<PreviewNode | string>;
}

type Child = PreviewNode | string;

function node(tag: string, className?: string, children?: Child[], extra?: Partial<PreviewNode>): PreviewNode {
  return { tag, className, children, ...extra };
}

const c = SLICE2_ARCHETYPE_CONTENT;

function swatches(): PreviewNode {
  return node('div', 'dl-ae-swatches', ['bg', 'ink', 'soft', 'accent', 'line'].map((key) => node('i', undefined, [], { style: { background: `var(--ae-${key})` } })), { dataTrait: 'limited-palette', attrs: { 'aria-hidden': 'true' } });
}

function cta(): PreviewNode {
  return node('span', 'dl-ae-cta', [c.action]);
}

function pixelTree(): PreviewNode {
  return node('div', 'dl-ae-pixel', [
    node('div', 'dl-ae-pixel__top', [node('span', undefined, [c.brand]), node('span', undefined, ['1UP 0035'])]),
    node('div', 'dl-ae-sprites', [
      node('i', 'dl-ae-sprite dl-ae-sprite--1', [], { style: { width: '24px', height: '24px', imageRendering: 'pixelated', background: 'var(--ae-accent)', boxShadow: '0 -8px 0 -4px var(--ae-accent), -8px 0 0 -4px var(--ae-accent), 8px 0 0 -4px var(--ae-accent), 0 0 0 2px var(--ae-ink)' } }),
      node('i', 'dl-ae-sprite dl-ae-sprite--2', [], { style: { width: '24px', height: '24px', imageRendering: 'pixelated', background: 'var(--ae-soft)', boxShadow: '8px -8px 0 -4px var(--ae-soft), -8px 0 0 -4px var(--ae-soft), 16px 0 0 -4px var(--ae-soft), 0 0 0 2px var(--ae-ink)' } }),
      node('i', 'dl-ae-sprite dl-ae-sprite--3', [], { style: { width: '8px', height: '8px', imageRendering: 'pixelated', background: 'var(--ae-ink)', boxShadow: '8px -8px 0 0 var(--ae-accent), 16px 0 0 0 var(--ae-accent), 8px 8px 0 0 var(--ae-accent)' } }),
    ], { dataTrait: 'sprite-shapes', attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-pixel__panel', [
      node('strong', undefined, [c.service]),
      node('span', undefined, [`${c.time} · ${c.price}`]),
      cta(),
    ]),
    swatches(),
  ], { dataTrait: 'pixel-grid' });
}

function editorialTree(): PreviewNode {
  return node('div', 'dl-ae-editorial', [
    node('div', 'dl-ae-editorial__masthead', [node('span', undefined, [c.brand]), node('span', undefined, [`${c.time} · ${c.price}`])]),
    node('div', 'dl-ae-editorial__headline', [c.service], { dataTrait: 'type-hierarchy', style: { fontSize: '28px', lineHeight: '1.05' } }),
    node('div', 'dl-ae-columns', [
      node('p', undefined, [node('span', 'dl-ae-dropcap', [c.service.charAt(0)]), `${c.service.slice(1)} on a strict three-column page. Hairline rules hold every story in place.`], { style: { fontSize: '9.5px', lineHeight: '1.35' } }),
      node('p', undefined, [`${c.time} · ${c.price} — body copy sits at a smaller size than the serif display headline, so hierarchy is clear at a glance.`], { style: { fontSize: '9.5px', lineHeight: '1.35' } }),
      node('p', undefined, [node('strong', undefined, [c.action]), node('br'), 'Hanging caption: a short note in the third column finishes the editorial grid.'], { style: { fontSize: '9.5px', lineHeight: '1.35' } }),
    ], { dataTrait: 'column-structure', style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' } }),
  ]);
}

function brutalistTree(): PreviewNode {
  const raw: Partial<PreviewNode> = { dataTrait: 'raw-blocks', style: { border: '3px solid var(--ae-ink)', borderRadius: '0' } };
  return node('div', 'dl-ae-brutalist', [
    node('div', 'dl-ae-brutalist__raw', [c.brand], raw),
    node('div', 'dl-ae-brutalist__hero', [c.service], { ...raw, style: { ...raw.style, fontSize: '32px', borderRadius: '0' } }),
    node('div', 'dl-ae-brutalist__raw dl-ae-brutalist__raw--split', [node('span', undefined, [`${c.time} · ${c.price}`]), node('strong', undefined, [c.action])], raw),
    node('div', 'dl-ae-brutalist__raw dl-ae-brutalist__raw--strip', ['NO DECORATION — ONLY BLOCKS AND RULES'], raw),
  ], { dataTrait: 'exposed-grid' });
}

function hardwareTree(): PreviewNode {
  return node('div', 'dl-ae-hardware', [
    node('i', 'dl-ae-screw dl-ae-screw--tl', [], { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-screw dl-ae-screw--br', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-hardware__top', [node('span', undefined, ['SIGNAL PANEL']), node('i', 'dl-ae-led', [], { attrs: { 'aria-hidden': 'true' } }), node('span', undefined, [c.brand])]),
    node('div', 'dl-ae-knobs', ['INPUT', 'TONE', 'MIX'].map((label) => node('span', 'dl-ae-knob', [node('i', undefined, [], { attrs: { 'aria-hidden': 'true' } }), label], { style: { borderRadius: '50%' } })), { dataTrait: 'knob-language' }),
    node('div', 'dl-ae-hardware__module', [
      node('span', 'dl-ae-hardware__label', ['SERVICE / 01'], { dataTrait: 'label-language' }),
      node('strong', undefined, [c.service]),
      node('span', 'dl-ae-hardware__label', [`${c.time} — ${c.price}`], { dataTrait: 'label-language' }),
      node('span', 'dl-ae-hardware__switch', [c.action]),
    ]),
  ], { dataTrait: 'panel-language' });
}

function glossTree(option: DesignOption, has: (trait: string) => boolean): PreviewNode {
  const className = `dl-ae-gloss${has('neon-tubes') ? ' dl-ae-gloss--neon' : ''}${has('botanical-motif') ? ' dl-ae-gloss--garden' : ''}`;
  return node('div', className, [
    node('i', 'dl-ae-orbit', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-pane dl-ae-pane--back', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-pane dl-ae-pane--front', [
      node('span', 'dl-ae-gloss__brand', [c.brand]),
      node('strong', undefined, [c.service]),
      node('span', undefined, [`${c.time} · ${c.price}`]),
      cta(),
    ]),
    ...(has('specular-sheen') ? [node('i', 'dl-ae-sheen', [], { attrs: { 'aria-hidden': 'true' } })] : []),
    node('span', 'dl-ae-gloss__tag', [option.name]),
  ]);
}

function terminalTree(): PreviewNode {
  return node('div', 'dl-ae-terminal', [
    node('div', 'dl-ae-terminal__bar', [node('span', undefined, [c.brand]), node('span', undefined, ['SYS 2:30'])]),
    node('div', 'dl-ae-terminal__line', [node('b', undefined, ['>']), ` ${c.brand} — ${c.service} --time 14:30 --price 35`]),
    node('div', 'dl-ae-terminal__blocks', [node('span', undefined, ['READY']), node('span', undefined, ['$35']), node('span', undefined, ['OK'])], { dataTrait: 'status-blocks' }),
    node('div', 'dl-ae-terminal__line', [node('b', undefined, ['>']), ` ${c.action} `, node('i', 'dl-ae-cursor')]),
    node('div', 'dl-ae-terminal__line dl-ae-terminal__line--dim', ['scanline rows // phosphor green // monospace']),
  ]);
}

function minimalTree(): PreviewNode {
  return node('div', 'dl-ae-minimal', [
    node('div', 'dl-ae-minimal__rule', [node('span', undefined, [c.brand]), node('span', undefined, [c.time])]),
    node('div', 'dl-ae-minimal__service', [c.service]),
    node('div', 'dl-ae-minimal__row', [node('span', undefined, [c.price]), node('span', 'dl-ae-minimal__cta', [c.action])]),
    node('div', 'dl-ae-minimal__rule dl-ae-minimal__rule--bottom', [node('span', undefined, ['Warm paper · one accent']), node('span', undefined, [`${c.time} · ${c.price}`])]),
  ]);
}

function organicTree(): PreviewNode {
  return node('div', 'dl-ae-organic', [
    node('i', 'dl-ae-leaf dl-ae-leaf--a', [], { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-leaf dl-ae-leaf--b', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-organic__card', [
      node('span', 'dl-ae-organic__plate', [`FIELD PLATE · ${c.brand}`]),
      node('strong', undefined, [c.service]),
      node('span', undefined, [`${c.time} · ${c.price}`]),
      cta(),
    ]),
    node('i', 'dl-ae-leaf dl-ae-leaf--c', [], { attrs: { 'aria-hidden': 'true' } }),
  ]);
}

function mapTree(): PreviewNode {
  return node('div', 'dl-ae-map', [
    node('div', 'dl-ae-map__compass', [node('i'), node('span', undefined, ['N'])], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-map__contours', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-map__label', [node('span', undefined, [`DWG 04 · ${c.brand}`]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
  ]);
}

function posterTree(): PreviewNode {
  return node('div', 'dl-ae-poster', [
    node('i', 'dl-ae-poster__band', [], { attrs: { 'aria-hidden': 'true' }, style: { background: 'var(--ae-accent)', transform: 'rotate(-8deg)' } }),
    node('div', 'dl-ae-poster__title', [c.service]),
    node('div', 'dl-ae-poster__block', [node('span', undefined, [c.brand]), node('strong', undefined, [`${c.time} · ${c.price}`])]),
    node('div', 'dl-ae-poster__stamp', [c.action], { style: { border: '2px solid var(--ae-accent)' } }),
    swatches(),
  ]);
}

function printTree(): PreviewNode {
  return node('div', 'dl-ae-print', [
    node('i', 'dl-ae-print__halftone', [], { attrs: { 'aria-hidden': 'true' }, style: { backgroundImage: 'radial-gradient(circle, var(--ae-ink) 1px, transparent 1.5px)', backgroundSize: '6px 6px' } }),
    node('div', 'dl-ae-print__ink dl-ae-print__ink--a', [], { attrs: { 'aria-hidden': 'true' }, style: { mixBlendMode: 'multiply' } }),
    node('div', 'dl-ae-print__ink dl-ae-print__ink--b', [], { attrs: { 'aria-hidden': 'true' }, style: { mixBlendMode: 'multiply' } }),
    node('div', 'dl-ae-print__paper', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), node('b', undefined, [c.action])]),
    node('div', 'dl-ae-print__stamp', [`PRINTED · ${c.price}`]),
  ]);
}

function retroTree(): PreviewNode {
  return node('div', 'dl-ae-retro', [
    node('div', 'dl-ae-retro__window', [
      node('div', 'dl-ae-retro__bar', [node('span', undefined, [`${c.brand}.exe`]), node('i', undefined, ['_ □ ×'], { attrs: { 'aria-hidden': 'true' } })], { style: { background: 'linear-gradient(90deg, #1d3f8f, #12306f)' } }),
      node('div', 'dl-ae-retro__body', [
        node('div', 'dl-ae-retro__icons', [node('i'), node('i'), node('i')], { attrs: { 'aria-hidden': 'true' } }),
        node('strong', undefined, [c.service]),
        node('span', undefined, [`${c.time} · ${c.price}`]),
        node('span', 'dl-ae-retro__btn', [c.action]),
      ]),
    ]),
  ]);
}

function illustrationTree(has: (trait: string) => boolean): PreviewNode {
  const cardClass = `dl-ae-illustration__card${has('hard-edges') ? ' dl-ae-illustration__card--blocks' : ''}`;
  return node('div', 'dl-ae-illustration', [
    node('div', 'dl-ae-character', [node('i'), node('i'), node('b')], { dataTrait: 'character-shape', attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-blob dl-ae-blob--a', [], { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-blob dl-ae-blob--b', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', cardClass, [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()], { style: { borderRadius: '20px' } }),
  ]);
}

function dashboardTree(): PreviewNode {
  const rows = [c.service, 'Open slot 1', 'Open slot 2', 'Open slot 3'].map((label, index) => node('div', undefined, [
    node('span', undefined, [label]),
    node('i', 'dl-ae-spark', [node('b'), node('b'), node('b'), node('b')], { attrs: { 'aria-hidden': 'true' } }),
    node('strong', undefined, [index === 0 ? c.price : ['14:30', '15:15', '16:00'][index - 1]]),
  ]));
  return node('div', 'dl-ae-dashboard', [
    node('div', 'dl-ae-dashboard__top', [node('span', undefined, [c.brand]), node('span', 'dl-ae-dashboard__chips', [node('b', undefined, ['LIVE']), node('b', undefined, [c.time]), node('b', undefined, [c.price])])]),
    node('div', 'dl-ae-dashboard__rows', rows),
    node('div', 'dl-ae-dashboard__foot', [node('span', undefined, [c.action]), node('b', undefined, ['DENSE ROWS · TABULAR FIGURES'])]),
  ]);
}

function civicTree(): PreviewNode {
  return node('div', 'dl-ae-civic', [
    node('div', 'dl-ae-civic__sign', [node('b', undefined, ['➜'], { attrs: { 'aria-hidden': 'true' } }), node('span', undefined, [c.brand]), node('strong', undefined, [c.action])]),
    node('div', 'dl-ae-civic__zones', ['A', 'B', 'C'].map((z) => node('span', undefined, [z])), { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-civic__pictos', ['◉', '▤', '➜'].map((p) => node('i', undefined, [p])), { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-civic__row', [node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`])]),
  ]);
}

function craftTree(): PreviewNode {
  return node('div', 'dl-ae-craft', [
    node('div', 'dl-ae-craft__patch', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
    node('div', 'dl-ae-craft__motifs', [node('i'), node('i'), node('i')], { attrs: { 'aria-hidden': 'true' } }),
  ]);
}

function atmosphericTree(has: (trait: string) => boolean): PreviewNode {
  const className = `dl-ae-atmospheric${has('spotlight') ? ' dl-ae-atmospheric--spot' : ''}`;
  return node('div', className, [
    node('div', 'dl-ae-stars', Array.from({ length: 12 }, () => node('i')), { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-atmos-orbit', [], { attrs: { 'aria-hidden': 'true' }, style: { borderRadius: '50%' } }),
    node('div', 'dl-ae-atmospheric__card', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
  ]);
}

function geometricTree(): PreviewNode {
  return node('div', 'dl-ae-geometric', [
    node('div', 'dl-ae-geometric__fan', [], { attrs: { 'aria-hidden': 'true' }, style: { backgroundImage: 'repeating-conic-gradient(var(--ae-ink) 0 8deg, transparent 8deg 16deg)' } }),
    node('i', 'dl-ae-geometric__line', [], { attrs: { 'aria-hidden': 'true' }, style: { borderTop: '2px solid var(--ae-accent)' } }),
    node('div', 'dl-ae-geometric__card', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
  ]);
}

function luxuryTree(): PreviewNode {
  return node('div', 'dl-ae-luxury', [
    node('span', 'dl-ae-luxury__brand', [c.brand]),
    node('strong', undefined, [c.service]),
    node('span', 'dl-ae-luxury__rule', [], { attrs: { 'aria-hidden': 'true' }, style: { height: '1px', background: '#C9A227' } }),
    node('span', undefined, [`${c.time} · ${c.price}`]),
    cta(),
  ]);
}

/** Build the structural tree that AestheticPreview renders and the quality gate asserts. */
export function aestheticPreviewTree(option: DesignOption): PreviewNode {
  const spec = aestheticTraitSpec(option.id);
  const layout: AestheticLayoutKind = spec?.layout ?? 'minimal';
  const traits = option.tokens.find((line) => line.toLowerCase().startsWith('preview-traits:'))?.split(':').slice(1).join(':').trim() ?? '';
  const has = (trait: string) => traits.split(',').map((item) => item.trim()).includes(trait);
  const renderers: Record<AestheticLayoutKind, () => PreviewNode> = {
    pixel: pixelTree,
    editorial: editorialTree,
    brutalist: brutalistTree,
    hardware: hardwareTree,
    gloss: () => glossTree(option, has),
    terminal: terminalTree,
    minimal: minimalTree,
    organic: organicTree,
    map: mapTree,
    poster: posterTree,
    print: printTree,
    retro: retroTree,
    illustration: () => illustrationTree(has),
    dashboard: dashboardTree,
    civic: civicTree,
    craft: craftTree,
    atmospheric: () => atmosphericTree(has),
    geometric: geometricTree,
    luxury: luxuryTree,
  };
  const rootStyle: Record<string, string> = {};
  if (layout === 'pixel') Object.assign(rootStyle, { backgroundSize: '8px 8px', imageRendering: 'pixelated', borderRadius: '0' });
  if (layout === 'brutalist') rootStyle.borderRadius = '0';
  if (layout === 'hardware') rootStyle.backgroundImage = 'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 6px)';
  if (layout === 'terminal') Object.assign(rootStyle, { backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 1px, transparent 1px 4px)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' });
  if (layout === 'dashboard') rootStyle.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  if (layout === 'editorial') rootStyle.fontFamily = "Georgia, 'Times New Roman', serif";
  if (layout === 'luxury') rootStyle.fontFamily = 'Baskerville, Georgia, serif';
  if (layout === 'minimal') rootStyle.fontFamily = 'system-ui, sans-serif';
  if (layout === 'illustration') rootStyle.fontFamily = "'Comic Sans MS', 'Trebuchet MS', sans-serif";
  if (layout === 'gloss') rootStyle.backgroundImage = 'radial-gradient(circle at 50% 40%, #1b1740, #080612)';
  if (layout === 'poster') rootStyle.backgroundImage = 'linear-gradient(var(--ae-bg), var(--ae-bg))';
  if (layout === 'print') rootStyle.backgroundImage = 'repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0 2px, transparent 2px 4px)';
  if (layout === 'civic') rootStyle.backgroundImage = 'repeating-linear-gradient(45deg, var(--ae-accent) 0 2px, transparent 2px 8px)';
  if (layout === 'craft') rootStyle.backgroundImage = 'repeating-linear-gradient(90deg, rgba(0,0,0,0.04) 0 2px, transparent 2px 6px)';
  if (layout === 'organic') rootStyle.backgroundImage = 'radial-gradient(circle at 20% 20%, rgba(120,150,90,0.12), transparent 45%)';
  if (layout === 'map') rootStyle.backgroundImage = 'linear-gradient(rgba(20,90,140,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(20,90,140,0.12) 1px, transparent 1px)';
  if (layout === 'atmospheric') rootStyle.backgroundImage = 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.12), transparent 55%)';
  if (layout === 'geometric') rootStyle.backgroundImage = 'linear-gradient(135deg, rgba(201,162,39,0.12), transparent 50%)';
  if (layout === 'retro') rootStyle.backgroundImage = 'linear-gradient(#d6cdb8, #c2b9a6)';
  return node('div', `dl-ae dl-ae--${layout}`, [renderers[layout]()], {
    style: rootStyle,
    attrs: {
      'data-testid': 'aesthetic-preview',
      'data-aesthetic-id': option.id,
      'data-aesthetic-layout': layout,
      'data-preview-traits': traits,
      'aria-label': `${option.name} preview on calm-booking with Chair & Comb booking content`,
    },
  });
}
