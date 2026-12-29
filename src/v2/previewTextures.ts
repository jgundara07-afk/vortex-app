// Real texture assets behind library previews (L-10/L-12). Every preview that names a material or
// a textured aesthetic points at a shipped PNG texture, never a grey bar or a pure gradient stand-in.
import type { CSSProperties } from 'react';

export type TextureKey = 'paper-grain' | 'brushed-metal' | 'pixel-tiles' | 'halftone' | 'scanlines' | 'fabric' | 'stone' | 'dither';

export interface TextureLayer {
  key: TextureKey;
  opacity: number;
  blend: string;
  size: string;
}

/** Relative URLs so the previews work in dev (http) and in the built desktop app (file). */
export const TEXTURE_URLS: Record<TextureKey, string> = {
  'paper-grain': 'textures/paper-grain.png',
  'brushed-metal': 'textures/brushed-metal.png',
  'pixel-tiles': 'textures/pixel-tiles.png',
  halftone: 'textures/halftone.png',
  scanlines: 'textures/scanlines.png',
  fabric: 'textures/fabric.png',
  stone: 'textures/stone.png',
  dither: 'textures/dither.png',
};

const LAYER_DEFAULTS: Record<TextureKey, Omit<TextureLayer, 'key'>> = {
  'paper-grain': { opacity: 0.34, blend: 'multiply', size: '220px' },
  'brushed-metal': { opacity: 0.42, blend: 'soft-light', size: '300px' },
  'pixel-tiles': { opacity: 0.5, blend: 'overlay', size: '128px' },
  halftone: { opacity: 0.26, blend: 'multiply', size: '140px' },
  scanlines: { opacity: 0.42, blend: 'overlay', size: '100% 8px' },
  fabric: { opacity: 0.4, blend: 'soft-light', size: '180px' },
  stone: { opacity: 0.35, blend: 'multiply', size: '220px' },
  dither: { opacity: 0.22, blend: 'overlay', size: '96px' },
};

function layer(key: TextureKey, overrides: Partial<Omit<TextureLayer, 'key'>> = {}): TextureLayer {
  return { key, ...LAYER_DEFAULTS[key], ...overrides };
}

/** All 50 aesthetics map to a shipped texture. No aesthetic preview is left as flat CSS only. */
export const AESTHETIC_TEXTURES: Record<string, TextureKey> = {
  'aesthetics:pixel-arcade': 'pixel-tiles',
  'aesthetics:red-black-beige': 'paper-grain',
  'aesthetics:analog-synth': 'brushed-metal',
  'aesthetics:calm-booking': 'paper-grain',
  'aesthetics:editorial-broadsheet': 'paper-grain',
  'aesthetics:finance-terminal': 'scanlines',
  'aesthetics:picture-book': 'paper-grain',
  'aesthetics:swiss-grid': 'paper-grain',
  'aesthetics:brutalist-web': 'stone',
  'aesthetics:glass-orbit': 'halftone',
  'aesthetics:paper-ledger': 'paper-grain',
  'aesthetics:terminal-green': 'scanlines',
  'aesthetics:blueprint': 'halftone',
  'aesthetics:neon-arcade': 'scanlines',
  'aesthetics:botanical-field': 'fabric',
  'aesthetics:ceramic-studio': 'stone',
  'aesthetics:space-observatory': 'dither',
  'aesthetics:retro-computer': 'pixel-tiles',
  'aesthetics:dark-academia': 'fabric',
  'aesthetics:sunlit-zine': 'halftone',
  'aesthetics:nordic-wood': 'brushed-metal',
  'aesthetics:luxury-serif': 'fabric',
  'aesthetics:playful-candy': 'halftone',
  'aesthetics:industrial-safety': 'brushed-metal',
  'aesthetics:healthcare-clear': 'paper-grain',
  'aesthetics:classroom-chalk': 'stone',
  'aesthetics:civic-wayfinding': 'paper-grain',
  'aesthetics:mono-print': 'halftone',
  'aesthetics:art-deco': 'fabric',
  'aesthetics:cosmic-horror': 'dither',
  'aesthetics:zen-garden': 'stone',
  'aesthetics:surf-poster': 'paper-grain',
  'aesthetics:punk-flyer': 'halftone',
  'aesthetics:folk-craft': 'fabric',
  'aesthetics:kinetic-type': 'paper-grain',
  'aesthetics:dashboard-dense': 'scanlines',
  'aesthetics:soft-clay': 'paper-grain',
  'aesthetics:holographic': 'dither',
  'aesthetics:newspaper-print': 'halftone',
  'aesthetics:museum-wall': 'stone',
  'aesthetics:nightclub-strobe': 'scanlines',
  'aesthetics:vintage-map': 'paper-grain',
  'aesthetics:children-s-play': 'paper-grain',
  'aesthetics:air-traffic': 'scanlines',
  'aesthetics:coffee-shop': 'fabric',
  'aesthetics:glass-garden': 'halftone',
  'aesthetics:toy-block': 'pixel-tiles',
  'aesthetics:opera-stage': 'fabric',
  'aesthetics:data-sheet': 'halftone',
  'aesthetics:quiet-mono': 'paper-grain',
};

