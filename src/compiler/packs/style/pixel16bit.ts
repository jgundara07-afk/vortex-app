// pixel-16bit style pack, version 1. Explicit pixel / 16-bit / SNES / Genesis intent
// wins over every base card, palette or font default. It translates the approved
// golden visual system into tokens, type, layout, material, motion, sound and bans.
import type { ContrastPair, DesignGraph, PaletteToken, TypeRole } from '../../types.ts';
import { designStateFor } from '../../designState.ts';

export const PACK_ID = 'pixel-16bit';
export const PACK_VERSION = 1;

function lum(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastPrecise(a: string, b: string): number {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function ratioText(a: string, b: string): string {
  return `${contrastPrecise(a, b).toFixed(2)}:1`;
}

const TOKENS: PaletteToken[] = [
  { name: 'cavern-teal', hex: '#123B3C', role: 'cavern ground and shadows' },
  { name: 'dark-stone', hex: '#241B33', role: 'scene base and panel ground' },
  { name: 'purple-rock', hex: '#4B2E5F', role: 'rock faces and secondary surfaces' },
  { name: 'amber', hex: '#F2B544', role: 'reward crystals and primary accent' },
  { name: 'crystal-cyan', hex: '#62D6D0', role: 'crystal glow and secondary accent' },
  { name: 'banner-red', hex: '#C63B3B', role: 'large banners, icons and focal accents only' },
  { name: 'leaf-green', hex: '#58A65C', role: 'foliage and success labels in large text only' },
  { name: 'cream', hex: '#FFF1CF', role: 'parchment text panels and body text on dark' },
  { name: 'ink', hex: '#1D1626', role: 'body text on cream and amber' },
  { name: 'lavender', hex: '#D8CDE8', role: 'soft text on dark stone' },
];

export function pixelContrastPairs(): ContrastPair[] {
  const hex = (name: string) => TOKENS.find((token) => token.name === name)?.hex ?? '#000000';
  return [
    { pair: 'ink on cream', ratio: ratioText(hex('ink'), hex('cream')), use: 'Body text on question parchment panels; WCAG AAA 7:1 or better for normal text.' },
    { pair: 'cream on dark-stone', ratio: ratioText(hex('cream'), hex('dark-stone')), use: 'Body text on dark panels; WCAG AAA 7:1 or better.' },
    { pair: 'lavender on dark-stone', ratio: ratioText(hex('lavender'), hex('dark-stone')), use: 'Secondary text on dark stone; WCAG AAA 7:1 or better.' },
    { pair: 'cream on cavern-teal', ratio: ratioText(hex('cream'), hex('cavern-teal')), use: 'Body text over cavern ground; WCAG AAA 7:1 or better.' },
    { pair: 'cream on purple-rock', ratio: ratioText(hex('cream'), hex('purple-rock')), use: 'Body text on rock surfaces; WCAG AAA 7:1 or better.' },
    { pair: 'amber on dark-stone', ratio: ratioText(hex('amber'), hex('dark-stone')), use: 'Accent labels and reward numbers; WCAG AAA 7:1 or better.' },
    { pair: 'ink on amber', ratio: ratioText(hex('ink'), hex('amber')), use: 'Primary button label on amber; WCAG AAA 7:1 or better.' },
    { pair: 'crystal-cyan on cavern-teal', ratio: ratioText(hex('crystal-cyan'), hex('cavern-teal')), use: 'Crystal accents on ground; WCAG AAA 7:1 or better.' },
    { pair: 'cream on banner-red', ratio: ratioText(hex('cream'), hex('banner-red')), use: 'Large text and non-text accents only, never body copy.' },
    { pair: 'ink on leaf-green', ratio: ratioText(hex('ink'), hex('leaf-green')), use: 'Large labels only.' },
  ];
}

const TYPE: TypeRole[] = [
  { role: 'Display', font: 'Press Start 2P', licence: 'SIL Open Font License', usage: 'Title, world names and victory only; minimum 20px; never body text; never long labels.', fallback: 'ui-monospace' },
  { role: 'Body', font: 'Nunito', licence: 'SIL Open Font License', usage: 'Weights 400 and 700; minimum 16px on phone; line height 1.5.', fallback: 'system-ui' },
  { role: 'Mono', font: 'IBM Plex Mono', licence: 'SIL Open Font License', usage: 'Rewards, quest numbers and concept codes.', fallback: 'ui-monospace' },
];

export function buildPixel16Bit(): DesignGraph {
  return {
    packId: PACK_ID,
    packVersion: PACK_VERSION,
    fallbackLabel: 'pixel-16bit style pack (explicit user look intent)',
    aestheticId: 'pixel-16bit-platformer',
    aestheticName: '16-bit pixel platformer',
    aestheticSummary: '16-bit pixel platformer, lush cavern kingdom under the labeled mood assumption, warm light against deep teal and purple stone, red banners as focal accents, amber crystals, cream text panels. Rich but readable. One focal point per screen. Happy, not scary: friendly monsters, warm light, no horror palette.',
    paletteName: 'Cavern Kingdom (pixel-16bit, limited)',
    tokens: TOKENS,
    contrastPairs: pixelContrastPairs(),
    typography: TYPE,
    layout: [
      'Internal game resolution 480 by 270, integer-scaled to fit, letterboxed with cavern color. Desktop stage 16:9.',
      'Phone portrait stacks scene above answers without shrinking body text below 16px.',
      'HUD at edges. Question text in a cream parchment panel with ink text.',
      'Answer targets at least 48px tall, 8px minimum gap. Map nodes at least 56px touch targets.',
      'Spacing scale 4, 8, 12, 16, 24, 32px. Radius 8px panels, 4px tablets, pill only for progress gems.',
    ],
    rendering: [
      'image-rendering: pixelated, nearest-neighbor everywhere, 16px tile grid, parallax layers at 0.2, 0.5 and 1.0 scroll factors.',
      'Animated water, torches, crystals, banners and guide idle. Scanlines optional, off by default. No blurry scaled sprites at any viewport.',
    ],
    material: [
      'Limited-palette shading: each material gets base, shadow and highlight from the token set plus one darker and one lighter step. No smooth gradients, no glassmorphism, no generic glow.',
      'Light comes from crystals, torches and windows as deliberate pixel clusters. Dithering allowed for cavern depth and sky transitions.',
      'Panels use hard pixel edges, 2px borders and stepped shadows.',
    ],
    motion: [
      'Squash and stretch on jumps, crystal sparkle, map node pulse, banner wave, guide celebration, screen wipe between worlds, reward tally count-up.',
      'Durations 180 to 350ms, easing cubic-bezier(.2,.8,.2,1). No flashing above 3 flashes per second.',
      'Reduced motion disables parallax, shake, wipe and count-up while preserving every state change and reward.',
    ],
    effects: [
      'Ordered dithering for cavern depth and sky transitions, sprite bounce, coin pop and screen wipe. Dithering never sits under body text.',
      'Optional scanlines off by default with an off switch. No glass blur, no purple gradient, no generic bloom.',
    ],
    sound: [
      'WebAudio chiptune theme, original melody in C major pentatonic over a I-V-vi-IV loop at 112 BPM, square-wave lead, triangle bass, noise-hat percussion, arpeggio layer.',
      'Layers unlock at subject milestones: bass at start, arpeggio after first quest, harmony after first relic. Eight effects: select, correct, wrong-kind, hint, crystal, relic, map unlock, victory, each under 600ms, synthesized from oscillators and noise buffers.',
      'No copied melodies or effects from any existing game. Mute and volume always reachable. Audio starts only after user interaction; blocked audio starts muted with a clear sound button and never fails the game.',
    ],
    assetPipeline: [
      'All art is procedural code, so the one-day build never waits on external assets and never copies protected art.',
      'Tiles: 16 by 16px tiles drawn from a palette-indexed map in src/game/tiles.ts. Tile kinds: stone, stone-shadow, moss, crystal, banner, torch, water, bridge, door. Each tile is a 16 by 16 array of palette indices 0 to 9 mapping to the token palette, rendered to an offscreen canvas atlas at boot.',
      'Guide sprite: 32 by 32px, frames idle 2, celebrate 4, think 2, wave 2, drawn from palette-indexed arrays in src/game/sprites.ts. Friendly round monster with amber crystal antenna. Original design.',
      'Monsters and props: 16 by 16px, 2-frame idle each, same palette-index method. Crystal, relic, star and gem icons 16 by 16px.',
      'Backgrounds: three parallax layers generated from tile maps per world with world accent color swapped. No image files.',
      'Budget: zero raster image downloads. Atlas generated at boot under 50ms. Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, first playable screen under 2 seconds on a mid-tier phone connection.',
      'Fallback: if Canvas is unavailable, DOM tiles with CSS colors render the same layout and every control still works.',
    ],
    accessibility: [
      'Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in logical focus order with visible focus rings.',
      'An aria-live="polite" region announces feedback, rewards and screen changes. Correct and wrong states use icon plus text plus color, never color alone.',
      'Colorblind-safe markers add shape coding to answer states. Text scales to 150 percent without overlap at 375px width. Touch targets at least 48px. Captions describe audio cues in the feedback panel.',
    ],
    bans: [
      'No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults.',
      'Use the pixel display font for headings and HUD with readable sans for body text. No body text in the pixel display font. No tiny uppercase decorative labels.',
      'No copied Nintendo characters, sprites, music, logos, maps or level layouts.',
    ],
    references: [],
    traits: ['16-bit pixel platformer', 'limited palette', 'tile grid and sprite atlas', 'chunky HUD', 'frame-stepped motion', 'chiptune sound'],
    ...designStateFor({
      packId: PACK_ID,
      aestheticId: 'pixel-16bit-platformer',
      paletteName: 'Cavern Kingdom (pixel-16bit, limited)',
      styled: true,
      hasSoundOption: true,
      fallbackLabel: 'pixel-16bit style pack (explicit user look intent)',
    }),
    screenshotChecks: [
      'Screenshots at 1440 and 375 show pixel tiles and sprites, limited palette, HUD and no blurry sprites.',
      'No glass, no smooth gradient, no generic card grid, no purple SaaS dashboard.',
      'Body text meets the listed contrast pairs and stays 16px or larger at 375px.',
    ],
    picks: {
      cardId: 'pixel-16bit',
      cardName: 'Pixel 16-bit cavern (style pack)',
      fontName: 'Press Start 2P with Nunito body',
      fontPairing: 'Press Start 2P + Nunito + IBM Plex Mono',
      paletteName: 'Cavern Kingdom (pixel-16bit, limited)',
      materialName: 'Pixel tiles, hard edges and stepped shadows',
    },
  };
}
