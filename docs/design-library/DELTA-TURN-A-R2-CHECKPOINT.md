# Delta Turn A R2 checkpoint — R2-01 to R2-06

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Branch `main`, workspace `vortex-app`. Starting checkpoint `26c5de3b365a1d9646497a4cd3d202211526d4ce`; R2 pre-code evidence `7bfad12`; implementation `ee324d5`; verifier repair `345bb380be4e962a0529336b4bf0631cdbc2766d`. No model lane ran. No The-Valut file was written.

## Status + % with named denominators

| Row | Status | Named denominator | Evidence |
|---|---|---|---|
| R2-01 | Partial — content 6/6, timing limit disclosed | 6/6 R2 rows in matrix; 1/1 pre-code commit `7bfad12`; 0/1 pre-code timing for the expanded per-row outcome/scope/unknowns/assumption columns | `DELTA-TURN-A-R2-COMPREHENSION.md` maps 6/6 rows with delta citations; per-row fields and `DELTA-TURN-A-R2-UNKNOWNS.md` were completed in `ee324d5` after implementation. Pre-code `7bfad12` had the 6/6 matrix, tests declared before code and before shots. Pre-code timing of the expanded columns is not claimed; no history rewrite was done to fabricate it. |
| R2-02 | Pass — 34/34 classified | 34/34 rows (22 Slice 2 + 12 D2); 0 rows passing on builder assertion alone; 1/1 strongest counterexample; 1/1 Slice 3 eligibility statement; 2/2 live flows rerun by verifier; 50 preview checks + 76 PNGs recorded-only | Independent verifier report appended to `BLIND-VERIFIER-SLICE2.md`; verifier ran typecheck (exit 0), focused tests 54/54, full suite 488/488, R2 oracle 76/76, catalog 289/289, ranking 25 briefs/73 rows/0 leaks, and two live preview-browser flows. Browser limit: local Playwright Chromium missing `libglib-2.0.so.0`; preview-browser CDP used. |
| R2-03 | Pass — resolved-style gate and manifest drop | 50/50 aesthetics; 500/500 rendered trait assertions pass; 5/5 resolved-style tree mutations fail (`rendered-style`); 5/5 token mutations fail (`palette-roles`, `palette-limit`, `type-stance`, `material-treatment`, `forbidden-trait`); 1/1 manifest-drop test (50 -> 49 aesthetics); 10/10 distinct aesthetics at 1440 and 375 | `aestheticPreviewTree.ts` inline traits include pixel root `backgroundSize`, sprite `background`/`boxShadow`, editorial columns, brutalist raw border, hardware panel image; gate asserts resolved style and token checks; failing aesthetic drops out of `validateSlice2Catalog`. Verifier's `.dl-ae-sprite` fill/shadow counterexample was closed in `345bb38` (inline styles + gate assertion + mutation test). |
| R2-04 | Pass — 25/25 fixtures, 0 leaks | 25/25 briefs (7 named + 11 held-out + 7 adversarial); 73/73 ranked rows; 0/73 leaked; 25/25 briefs with zero failures; 3/3 direction cards with score, runner-up margin, weight changes, signals, traits, ban filtering; 1/1 `INFERENCE.json.ranking` weight check | `SLICE2_EVAL_BRIEFS` has 25 briefs. Direction weights pass through compile input; More/Less works live (`dark-calm` score 4.5 -> 5.5, `+1 dark-calm`); `INFERENCE.json` records weights and per-direction reasons. Per-brief failures: none; table below. |
| R2-05 | Pass — 9/9 locked axes and compiler agreement | 9/9 locked categories applied by `replace`/`merge`/`conflict` (0 append); 3/3 R2-05 contracts; 5/5 agreement outputs (`DESIGN.md`, `ARCHITECTURE.md`, `VORTEX-PROMPT.md`, `INFERENCE.json`, tokens); 1/1 conflict-with-revert contract; 1/1 unselected leakage mutation caught (baseline 0) | `src/compiler/libraryCompile.ts` implements all nine axes; `INFERENCE.json` now has real `tokens`, `typography`, `layout`, `material`, `effects`, `motion`, `sound`, `accessibility`, `copyVoice`, `lockedAxes`, `librarySelections`; `ARCHITECTURE.md` includes effects/accessibility; tests assert exact token equality and `4px 4px 0` effect recipe across DESIGN, ARCHITECTURE, PROMPT and INFERENCE. |
| R2-06 | Pass — current-commit evidence and taste packet | 8/8 before/after pairs (4 surfaces x 2 viewports) differ; 50/50 taste baselines with screenshots + rendered assertions; 10/10 distinct aesthetics at 1440 (via taste-1440 cards) and 375; 76/76 PNGs oracle PASS, 0 failures; 0/50 filled Jatin rulings | `docs/shots/design-library-r2/`, `scripts/design-library-r2-oracle.mjs`, `delta-a-r2-screenshots.json` (afterCommit `345bb380be4e962a0529336b4bf0631cdbc2766d`, 76 rows), `TASTE-BASELINES.md` (50 rows, 500/500 rendered assertions, blank Jatin approve/reject). Capture environment labeled: preview-browser CDP against Vite port 3006; local Playwright Chromium missing `libglib-2.0.so.0`. |

## Done

- R2-03 resolved-style trait gate and manifest exclusion; mutation contracts; taste baseline packet.
- R2-04 25 ranking fixtures with zero ban leakage, direction scores, runner-up margins, More/Less weights on all direction cards and in `INFERENCE.json`; LLM-free deterministic ranking.
- R2-05 locked-axis compiler replace/merge/conflict/readback and compiler output agreement for preset origin and all nine axes; unselected leakage mutation.
- R2-06 screenshot packet, oracle metadata, `TASTE-BASELINES.md` with empty Jatin rulings, honest environment label.
- R2-02 independent 34-row verifier classification, strongest counterexample, Slice 3 eligibility and recorded-only browser limitation; appended to `BLIND-VERIFIER-SLICE2.md`.

