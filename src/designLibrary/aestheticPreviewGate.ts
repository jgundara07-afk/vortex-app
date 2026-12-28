// Render-level trait assertions for the aesthetic previews.
// The quality gate calls these on the same structural tree AestheticPreview.tsx renders,
// so a blank or degraded preview tree fails the option. Built from Vortex rules. No model lane ran.
import type { DesignOption } from './schema.ts';
import type { AestheticTraitAssertion } from './aestheticTraits.ts';
import { aestheticTraitSpec, LAYOUT_SUPPORTED_TRAITS } from './aestheticTraits.ts';
import { aestheticPreviewTree, type PreviewNode } from './aestheticPreviewTree.ts';
import { SLICE2_ARCHETYPE_CONTENT } from './slice2Constants.ts';

function flatten(tree: PreviewNode): PreviewNode[] {
  const nodes: PreviewNode[] = [tree];
  for (const child of tree.children ?? []) if (typeof child !== 'string') nodes.push(...flatten(child));
  return nodes;
}

function textOf(tree: PreviewNode): string {
  return (tree.children ?? []).map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
}

function classCount(nodes: PreviewNode[], name: string): number {
  return nodes.filter((node) => (node.className ?? '').split(/\s+/).includes(name)).length;
}

function traitCount(nodes: PreviewNode[], trait: string): number {
  return nodes.filter((node) => node.dataTrait === trait).length;
}

function hasText(nodes: PreviewNode[], text: string): boolean {
  return nodes.some((node) => (node.children ?? []).some((child) => typeof child === 'string' && child.includes(text)));
}

/** Structural checks on the preview tree for each layout's defining traits. */
function layoutRenderPass(layout: string, tree: PreviewNode, nodes: PreviewNode[]): { id: string; label: string; pass: boolean } {
  const check = (id: string, label: string, pass: boolean) => ({ id: `rendered-${id}`, label, pass });
  switch (layout) {
    case 'pixel':
      return check('pixel', 'Rendered pixel preview draws an 8px-grid frame, 3 sprites and a limited swatch set', traitCount(nodes, 'pixel-grid') >= 1 && classCount(nodes, 'dl-ae-sprite') >= 3 && classCount(nodes, 'dl-ae-swatches') === 1 && nodes.filter((node) => node.tag === 'i').length >= 4);
    case 'editorial':
      return check('editorial', 'Rendered editorial preview draws a headline and at least three column paragraphs', classCount(nodes, 'dl-ae-editorial__headline') === 1 && classCount(nodes, 'dl-ae-columns') === 1 && nodes.filter((node) => node.tag === 'p').length >= 3);
    case 'brutalist':
      return check('brutalist', 'Rendered brutalist preview draws raw blocks and an exposed grid', traitCount(nodes, 'raw-blocks') >= 3 && traitCount(nodes, 'exposed-grid') >= 1);
    case 'hardware':
      return check('hardware', 'Rendered hardware preview draws a panel, at least three knobs and printed labels', traitCount(nodes, 'panel-language') >= 1 && classCount(nodes, 'dl-ae-knob') >= 3 && traitCount(nodes, 'label-language') >= 2);
    case 'gloss':
      return check('gloss', 'Rendered gloss preview draws two panes and an orbital ring', classCount(nodes, 'dl-ae-pane') >= 2 && classCount(nodes, 'dl-ae-orbit') >= 1);
    case 'terminal':
      return check('terminal', 'Rendered terminal preview draws prompt lines and three status blocks', classCount(nodes, 'dl-ae-terminal__line') >= 3 && classCount(nodes, 'dl-ae-terminal__blocks') === 1 && nodes.filter((node) => node.tag === 'span' && typeof node.children?.[0] === 'string').length >= 3);
    case 'minimal':
      return check('minimal', 'Rendered minimal preview draws at least two hairline rules', classCount(nodes, 'dl-ae-minimal__rule') >= 2);
    case 'organic':
      return check('organic', 'Rendered organic preview draws at least three leaves and a field plate', classCount(nodes, 'dl-ae-leaf') >= 3 && classCount(nodes, 'dl-ae-organic__plate') >= 1);
    case 'map':
      return check('map', 'Rendered map preview draws a compass mark, contours and labels', classCount(nodes, 'dl-ae-map__compass') === 1 && classCount(nodes, 'dl-ae-map__contours') === 1 && classCount(nodes, 'dl-ae-map__label') === 1);
    case 'poster':
      return check('poster', 'Rendered poster preview draws a stamp, a diagonal band and a limited swatch set', classCount(nodes, 'dl-ae-poster__stamp') === 1 && classCount(nodes, 'dl-ae-poster__band') >= 1 && classCount(nodes, 'dl-ae-swatches') === 1);
    case 'print':
      return check('print', 'Rendered print preview draws two ink layers, halftone and a stamp', classCount(nodes, 'dl-ae-print__ink') >= 2 && classCount(nodes, 'dl-ae-print__halftone') >= 1 && classCount(nodes, 'dl-ae-print__stamp') >= 1);
    case 'retro':
      return check('retro', 'Rendered retro preview draws a window title bar and three pixel icons', classCount(nodes, 'dl-ae-retro__bar') >= 1 && classCount(nodes, 'dl-ae-retro__icons') === 1 && nodes.filter((node) => node.tag === 'i' && !node.className && !node.dataTrait).length >= 3);
    case 'illustration':
      return check('illustration', 'Rendered illustration preview draws a character shape and two blobs', classCount(nodes, 'dl-ae-character') === 1 && classCount(nodes, 'dl-ae-blob') >= 2);
    case 'dashboard':
      return check('dashboard', 'Rendered dashboard preview draws dense rows, sparklines and status chips', classCount(nodes, 'dl-ae-dashboard__rows') === 1 && classCount(nodes, 'dl-ae-spark') >= 2 && classCount(nodes, 'dl-ae-dashboard__chips') === 1 && nodes.filter((node) => node.tag === 'b').length >= 3);
    case 'civic':
      return check('civic', 'Rendered civic preview draws zones and pictograms', classCount(nodes, 'dl-ae-civic__zones') === 1 && classCount(nodes, 'dl-ae-civic__pictos') === 1 && nodes.filter((node) => node.tag === 'span' && ['A', 'B', 'C'].includes(String(node.children?.[0]))).length >= 3);
    case 'craft':
      return check('craft', 'Rendered craft preview draws a patch and three motifs', classCount(nodes, 'dl-ae-craft__patch') === 1 && classCount(nodes, 'dl-ae-craft__motifs') === 1 && nodes.filter((node) => node.tag === 'i').length >= 3);
    case 'atmospheric':
      return check('atmospheric', 'Rendered atmospheric preview draws a twelve-star field and an orbit', classCount(nodes, 'dl-ae-stars') === 1 && nodes.filter((node) => node.tag === 'i' && !node.className).length >= 12 && classCount(nodes, 'dl-ae-atmos-orbit') >= 1);
    case 'geometric':
      return check('geometric', 'Rendered geometric preview draws a fan and line work', classCount(nodes, 'dl-ae-geometric__fan') === 1 && classCount(nodes, 'dl-ae-geometric__line') >= 1);
    case 'luxury':
      return check('luxury', 'Rendered luxury preview draws a gold rule and brand mark', classCount(nodes, 'dl-ae-luxury__rule') === 1 && classCount(nodes, 'dl-ae-luxury__brand') === 1);
    default:
      return check('layout', 'A renderer check exists for this layout', false);
  }
}

