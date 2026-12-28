// Demo fixtures for the browser screenshot path only.
// Counts here match the real stub runner in desktop/electron/build-core.mjs;
// tests/slice0-demo.test.ts fails if they drift from a real run.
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

/** Files changed count comes from the file lists; diff lines only from a measured diff. */
export function diffCounts(diff: Partial<DemoDiff> | null | undefined): { files: number; lines: number | null } {
  if (!diff) return { files: 0, lines: null };
  const listed = (diff.added?.length ?? 0) + (diff.changed?.length ?? 0) + (diff.removed?.length ?? 0);
  return {
    files: typeof diff.filesChanged === 'number' && diff.filesChanged > 0 ? diff.filesChanged : listed,
    lines: typeof diff.diffLines === 'number' && diff.diffLines > 0 ? diff.diffLines : null,
  };
}
