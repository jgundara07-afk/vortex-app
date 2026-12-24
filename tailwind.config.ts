import type { Config } from 'tailwindcss';

/**
 * VORTEX tokens — locked in DESIGN.md. Tokens are law: do not add brand colors outside this map.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tyrian: {
          DEFAULT: '#7A345B',
          deep: '#5F2446',
          warm: '#8C4169',
        },
        ink: {
          canvas: '#1C0D16',
          panel: '#27121E',
        },
        vellum: '#F4EEE4',
        brass: '#DFB164',
        sage: '#84BFA4',
        vermilion: '#E06B5E',
      },
      fontFamily: {
        display: ["'Fraunces'", "'Iowan Old Style'", 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ["'IBM Plex Mono'", 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
