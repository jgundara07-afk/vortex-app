# Lane D R2 merged-commit re-verification addendum

- Independent blind verifier Lane D; separate worktree `wt-r2-d-merged`, branch `lane/r2-d-merged` off `origin/main`.
- **Merged commit verified: `ee2f610e71c7fd5a81ba5a51c5cc3ef0b751dfef`** (`origin/main` after `git fetch origin main`). App code commit `79098b3`; Lane D report merge `1350423`; R2 docs/screenshot/checkpoint commits `d3f8e93`, `07bce6f`, `f9f7be0`, `7aefa66`, `daa9275`, `66f1391`, `79098b3`, `ee2f610`.
- Previous report `VERIFIER-SWARM-R2.md` verified local merge tree `5c30320`; this addendum re-verifies the pushed merged commit.

## Commands run at `ee2f610`

| Command | Result |
|---|---|
| `git fetch origin main` | exit 0; `origin/main = ee2f610e71c7fd5a81ba5a51c5cc3ef0b751dfef` |
| `npm run typecheck` | exit 0 |
| `npm run build` | exit 0 |
| `npx vitest run` | exit 0 — **64 files / 587 tests passed** (single denominator) |
| `node --experimental-strip-types scripts/design-library-slice3-oracle.mjs` | exit 0 — `SLICE3 ORACLE PASS 38/38` |
| `node --experimental-strip-types scripts/design-library-slice4-oracle.mjs` | exit 0 — `SLICE4 ORACLE PASS 31/31` |
| `node --experimental-strip-types scripts/design-library-slice5-oracle.mjs` | exit 0 — `SLICE5 ORACLE PASS 23/23` |
| `node --experimental-strip-types scripts/design-library-slice6-oracle.mjs` | exit 0 — `SLICE6 ORACLE PASS 20/20` |
| `npm run design:manifest` | exit 0 — `current 728 raw, quality-gated 678/679`; references quality-gated 199/200; raw category row shows references 236/200; all other categories as checkpoint |
| targeted R2/contract tests (`lane-a-reference-previews`, `r2-lane-b`, `r2-lane-c-pro`, `r2-lane-c-pro-density`, `r2-lane-c-p17`, `slice6-compiler`) | exit 0 — **6 files / 23 tests passed** |
| `timeout 25s npm run test:e2e` | exit 1 — **NOT RUN** in this VM; no browser e2e pass is claimed |

## R1 repair re-check at merged commit

| Repair | Verdict | Evidence |
|---|---|---|
| R1 `SWARM-CHECKPOINT-R1.md` counts corrected/superseded | PASS with historical note | Banner marks R1 superseded; current table rows state **678/679 = 99.85%** and references **199/200**; historical `679/679 = 100%` appears only inside the retraction banner. No current claim of 100%. |
| Slice 5-6 checkpoint superseded | PASS with minor residue | Banner marks file superseded; manifest/reference rows updated to **678/679** and **199/200**. Historical build-receipt line 34 still prints the old `quality-gated 679/679`; it is under the superseded banner and not a current claim. Optional cleanup, not a code gate. |
| Old R1 screenshots marked superseded | PASS with disclosed limit | PNGs under `screenshots/swarm/` are unchanged history and still visibly show `679`; `screenshots/swarm/SUPERSEDED.md` marks them superseded and points to `screenshots/swarm-r2/`. R2 library screenshot visibly shows `Library: 678 of 679 options are quality-gated.` |
| Structural reference gate + count reconciliation | PASS | `tests/lane-a-reference-previews.test.ts` 5/5 passes; report/probe evidence: old cream metadata fails `misses structural elements`, duplicate signature fails, blind failure excluded -> references **199/200**, total **678/679**; Slice 6 oracle asserts 678/679, references 199/200, exportable 200 / inspiration-only 0 separate. |
| INFERENCE token agreement + effect recipe agreement | PASS | Independent compile probe with `effects:hard-offset` on barber brief: `tokenCount 6`, `tokenFailures 0`, `agreementFailures []`; `4px 4px 0` present in compiled `architectureMd`, `promptMd`, and `inferenceJson` (`box-shadow: 4px 4px 0 #141414`). `tests/slice6-compiler.test.ts` 3/3 passes; Slice 6 oracle reports 14 axes agree across DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, tokens and reference pack; 57 unselected checked, leaks 0. |
| P1-4 contrast + Bold copy | PASS (model/oracle + existing R2 screenshots) | Slice 5 oracle 23/23; `r2-lane-b.test.ts` contrast 7 fixtures x 3 tiers and tier-prefixed trade-off tests pass. Screenshot `02-direction-previews` shows Bold trade-off describing Bold; contrast is token/model asserted, not pixel sampled. |
| P1-5 beginner density + Pro details | PASS (source tests + R2 screenshots) | `r2-lane-b.test.ts` beginner surface contract passes; `r2-lane-c-pro-density.test.ts` 1/1 passes; R2 screenshots show beginner surface and Pro details closed/open at 1440 then 375. No clicked browser e2e run. |
| P1-6 Pro Frosted Glass trait | PASS | `r2-lane-c-pro.test.ts` 4/4 passes including generic-card and stripped-frost mutation failures; Slice 6 oracle 20/20; R2 screenshot `04-pro-frosted-glass` shows Frosted Glass preview. |
| P1-7 single denominator + e2e label | PASS | Merged suite **64 files / 587 tests**; no conflicting current denominator; `r2-lane-c-p17.test.ts` 2/2; e2e exit 1 labelled **NOT RUN**. |
| R2 screenshots + oracle | PASS | `swarm-r2-screenshots-oracle.json` independently re-hashed: `oraclePass true`, `checks 12`, `filesOk true`, `unique 12`; screenshots exist at exact 1440x900 and 375x812. Checkpoint also records browser overflow fix (mobile library scrollWidth 371 <= 375) and 0 page errors. |
| Lane A/B/C/D receipts and R2 checkpoint present | PASS in repo | `SWARM-R2-LANE-A/B/C.md`, `VERIFIER-SWARM-R2.md`, `SWARM-CHECKPOINT-R2.md` present in merged commit. |
| Vault copies P0-3 | **NOT YET CONFIRMED** | At check time 02:25 UTC, `Freebuff messages/Vortex/` in the chat vault did not yet contain `SWARM-CHECKPOINT-R2.md`, `VERIFIER-SWARM-R2.md` or `SWARM-R2-LANE-A/B/C.md`. Orchestrator is copying concurrently; this addendum must be copied there too. P0-3 remains publication-pending until the vault commit is pushed. |

