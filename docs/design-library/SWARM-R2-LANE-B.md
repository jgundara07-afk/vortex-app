# Swarm R2 Lane B receipt — D2-05 novel base, preview contrast, beginner density

- Branch: `lane/r2-b` off main `5dbed47` (worktree `wt-r2-b`).
- Commits pushed (one row per commit):
  - `1490516` — P0-2 / D2-05 novel base: no canonical `selectedPackId`, no compiled `stylePackId`, composed base axes from weighted/role/custom sources with `axisSources`; tests `tests/r2-lane-b.test.ts` P0-2 5 tests; fail-first 4 FAIL on `5dbed47`.
  - `f069743` — P1-4 preview contrast + tier trade-off copy (tier-prefixed copy, contrast-safe preview ink/soft/CTA tokens, `previewContrastFailures`, oracle assertions); support fix `1aa8199` keeps novel sentinel on Reset to recommended.
  - `543345a` — P1-5 beginner density: `beginner-surface` shows Accept all, Mix, Lock, Reject, More, Less; composition details, counts, score/type/layout/weight, feedback, search, ban and custom aesthetic move behind Pro details. Static contract test.
- Tests: `tests/r2-lane-b.test.ts` 8/8 pass; full suite in lane `npx vitest run` → 61 files / 580 tests passed; `npm run typecheck` exit 0; `npm run build` exit 0; Slice 5 oracle 23/23 (includes contrast/trade-off assertions).
- Fail-first: `docs/design-library/fail-first-r2-lane-b.txt` (P0-2 4 FAIL / 1 PASS on `5dbed47`; P1-4 import/copy failures; P1-5 wrappers absent).
- Screenshots: no new browser capture inside lane B (reserved port belongs to main; existing 18 Slice 5 screenshots reused and hashes unchanged). Refreshed direction screenshots at 1440 then 375 are required on merged main before final acceptance; the oracle's contrast/trade-off checks cover the model, not pixel-sampled screenshots.
- Wall clock: started ~01:35 UTC, ended ~01:52 UTC (~17 min); idle 0.
- Starts next without waiting: Lane D re-verifies merged main; orchestrator captures refreshed direction screenshots.
- Limits / strongest counterexample: P1-5 density is proven by source contract only (no clicked browser pass in this lane); P1-4 contrast is asserted from contrast tokens and oracle, not sampled from screenshot pixels; P0-2 composes non-palette axes from the weighted influences/role/custom sources but the starting direction pack remains the labelled suggestion seed when no weighted/custom source exists.
