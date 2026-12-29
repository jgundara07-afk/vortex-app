// Delta turn A: renders the trait-faithful preview tree on the calm-booking archetype.
// The pure tree lives in designLibrary/aestheticPreviewTree.ts and is shared with the quality gate.
// Built from Vortex rules. No model lane ran.
import { createElement, type CSSProperties, type ReactNode } from 'react';
import { aestheticPreviewTree, type PreviewNode } from '../designLibrary/aestheticPreviewTree.ts';
import type { DesignOption } from '../designLibrary/schema.ts';
import { aestheticTexture, textureVars } from './previewTextures.ts';

function tokenValue(option: DesignOption, key: string): string {
  const token = option.tokens.find((line) => line.toLowerCase().startsWith(`${key.toLowerCase()}:`));
  return token ? token.slice(token.indexOf(':') + 1).trim() : '';
}

function paletteFor(option: DesignOption) {
  return {
    bg: tokenValue(option, 'preview-bg') || '#F4EFE6',
    ink: tokenValue(option, 'preview-ink') || '#2A2520',
    soft: tokenValue(option, 'preview-soft') || '#6B6058',
    accent: tokenValue(option, 'preview-accent') || '#3F6B5E',
    line: tokenValue(option, 'preview-line') || '#D8D2C6',
  };
}

function renderNode(item: PreviewNode | string, key: number): ReactNode {
  if (typeof item === 'string') return item;
  const props: Record<string, unknown> = { key };
  if (item.className) props.className = item.className;
  if (item.style) props.style = item.style;
  if (item.dataTrait) props['data-trait'] = item.dataTrait;
  if (item.attrs) Object.assign(props, item.attrs);
  const children = item.children?.map((child, index) => renderNode(child, index));
  return createElement(item.tag, props, ...(children ?? []));
}

export default function AestheticPreview({ option }: { option: DesignOption }) {
  const palette = paletteFor(option);
  const tree = aestheticPreviewTree(option);
  const texture = aestheticTexture(option.id);
  const style = {
    '--ae-bg': palette.bg,
    '--ae-ink': palette.ink,
    '--ae-soft': palette.soft,
    '--ae-accent': palette.accent,
    '--ae-line': palette.line,
    ...textureVars(texture),
  } as CSSProperties;
  return createElement(tree.tag, {
    key: option.id,
    className: `${tree.className}${texture ? ' preview-tex' : ''}`,
    style: { ...style, ...(tree.style as CSSProperties | undefined) },
    ...tree.attrs,
    ...(texture ? { 'data-texture': texture.key } : {}),
  }, ...(tree.children ?? []).map((child, index) => renderNode(child, index)));
}
