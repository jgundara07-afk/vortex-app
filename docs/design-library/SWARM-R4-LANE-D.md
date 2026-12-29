# Swarm R4 Lane D receipt — A06 plan, A11 iteration, D2-05 ruling

- Branch: `lane/r4-d` off main `0896b3a` (worktree `wt-r4-d`).
- Rows: **V14-A06**, **V14-A11**, carried **D2-05 section 16.3 ruling + identity test**.

## Rows and commits

| Row | Status | Evidence | Commit |
|---|---|---|---|
| V14-A06 plan screen | CLOSED in lane | Plan screen now has `data-testid="v14-plan"`, editable prompt stream `v14-plan-stream-edit` with checked delta `v14-plan-stream-delta` (+added/-removed lines, char count, prompt check gates), secondary `v14-plan-write-spec` (downloads `VORTEX-SPEC.md`, honest browser-download note), `v14-plan-copy-prompt`, primary `v14-plan-export` (Export & start build), and collapsed-by-default `<details data-testid="v14-plan-pro-tweaks">` holding raw file previews/Open DESIGN.md (Pro on) or a Pro hint (Pro off). Helper `src/v14/v14Plan.ts` has `streamDelta` and `buildSpecText`. Tests `tests/v14-a06-plan.test.ts` 3/3 after fail-first. Route `?screen=plan&demo=1`. | `fa65e06` |
| V14-A11 iteration screen | CLOSED in lane | New `src/v14/V14Iteration.tsx` + `src/v14/v14Iteration.ts`, reachable at `?screen=iteration&demo=1` (also button from plan `v14-plan-open-iteration`). Has dump box, reaction chips, visual picks, one-line ask under 1 minute, Now/Next/Later delta cards, Before/After, Keep / Send back / Undo controls, numbered history; local preview only, no live host claim. Stable test ids `v14-iteration`, `-dump`, `-chip`, `-delta`, `-before-after`, `-ask`, `-keep`, `-send-back`, `-undo`, `-history`. Test `tests/v14-a11-iteration.test.ts` 3/3 after fail-first. | `d056568` |
| D2-05 section 16.3 ruling + identity test | CLOSED with seed limit | `docs/design-library/RULING-D2-05-SEED.md` rules **PASS with disclosed seed limit**: seeding non-palette defaults from the starting suggestion is allowed as a labelled assumption fallback under 16.3 point 6, never a canonical identity. `tests/r4-d2-05-identity.test.ts` 2/2 proves changing starting suggestion (`minimal-utility` -> `editorial-paper`) leaves `selectedPackId`, compiled `packId` and `aestheticId` at `novel-composition`, emits no `stylePackId`, and leaves no canonical `Style pack:` line; non-palette axis sources stay labelled as starting-suggestion/weighted/custom. Limit: fallback content values still come from the suggestion pack when no weighted/role/custom source exists, disclosed. | `e8d8937` |

- Fail-first log: `docs/design-library/fail-first-r4-lane-d.txt` (A06 missing helper/UI; A11 missing component).
- Files changed: `src/v2/Slice2App.tsx` (minimal plan/iteration edits + `iteration` route), `src/v14/v14Plan.ts`, `src/v14/r4-plan.css`, `src/v14/v14Iteration.ts`, `src/v14/V14Iteration.tsx`, `tests/v14-a06-plan.test.ts`, `tests/v14-a11-iteration.test.ts`, `tests/r4-d2-05-identity.test.ts`, `docs/design-library/RULING-D2-05-SEED.md`, `docs/design-library/fail-first-r4-lane-d.txt`, this receipt.

## Checks (lane branch)

- `npm run typecheck` -> exit 0.
- `npm run build` -> exit 0.
- `npx vitest run` -> exit 0, **73 files / 606 tests passed** (lane-local; baseline 70 files / 598 tests + 8 new tests). Merged denominator is owned by orchestrator.
- ESLint on all new/changed own files -> exit 0.
- Focused tests: A06 3/3, A11 3/3, D2-05 identity 2/2.
- `npm run test:e2e` -> NOT RUN in this lane; never claimed as pass.

## Wall clock and idle

- Started ~03:40 UTC, finished ~03:48 UTC (~8 min). Idle: 0.

## Left for orchestrator / limits

- Final merged-main screenshots at 1440x900 then 375x812 for `?screen=plan&demo=1` and `?screen=iteration&demo=1`; Lane D did not capture browser screenshots.
- Product-wide lint (26 pre-existing errors) and A15 are outside this lane.
- A06 "Write spec" downloads a spec in the browser; it does not claim a write to the project folder from this screen.
- A11 Keep/Send back/Undo are local-preview controls; no live host turn is sent or reverted.
- D2-05 seed limit remains disclosed; R2-01, S2-21, D2-11 remain PARTIAL.
