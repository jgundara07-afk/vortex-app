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
      node('i', 'dl-ae-sprite dl-ae-sprite--1'),
      node('i', 'dl-ae-sprite dl-ae-sprite--2'),
      node('i', 'dl-ae-sprite dl-ae-sprite--3'),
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
    node('div', 'dl-ae-editorial__headline', [c.service], { dataTrait: 'type-hierarchy' }),
    node('div', 'dl-ae-columns', [
      node('p', undefined, [node('span', 'dl-ae-dropcap', [c.service.charAt(0)]), `${c.service.slice(1)} on a strict three-column page. Hairline rules hold every story in place.`]),
      node('p', undefined, [`${c.time} · ${c.price} — body copy sits at a smaller size than the serif display headline, so hierarchy is clear at a glance.`]),
      node('p', undefined, [node('strong', undefined, [c.action]), node('br'), 'Hanging caption: a short note in the third column finishes the editorial grid.']),
    ], { dataTrait: 'column-structure' }),
  ]);
}

function brutalistTree(): PreviewNode {
  const raw: Partial<PreviewNode> = { dataTrait: 'raw-blocks' };
  return node('div', 'dl-ae-brutalist', [
    node('div', 'dl-ae-brutalist__raw', [c.brand], raw),
    node('div', 'dl-ae-brutalist__hero', [c.service], raw),
    node('div', 'dl-ae-brutalist__raw dl-ae-brutalist__raw--split', [node('span', undefined, [`${c.time} · ${c.price}`]), node('strong', undefined, [c.action])], raw),
    node('div', 'dl-ae-brutalist__raw dl-ae-brutalist__raw--strip', ['NO DECORATION — ONLY BLOCKS AND RULES'], raw),
  ], { dataTrait: 'exposed-grid' });
}

function hardwareTree(): PreviewNode {
  return node('div', 'dl-ae-hardware', [
    node('i', 'dl-ae-screw dl-ae-screw--tl', [], { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-screw dl-ae-screw--br', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-hardware__top', [node('span', undefined, ['SIGNAL PANEL']), node('i', 'dl-ae-led', [], { attrs: { 'aria-hidden': 'true' } }), node('span', undefined, [c.brand])]),
    node('div', 'dl-ae-knobs', ['INPUT', 'TONE', 'MIX'].map((label) => node('span', 'dl-ae-knob', [node('i', undefined, [], { attrs: { 'aria-hidden': 'true' } }), label])), { dataTrait: 'knob-language' }),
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
    node('i', 'dl-ae-poster__band', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-poster__title', [c.service]),
    node('div', 'dl-ae-poster__block', [node('span', undefined, [c.brand]), node('strong', undefined, [`${c.time} · ${c.price}`])]),
    node('div', 'dl-ae-poster__stamp', [c.action]),
    swatches(),
  ]);
}

function printTree(): PreviewNode {
  return node('div', 'dl-ae-print', [
    node('i', 'dl-ae-print__halftone', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-print__ink dl-ae-print__ink--a', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-print__ink dl-ae-print__ink--b', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-print__paper', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), node('b', undefined, [c.action])]),
    node('div', 'dl-ae-print__stamp', [`PRINTED · ${c.price}`]),
  ]);
}

function retroTree(): PreviewNode {
  return node('div', 'dl-ae-retro', [
    node('div', 'dl-ae-retro__window', [
      node('div', 'dl-ae-retro__bar', [node('span', undefined, [`${c.brand}.exe`]), node('i', undefined, ['_ □ ×'], { attrs: { 'aria-hidden': 'true' } })]),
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
    node('div', cardClass, [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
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
    node('i', 'dl-ae-atmos-orbit', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-atmospheric__card', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
  ]);
}

function geometricTree(): PreviewNode {
  return node('div', 'dl-ae-geometric', [
    node('div', 'dl-ae-geometric__fan', [], { attrs: { 'aria-hidden': 'true' } }),
    node('i', 'dl-ae-geometric__line', [], { attrs: { 'aria-hidden': 'true' } }),
    node('div', 'dl-ae-geometric__card', [node('span', undefined, [c.brand]), node('strong', undefined, [c.service]), node('span', undefined, [`${c.time} · ${c.price}`]), cta()]),
  ]);
}

function luxuryTree(): PreviewNode {
  return node('div', 'dl-ae-luxury', [
    node('span', 'dl-ae-luxury__brand', [c.brand]),
    node('strong', undefined, [c.service]),
    node('span', 'dl-ae-luxury__rule', [], { attrs: { 'aria-hidden': 'true' } }),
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
  return node('div', `dl-ae dl-ae--${layout}`, [renderers[layout]()], {
    attrs: {
      'data-testid': 'aesthetic-preview',
      'data-aesthetic-id': option.id,
      'data-aesthetic-layout': layout,
      'data-preview-traits': traits,
      'aria-label': `${option.name} preview on calm-booking with Chair & Comb booking content`,
    },
  });
}
