// Demo fixtures for the browser screenshot path only.
// Counts here match the real stub runner in desktop/electron/build-core.mjs;
// tests/slice0-demo.test.ts fails if they drift from a real run.
import type { AppShot } from './annotate.ts';
export interface DemoDiff {
  added: string[];
  changed: string[];
  removed: string[];
  diffLines: number;
  filesChanged: number;
}

/** Real diff of one labeled stub build turn in a folder that holds only .vortex/DESIGN.md. */
export const DEMO_BUILD_DIFF: DemoDiff = {
  added: ['app.js', 'check.mjs', 'index.html', 'styles.css'],
  changed: [],
  removed: [],
  diffLines: 90,
  filesChanged: 4,
};

/** Real diff of one labeled stub edit turn (one comment line appended to two files). */
export const DEMO_EDIT_DIFF: DemoDiff = {
  added: [],
  changed: ['index.html', 'styles.css'],
  removed: [],
  diffLines: 49,
  filesChanged: 2,
};

/**
 * Demo app screenshot for point annotate. The image is the real screenshot of the example Galaxy build
 * (proof/screenshots/after-1440.png). Element boxes were measured on proof/galaxy-demo/after.html at
 * 1440x900, so the names are the page's own labels, never invented ones.
 */
export const DEMO_APP_SHOT: AppShot = {
  ok: true,
  image: `${import.meta.env.BASE_URL}demo-galaxy-after-1440.png`,
  width: 1440,
  height: 900,
  mapped: true,
  source: 'Example project: the Galaxy build screenshot with its real element boxes.',
  elements: [
    { role: 'heading', name: 'List Library', x: 264, y: 92, w: 129, h: 36 },
    { role: 'button', name: 'Add music', x: 1298, y: 12, w: 118, h: 40 },
    { role: 'button', name: 'Most played', x: 1158, y: 12, w: 132, h: 40 },
    { role: 'search', name: 'Search tracks, albums, artists', x: 264, y: 12, w: 420, h: 40 },
    { role: 'tab', name: 'Tracks', x: 505, y: 100, w: 67, h: 29 },
    { role: 'tab', name: 'Albums', x: 576, y: 100, w: 67, h: 29 },
    { role: 'tab', name: 'Playlists', x: 648, y: 100, w: 91, h: 29 },
    { role: 'button', name: 'Play Blue Hour', x: 388, y: 270, w: 34, h: 34 },
    { role: 'button', name: 'Play Night Drive', x: 582, y: 270, w: 34, h: 34 },
    { role: 'button', name: 'Play Paper Lanterns', x: 777, y: 270, w: 34, h: 34 },
    { role: 'button', name: 'Play Slow Signal', x: 972, y: 270, w: 34, h: 34 },
    { role: 'button', name: 'Play Copper Fields', x: 1166, y: 270, w: 34, h: 34 },
    { role: 'button', name: 'Play Glass Harbor', x: 1361, y: 270, w: 34, h: 34 },
    { role: 'link', name: 'List Library', x: 16, y: 116, w: 207, h: 40 },
    { role: 'link', name: 'Galaxy Theme', x: 16, y: 160, w: 207, h: 40 },
    { role: 'link', name: 'Playlists', x: 16, y: 204, w: 207, h: 40 },
    { role: 'link', name: 'Import', x: 16, y: 248, w: 207, h: 40 },
    { role: 'link', name: 'Stats', x: 16, y: 292, w: 207, h: 40 },
    { role: 'link', name: 'Metadata Editor', x: 16, y: 374, w: 207, h: 40 },
    { role: 'link', name: 'Settings', x: 16, y: 418, w: 207, h: 40 },
  ],
};

/** Files changed count comes from the file lists; diff lines only from a measured diff. */
export function diffCounts(diff: Partial<DemoDiff> | null | undefined): { files: number; lines: number | null } {
  if (!diff) return { files: 0, lines: null };
  const listed = (diff.added?.length ?? 0) + (diff.changed?.length ?? 0) + (diff.removed?.length ?? 0);
  return {
    files: typeof diff.filesChanged === 'number' && diff.filesChanged > 0 ? diff.filesChanged : listed,
    lines: typeof diff.diffLines === 'number' && diff.diffLines > 0 ? diff.diffLines : null,
  };
}
