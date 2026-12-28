// Explicit Slice 2 aesthetic preview palettes. Built from Vortex rules. No model lane ran.
// Every aesthetic owns its palette tokens; the UI never guesses a palette from a mood name.
export interface AestheticPalette {
  bg: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
}

export const AESTHETIC_PALETTES: Record<string, AestheticPalette> = {
  'pixel-arcade': { bg: '#10162E', ink: '#F8F1FF', soft: '#B9AEDB', accent: '#FFCC33', line: '#3B2F73' },
  'red-black-beige': { bg: '#F1E4CC', ink: '#15120F', soft: '#5C5145', accent: '#D62828', line: '#1A1714' },
  'analog-synth': { bg: '#26282B', ink: '#F2EAD8', soft: '#B5AD9A', accent: '#D98B3A', line: '#4A4D51' },
  'calm-booking': { bg: '#F4EFE6', ink: '#2A2520', soft: '#6B6058', accent: '#3F6B5E', line: '#D8D2C6' },
  'editorial-broadsheet': { bg: '#F4EFE5', ink: '#1C1A17', soft: '#5A5148', accent: '#8C2F1F', line: '#D4C8B8' },
  'finance-terminal': { bg: '#0B1220', ink: '#DDF1FF', soft: '#8AA0BA', accent: '#38BDF8', line: '#1F3349' },
  'picture-book': { bg: '#FFF3D9', ink: '#3A2A1E', soft: '#A06B3F', accent: '#E0583C', line: '#E8C9A0' },
  'swiss-grid': { bg: '#F5F5F2', ink: '#111111', soft: '#5B5B58', accent: '#D7263D', line: '#D2D2CC' },
  'brutalist-web': { bg: '#FFFFFF', ink: '#000000', soft: '#444444', accent: '#FFE600', line: '#000000' },
  'glass-orbit': { bg: '#0C1729', ink: '#EAF6FF', soft: '#9DC4E0', accent: '#7DD3FC', line: '#2B4A6E' },
  'paper-ledger': { bg: '#F7F1E3', ink: '#2D2A24', soft: '#736B5A', accent: '#7B2D26', line: '#C9B9A0' },
  'terminal-green': { bg: '#050B08', ink: '#8CF0B0', soft: '#3F8A5C', accent: '#B6FF6B', line: '#1A3B28' },
  blueprint: { bg: '#E9F2F7', ink: '#14324A', soft: '#4C6F88', accent: '#1E88C7', line: '#A9C3D6' },
  'neon-arcade': { bg: '#110626', ink: '#FFF5FF', soft: '#D1A8F5', accent: '#FF3EA5', line: '#4C1D95' },
  'botanical-field': { bg: '#EDF1E3', ink: '#253326', soft: '#5E735A', accent: '#4E7D3A', line: '#C7D2B4' },
  'ceramic-studio': { bg: '#F4EFE8', ink: '#3A302B', soft: '#8B7B70', accent: '#C67C5A', line: '#E0D3C6' },
  'space-observatory': { bg: '#0B0F2B', ink: '#ECE9FF', soft: '#9C9CC9', accent: '#F2C14E', line: '#2B3164' },
  'retro-computer': { bg: '#D8D2C4', ink: '#2B2A27', soft: '#6B675F', accent: '#3F7A67', line: '#A9A08B' },
  'dark-academia': { bg: '#241612', ink: '#EFE3CC', soft: '#B7A17E', accent: '#9C4A32', line: '#4A2F24' },
  'sunlit-zine': { bg: '#FFE9C9', ink: '#1D1A16', soft: '#6B5A48', accent: '#F25C2A', line: '#D9A873' },
  'nordic-wood': { bg: '#EDE9DF', ink: '#2C302E', soft: '#75807A', accent: '#A06B4A', line: '#CBC5B8' },
  'luxury-serif': { bg: '#14120F', ink: '#F6F0E5', soft: '#C4B8A4', accent: '#C9A45C', line: '#3A3328' },
  'playful-candy': { bg: '#FFEFF8', ink: '#3A1B45', soft: '#B46BA6', accent: '#FF5FA2', line: '#F3B9DD' },
  'industrial-safety': { bg: '#F2C230', ink: '#17140A', soft: '#5D4A12', accent: '#1B1B1B', line: '#8A6D12' },
  'healthcare-clear': { bg: '#F5F9FC', ink: '#122334', soft: '#577086', accent: '#0B6BCB', line: '#CBD9E5' },
  'classroom-chalk': { bg: '#25332E', ink: '#F4F1DE', soft: '#C4D0C4', accent: '#F2C14E', line: '#486356' },
  'civic-wayfinding': { bg: '#0E3B43', ink: '#F4FBF7', soft: '#B5D7D2', accent: '#F2B705', line: '#2C6A70' },
  'mono-print': { bg: '#EFEAE0', ink: '#232323', soft: '#6E665C', accent: '#525252', line: '#C9C0B2' },
  'art-deco': { bg: '#10231F', ink: '#F6E8C3', soft: '#C6B484', accent: '#D4A43C', line: '#3C6B5A' },
  'cosmic-horror': { bg: '#08120F', ink: '#E2F4E8', soft: '#8FAF9C', accent: '#B6FF3B', line: '#244438' },
  'zen-garden': { bg: '#F1EEE2', ink: '#2E352B', soft: '#79826D', accent: '#7E9B6B', line: '#D5D2C0' },
  'surf-poster': { bg: '#FFD9A0', ink: '#14324A', soft: '#4B6B7E', accent: '#EE5A36', line: '#E8B26B' },
  'punk-flyer': { bg: '#161616', ink: '#FFF4D6', soft: '#B9B09A', accent: '#FF3B6B', line: '#4A4A4A' },
  'folk-craft': { bg: '#F1E4CD', ink: '#3E2B20', soft: '#80644F', accent: '#B5442E', line: '#D3B996' },
  'kinetic-type': { bg: '#F8F4E8', ink: '#161616', soft: '#5A5A5A', accent: '#FF4D00', line: '#C9C2B2' },
  'dashboard-dense': { bg: '#0E1624', ink: '#E9F0F8', soft: '#93A4B8', accent: '#4ADE80', line: '#29394D' },
  'soft-clay': { bg: '#FDF1E7', ink: '#3B2B2B', soft: '#997A78', accent: '#E98973', line: '#EAD0C5' },
  holographic: { bg: '#160B33', ink: '#F8F4FF', soft: '#B9A7F0', accent: '#6CF0E0', line: '#49308A' },
  'newspaper-print': { bg: '#E8E4D8', ink: '#1C1B18', soft: '#5A564C', accent: '#33302B', line: '#B8B3A3' },
  'museum-wall': { bg: '#F7F5EF', ink: '#1F2022', soft: '#66696E', accent: '#8F1D2C', line: '#D9D5CA' },
  'nightclub-strobe': { bg: '#09090F', ink: '#FFFFFF', soft: '#B3A6D9', accent: '#C6FF00', line: '#3D2A6B' },
  'vintage-map': { bg: '#E7D8B8', ink: '#3A2F22', soft: '#7B6A50', accent: '#8A4B2A', line: '#B9A47E' },
  'children-s-play': { bg: '#FFF6D6', ink: '#25233E', soft: '#7A6AA6', accent: '#FF595E', line: '#F0D9A2' },
  'air-traffic': { bg: '#0B1B24', ink: '#DDF7F2', soft: '#7BA3A8', accent: '#FFB703', line: '#24414D' },
  'coffee-shop': { bg: '#2B1D16', ink: '#F6EBDD', soft: '#C7AE96', accent: '#D99A5B', line: '#574033' },
  'glass-garden': { bg: '#E6F3EA', ink: '#173528', soft: '#5A806C', accent: '#52B788', line: '#B9D9C4' },
  'toy-block': { bg: '#FFF1D0', ink: '#1B2A4A', soft: '#53688A', accent: '#E63946', line: '#EFD09A' },
  'opera-stage': { bg: '#1A0A12', ink: '#F5E6D8', soft: '#C5A895', accent: '#D4AF37', line: '#4D2333' },
  'data-sheet': { bg: '#F2F4F5', ink: '#1B2228', soft: '#5E6A73', accent: '#4B6BFB', line: '#C6CDD2' },
  'quiet-mono': { bg: '#FAFAF7', ink: '#1D1D1B', soft: '#77756F', accent: '#1D1D1B', line: '#DEDCD5' },
};

export function aestheticPaletteTokens(id: string): string[] {
  const palette = AESTHETIC_PALETTES[id];
  if (!palette) return [];
  return [
    `preview-bg: ${palette.bg}`,
    `preview-ink: ${palette.ink}`,
    `preview-soft: ${palette.soft}`,
    `preview-accent: ${palette.accent}`,
    `preview-line: ${palette.line}`,
  ];
}
