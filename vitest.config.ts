import { defineConfig } from 'vitest/config';

// Engine suite only: no DOM, no React. See docs/ARCHITECT.md §8.6.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    reporters: ['default'],
  },
});