/** All 40 materials map to a shipped texture, with the name-as-material cases pinned to their own asset. */
export const MATERIAL_TEXTURES: Record<string, TextureLayer> = {
  'materials:flat-matte': layer('paper-grain', { opacity: 0.08 }),
  'materials:paper-grain': layer('paper-grain', { opacity: 0.5 }),
  'materials:ruled-paper': layer('paper-grain', { opacity: 0.44 }),
  'materials:brushed-metal': layer('brushed-metal', { opacity: 0.55 }),
  'materials:frosted-glass': layer('halftone', { opacity: 0.14 }),
  'materials:soft-clay': layer('paper-grain', { opacity: 0.22 }),
  'materials:ceramic-glaze': layer('stone', { opacity: 0.22 }),
  'materials:oak-wood': layer('brushed-metal', { opacity: 0.35, size: '260px' }),
  'materials:linen-weave': layer('fabric', { opacity: 0.55 }),
  'materials:wool-felt': layer('fabric', { opacity: 0.6 }),
  'materials:dot-halftone': layer('halftone', { opacity: 0.48 }),
  'materials:scanline-crt': layer('scanlines', { opacity: 0.55 }),
  'materials:blueprint-grid': layer('halftone', { opacity: 0.28 }),
  'materials:risograph-ink': layer('halftone', { opacity: 0.38 }),
  'materials:watercolor-wash': layer('paper-grain', { opacity: 0.4 }),
  'materials:concrete-panel': layer('stone', { opacity: 0.5 }),
  'materials:oxblood-leather': layer('stone', { opacity: 0.36 }),
  'materials:velvet-curtain': layer('fabric', { opacity: 0.6 }),
  'materials:neon-tube': layer('scanlines', { opacity: 0.36 }),
  'materials:chrome-foil': layer('brushed-metal', { opacity: 0.6 }),
  'materials:iridescent-foil': layer('dither', { opacity: 0.3 }),
  'materials:chalkboard-slate': layer('stone', { opacity: 0.48 }),
  'materials:cork-board': layer('stone', { opacity: 0.55 }),
  'materials:terrazzo-stone': layer('stone', { opacity: 0.55 }),
  'materials:marble-slab': layer('stone', { opacity: 0.42 }),
  'materials:sand-ripple': layer('stone', { opacity: 0.34 }),
  'materials:moss-stone': layer('fabric', { opacity: 0.42 }),
  'materials:red-brick': layer('stone', { opacity: 0.6 }),
  'materials:carbon-weave': layer('fabric', { opacity: 0.5 }),
  'materials:vellum-sheet': layer('paper-grain', { opacity: 0.3 }),
  'materials:enamel-tin': layer('stone', { opacity: 0.18 }),
  'materials:rubber-grip': layer('dither', { opacity: 0.4 }),
  'materials:copper-patina': layer('brushed-metal', { opacity: 0.45 }),
  'materials:corrugated-card': layer('paper-grain', { opacity: 0.48 }),
  'materials:wire-mesh': layer('halftone', { opacity: 0.5 }),
  'materials:ceramic-tile': layer('stone', { opacity: 0.3 }),
  'materials:wax-seal': layer('stone', { opacity: 0.28 }),
  'materials:glass-block': layer('halftone', { opacity: 0.24 }),
  'materials:perforated-metal': layer('halftone', { opacity: 0.52 }),
  'materials:stitched-felt': layer('fabric', { opacity: 0.58 }),
};

export function aestheticTexture(optionId: string): TextureLayer | null {
  const key = AESTHETIC_TEXTURES[optionId];
  return key ? layer(key) : null;
}

export function materialTexture(optionId: string): TextureLayer | null {
  return MATERIAL_TEXTURES[optionId] ?? null;
}

/** CSS custom properties read by the .preview-tex::after overlay. */
export function textureVars(texture: TextureLayer | null): CSSProperties {
  if (!texture) return {};
  return {
    '--pv-tex': `url(${TEXTURE_URLS[texture.key]})`,
    '--pv-tex-opacity': String(texture.opacity),
    '--pv-tex-blend': texture.blend,
    '--pv-tex-size': texture.size,
  } as CSSProperties;
}