/**
 * Assertions run against the preview tree that AestheticPreview renders. These back the quality
 * gate: a preview tree that drops its defining trait fails the option even if tokens are intact.
 */
export function renderedAestheticTraitAssertions(option: DesignOption, tree: PreviewNode = aestheticPreviewTree(option)): AestheticTraitAssertion[] {
  const spec = aestheticTraitSpec(option.id);
  if (!spec) return [{ id: 'rendered-spec', label: 'Rendered preview has a named trait spec', pass: false }];
  const nodes = flatten(tree);
  const declared = (tree.attrs?.['data-preview-traits'] ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  const supported = LAYOUT_SUPPORTED_TRAITS[spec.layout];
  const text = textOf(tree);
  const contentOk = text.includes(SLICE2_ARCHETYPE_CONTENT.brand) && text.includes(SLICE2_ARCHETYPE_CONTENT.service) && text.includes(SLICE2_ARCHETYPE_CONTENT.action);
  return [
    { id: 'rendered-layout', label: `Rendered root declares layout ${spec.layout}`, pass: tree.attrs?.['data-aesthetic-layout'] === spec.layout && (tree.className ?? '').split(/\s+/).includes(`dl-ae--${spec.layout}`) },
    { id: 'rendered-traits', label: `Rendered root declares all required traits for ${spec.layout}`, pass: spec.requiredTraits.every((trait) => declared.includes(trait) && supported.includes(trait)) },
    { id: 'rendered-content', label: 'Rendered preview carries the shared calm-booking brand, service and action', pass: contentOk && hasText(nodes, SLICE2_ARCHETYPE_CONTENT.service) },
    layoutRenderPass(spec.layout, tree, nodes),
  ];
}

export function failedRenderedAestheticTraitAssertions(option: DesignOption, tree?: PreviewNode): string[] {
  return renderedAestheticTraitAssertions(option, tree)
    .filter((assertion) => !assertion.pass)
    .map((assertion) => `aesthetic rendered trait ${assertion.id} failed: ${assertion.label}`);
}
