// default-clean style pack, version 1. The labelled default when no explicit style pack
// matches. It follows the chosen base card, palette and font from the picks, so it is
// honest about being a default and never claims explicit style intent.
import { FONTS, PALETTES, cardById, contrastRatio } from '../../../v2/designEngine.ts';
import type { CompilePicks, ContrastPair, DesignGraph, PaletteToken, TypeRole } from '../../types.ts';
import { designStateFor } from '../../designState.ts';
import { ratioText } from './pixel16bit.ts';

export const PACK_ID = 'default-clean';
export const PACK_VERSION = 1;

export function buildDefaultStyle(picks: CompilePicks = {}, _cardOverride?: string): DesignGraph {
  const palette = PALETTES.find((item) => item.id === picks.paletteId) ?? PALETTES[0];
  const font = FONTS.find((item) => item.id === picks.fontId) ?? FONTS[0];
  const card = picks.cardId ? cardById(picks.cardId) : null;

  const tokens: PaletteToken[] = [
    { name: 'ground', hex: palette.ground, role: 'page ground' },
    { name: 'surface', hex: palette.surface, role: 'panels and cards' },
    { name: 'ink', hex: palette.ink, role: 'primary text' },
    { name: 'soft', hex: palette.soft, role: 'secondary text' },
    { name: 'accent', hex: palette.accent, role: 'primary accent and focus' },
    { name: 'line', hex: palette.line, role: 'borders and dividers' },
  ];

  const contrastPairs: ContrastPair[] = [
    { pair: 'ink on ground', ratio: ratioText(palette.ink, palette.ground), use: 'Body text on the page ground; target 4.5:1 or better.' },
    { pair: 'ink on surface', ratio: ratioText(palette.ink, palette.surface), use: 'Body text inside panels; target 4.5:1 or better.' },
    { pair: 'soft on surface', ratio: ratioText(palette.soft, palette.surface), use: 'Secondary text; keep at 4.5:1 or better for body-sized text.' },
    { pair: 'accent on ground', ratio: ratioText(palette.accent, palette.ground), use: 'Accent labels and focus ring; use large or icon weight below 4.5:1.' },
  ];

  const typography: TypeRole[] = [
    { role: 'Display', font: font.name, licence: 'Check the font licence before shipping', usage: 'Headings and screen titles.', fallback: 'system-ui' },
    { role: 'Label', font: font.labelFamily.replace(/'/g, ''), licence: 'Check the font licence before shipping', usage: 'Labels, numbers and small meta text; never below 12px.', fallback: 'ui-monospace' },
    { role: 'Body', font: 'system-ui', licence: 'System font', usage: 'Body copy at 16px or larger, line height 1.5.', fallback: 'sans-serif' },
  ];

  return {
    packId: PACK_ID,
    packVersion: PACK_VERSION,
    fallbackLabel: 'default-clean style pack (labelled default; no explicit style pack matched, following your picks)',
    aestheticId: 'default-clean',
    aestheticName: `Default clean look from your picks (${palette.name})`,
    aestheticSummary: `${palette.name} palette with ${font.pairing} type and ${picks.materialName ?? 'solid panels'}. This is the labelled default style because the look answer did not name a shipped style pack.`,
    paletteName: palette.name,
    tokens,
    contrastPairs,
    typography,
    layout: [
      'Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone.',
      'One primary action per screen. Panels use radius 8px and a 1px line border.',
      'Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.',
    ],
    rendering: ['Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.'],
    material: [`Material: ${picks.materialName ?? 'solid muted panels'} with a 1px ${palette.line} line and radius 8px. No glass blur or generic glow.`],
    motion: ['200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.'],
    effects: ['No decorative effect stack. One accent per screen. Focus ring visible on every control.'],
    sound: ['No audio by default. If sound is added later it starts only after a user action, with mute first-class.'],
    assetPipeline: ['No raster art required. Any icons use one family and one stroke weight.'],
    accessibility: ['Visible focus ring, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support.'],
    bans: [
      'No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.',
      'No generic SaaS filler blocks, fake metrics or cards with no job.',
      'The default style is labelled as a default, never presented as the user say-so look.',
    ],
    references: [],
    traits: ['labelled default style', 'palette and type from your picks', 'calm readable surfaces'],
    ...designStateFor({
      packId: PACK_ID,
      aestheticId: 'default-clean',
      paletteName: palette.name,
      styled: false,
      hasSoundOption: false,
      fallbackLabel: 'default-clean style pack (labelled default; no explicit style pack matched, following your picks)',
    }),
    screenshotChecks: [
      'Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable body text.',
      'Palette hex values in the screenshot match the tokens above.',
    ],
    picks: {
      cardId: picks.cardId ?? card?.id ?? 'none',
      cardName: card?.name ?? picks.cardName ?? 'No base card picked',
      fontName: font.name,
      fontPairing: font.pairing,
      paletteName: palette.name,
      materialName: picks.materialName ?? 'Solid muted panels',
    },
  };
}

void contrastRatio;
