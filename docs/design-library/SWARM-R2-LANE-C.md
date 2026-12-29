# R2 Lane C receipt — Pro axis traits, Pro density, denominator consistency

Branch `lane/r2-c` off main `5dbed47`. Node modules symlinked from main worktree. No main merge, no vault write.

## Rows
| Row | Requirement | Status | Evidence | Commit |
|---|---|---|---|---|
| P1-6 | Pro axis previews show their own trait; Frosted Glass looks frosted; trait assertion fails on a generic card; mutation test | CLOSED in lane | `slice6ProAxes.ts` add `ProAxisTrait`, per-axis trait model for all 14 axes, `proAxisTraitFailures`; Frosted Glass renders blur(14px) saturate(1.4), 55% surface opacity, bright highlight edge; `ProAxesPanel` renders `pro-axis-trait` with `data-trait-key`, blur style and trait-specific layers; CSS trait layers incl. waveform, motion track, grid, specimen, motif, shell, focus ring, package badge, reference frame. Tests `tests/r2-lane-c-pro.test.ts` 4/4 incl. generic-card and stripped-frost mutation fail cases. Fail-first recorded before implementation (5/5 baseline failures). | `3c4aee7` |
| P1-5 (Pro screen part) | Density: counts and axis detail behind Pro/details; beginner controls stay usable | CLOSED in lane | `ProAxesPanel` keeps preview, search, options, lock, reset, undo, apply, warnings and repair visible; swatches, tokens, count detail and ban controls moved into `<details data-testid="pro-axis-details">` with one plain line `pro-axis-plain`; test `tests/r2-lane-c-pro-density.test.ts` 1/1. Direction-screen density belongs to Lane B | `374472a` |
| P1-7 | One test denominator; Playwright e2e labelled not-run, never passed | CLOSED for lane scope | `tests/r2-lane-c-p17.test.ts` 2/2 after fail-first: old `SLICE5-6-CHECKPOINT.md` marked superseded historical snapshot and no longer claims mixed 57/544 and 56/537; R1 checkpoint Build Receipt keeps one denominator and Playwright remains exit 1/not-run. Final R2 checkpoint single denominator is owned by orchestrator | `88bd2b9` |

## Checks (lane branch)
- `npm run typecheck` -> exit 0.
- `npm run build` -> exit 0 (needed before install test in fresh worktree).
- `npx vitest run` -> exit 0, **63 files / 579 tests passed** (includes R2 Lane C 7 new tests: 4 + 1 + 2; existing 60 files / 572 tests baseline).
- `node --experimental-strip-types scripts/design-library-slice6-oracle.mjs` -> exit 0, `SLICE6 ORACLE PASS 20/20`.
- Fail-first: `docs/design-library/fail-first-r2-lane-c.txt` (P1-6/P1-5 5/5 failed at `5dbed47`; P1-7 1 failed before doc repair).
- Compiler agreement/leakage: covered by existing `tests/slice6-compiler.test.ts` and Slice 6 oracle 20/20 on this branch (14/14 axes, tokens, reference pack, 0 leakage).

## Screenshots and oracle result
- Lane-local browser capture was not available: the shared preview browser blocks localhost (administrator policy) and this worktree has no reserved public preview port. The orchestrator must capture merged-main Pro axis screenshots (Frosted Glass selected, Pro details closed/open) at 1440x900 then 375x812 and include them in the R2 checkpoint. No lane screenshot is claimed.
- No screenshot oracle run in this lane; Slice 6 oracle 20/20 passed.

## Wall clock and idle
- Start ~01:35 UTC, end ~01:45 UTC (~10 minutes). Idle: 0 (no waiting on review or merge).
- Starts next without waiting: merged-main screenshot capture and Lane D blind verification of P1-6/P1-5/P1-7; next open Slice 6/7 rows after orchestrator merge.

## Limits and strongest counterexample
- **Strongest counterexample:** P1-6 trait previews are asserted in the model and DOM/CSS source, not yet by a live rendered screenshot; the orchestrator capture is required before P1-6 is visually accepted. P1-5 direction-screen density is not in this lane.
- OFL loading cost remains a declared WOFF2 estimate from R1 (not re-measured here).
- `npm run test:e2e` remains not run in this VM (missing browser OS libraries); no lane claim of a passing e2e run.
- Test denominators in this receipt are lane-local (63 files / 579 tests); only the merged-main rerun in the R2 checkpoint is authoritative.