## 34-row classification at merged commit `ee2f610`

Tally unchanged and honest: **30 PASS, 4 PARTIAL, 0 FAIL across 34/34 rows.**

- Slice 2 (22): 20 PASS, 2 PARTIAL (S2-13, S2-21), 0 FAIL. S2-13 PARTIAL (678/679 quality-gated, references 199/200, not full denominator); S2-21 PARTIAL (Slice 6 fail-first base-tree/disclosure only).
- D2 (12): 10 PASS, 2 PARTIAL (D2-06, D2-11), 0 FAIL. D2-06 PARTIAL (199/200 image-backed pass; exportable 200 / inspiration-only 0 separate); D2-11 PARTIAL (R2-01 partial); D2-05 **PASS with disclosed seed limit**.
- **R2-01, S2-21 and D2-11 remain PARTIAL and are never renamed pass.** D2-05 is PASS with the disclosed seed limit; no 100% claim.

## Remaining gaps (all disclosed, none a surviving P0 mutation)

1. **P0-3 vault copy pending:** R2 checkpoint, verifier report, lane A/B/C receipts and this addendum were not yet present in The-Valut `Freebuff messages/Vortex/` at 02:25 UTC; orchestrator owns the copy/push.
2. **Minor historical doc residue:** `SLICE5-6-CHECKPOINT.md` historical build-receipt line 34 still shows the old `679/679` command output under its superseded banner; `SWARM-CHECKPOINT-R1.md` retraction banner quotes `679/679 = 100%` as retracted history. Current claims are 678/679 and 199/200.
3. **Historical R1 screenshots** still display `679`; marked superseded, not recaptured.
4. `npm run test:e2e` remains **NOT RUN** in this VM (exit 1 from missing browser libraries/executable).
5. P1-4 contrast remains token/model asserted in the oracle, not sampled from screenshot pixels.
6. Taste ratings remain **0/50** (Jatin, non-blocking).

## Lane D efficiency receipt (merged re-check)

- Rows attempted: merged-commit re-verification of R2 repairs + R1 repairs + 34-row classification + vault presence check. Closed: re-verification PASS; 34-row classification updated; vault copy pending (NOT YET CONFIRMED).
- Commits: one addendum commit on `lane/r2-d-merged` (hash reported in final message); no app edits.
- Tests: single denominator **64 files / 587 tests**; targeted contracts 6 files / 23 tests; four oracles 38/38, 31/31, 23/23, 20/20; manifest 678/679; screenshot oracle 12/12 unique. `npm run test:e2e` NOT RUN.
- Wall clock: started ~02:21:30 UTC, addendum written ~02:27 UTC (~5.5 min). Idle: 0.
- Starts next without waiting: orchestrator pushes vault copies including this addendum; remaining V14 acceptance rows next; R2-01, S2-21, D2-11 stay partial.