## Verification run in this attempt

- `npx vitest run tests/delta-turn-a-r2.test.ts` — 10/10 passed.
- `npm test` — 488/488 passed, 48 files.
- `npm run typecheck` — exit 0.
- `node scripts/design-library-r2-oracle.mjs` — PASS, 76 PNGs, 0 failures.
- Catalog: 289/289 options pass, 10/10 categories; 50 aesthetics, 40 typography, 30 layouts, 40 materials, 35 motion, 30 effects, 15 sound, 12 copy voices, 12 accessibility, 25 libraries. Quality-gated total 289/679; palettes 0/100 (13 raw), references 0/200 (36 text fixtures), components 0/60, imagery 0/30; legacy 0/87.
- Ranking: 25/25 briefs, 73/73 rows, 0/73 leaked.
- Live preview browser: Look 3/3 direction cards show score/margin/weights/More/Less; More changes score; library preview computed styles present; no horizontal overflow observed by verifier.

## Per-brief ranking failures (R2-04)

No brief failed; every brief has 0 leaked rows and a complete reason. Rows: `pixel` PASS 0 leaked; `red-black-beige` PASS 0; `analog-synth` PASS 0; `calm-booking` PASS 0; `editorial` PASS 0; `finance` PASS 0; `children-picture-book` PASS 0; `heldout-pixel-console` PASS 0; `heldout-sand-paper-crimson` PASS 0; `heldout-brushed-console` PASS 0; `heldout-hair-salon` PASS 0; `heldout-longform-journal` PASS 0; `heldout-broker-screen` PASS 0; `heldout-bedtime-tale` PASS 0; `heldout-drafting-sheet` PASS 0; `heldout-transit-directory` PASS 0; `heldout-strobe-listing` PASS 0; `heldout-riso-poster` PASS 0; `adversarial-contradictory` PASS 0; `adversarial-ban-heavy` PASS 0; `adversarial-reference-led` PASS 0; `adversarial-novel-composition` PASS 0 (no expected preset top; closest starting point labelled); `adversarial-reference-led-signs` PASS 0; `adversarial-ban-heavy-finance` PASS 0; `adversarial-contradictory-2` PASS 0.

## In progress / scheduled

- R2-01 disclosed timing limit: content complete; pre-code timing of expanded per-row fields not claimed.
- Slice 3 references (D2-06): scheduled next turn, 0/200 image-backed; rights ledger first; exportable and inspiration-only denominators separate; legacy 0/87 only after rights/preview/trait checks.
- Other D2 rows: D2-03 scheduled Slice 5 (1/10 archetypes); D2-04 scheduled Slice 5 (0/12 flow controls); D2-05 scheduled Slice 5 (0/7 §16.5 fixtures); D2-07 scheduled Slice 6 (0/40 real OFL payloads); D2-09 scheduled Slices 4/6 (palettes 0/100, components 0/60, imagery 0/30). D2-08 pass with closest-starting-point limit; D2-10 partial because Jatin taste approval is 0/50 pending and R2 docs commit follows; D2-12 pass for preset/locked harness with hybrid/reference/custom origins deferred.

## Blocked

- No true blocker for R2 or Slice 3 start. Taste approval is asynchronous: 0/50 Jatin approve/reject rulings; neither builder nor Muse fills them. Slice 3 rights acquisition may reduce exportable references; unclear rights stay inspiration-only.

## Disclosed limits

- R2-01 pre-code timing: expanded per-row outcome/scope/unknowns/assumption columns and `DELTA-TURN-A-R2-UNKNOWNS.md` landed in `ee324d5` after implementation; `7bfad12` had the 6/6 matrix and declared tests/screenshots before code. Not claimed as pre-code.
- R2-03 gate observes the shared preview tree's resolved inline style and token contract, not arbitrary stylesheet overrides using `!important`; live browser computed checks remain recorded evidence.
- R2-04 direction More/Less is a local style-pack weight map, not the full D2-04 control state machine; novel briefs still rank closest canonical presets as labelled starting points (no composed candidate yet).
- R2-05 harness covers preset origin and locked axes; hybrid/reference/custom origins plug in later (Slice 5/6).
- R2-06 oracle metadata names the implementation commit `345bb38` matching captured code; the docs/verifier metadata commit follows. Screenshots use preview-browser CDP because local Playwright Chromium cannot launch (missing OS library `libglib-2.0.so.0`); not a local desktop capture.
- Jatin taste approval is 0/50; all approve/reject cells are blank.

## Strongest counterexample

The independent verifier's strongest counterexample at `ee324d5` was the stylesheet-only `.dl-ae-sprite` fill/shadow: overriding it live made sprites vanish while the catalog gate stayed pass 289/289. Repair `345bb38` moves sprite fill/box-shadow into inline preview-tree style and requires both in the `rendered-style` assertion, with a deletion mutation test. Residual counterexample: a stylesheet override using `!important` can still hide inline styles in a browser; the gate is not a browser computed-style runner, so the live 50/50 computed check remains recorded browser evidence.

## Next

Start Slice 3 references (D2-06) in the next turn without waiting for Muse, keeping R2 rows green: rights ledger first, exportable vs inspiration-only denominators separated, 200/200 image-backed references with source/date/trait-to-take/do/do-not/tokens/role, legacy 87 only after rights/preview/trait checks, reference roles feeding §16 composition, reference-pack export with vision instructions and honest degraded labeling. Commercial screenshots, game art, posters and album art stay inspiration-only unless rights clearly allow export.
