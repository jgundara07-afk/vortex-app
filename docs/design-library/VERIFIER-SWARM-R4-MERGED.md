# Verifier addendum R4 — Lane D independent merged/pushed-tree check

- Verified commit: `a2ad0d2` (`docs: update V14 acceptance tally, report and R4 checkpoint`), tree `6949a3efb0b0d9fa175d32c394d2e27eb8d912f1`; `origin/main` matched `a2ad0d2` at check time.
- Worktree: `wt-r4-d-merged` on branch `lane/r4-d-merged` (based on pushed `origin/main`). No app source or tests changed by this verifier; only this addendum is added.
- Baseline R3 main `0896b3a`; R3 vault copies confirmed at `b2135da`; R4 review `DELTA-REVIEW-R3-V14.md` folded first.

## Independent checks (run on pushed tree)

| Command | Result |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 — 0 errors, 0 warnings (26 cleared) |
| `npm run build` | exit 0 |
| `npx vitest run` | exit 0 — **77 files / 621 tests passed** (single denominator, no excluded tests) |
| `node --experimental-strip-types scripts/design-library-slice3-oracle.mjs` | exit 0 — **38/38** |
| `node --experimental-strip-types scripts/design-library-slice4-oracle.mjs` | exit 0 — **31/31** |
| `node --experimental-strip-types scripts/design-library-slice5-oracle.mjs` | exit 0 — **23/23** |
| `node --experimental-strip-types scripts/design-library-slice6-oracle.mjs` | exit 0 — **20/20** |
| `node --experimental-strip-types scripts/design-library-r3-pixel-contrast-oracle.mjs` | exit 0 — 6 screenshots, 72 text boxes, 0 failures; min Safe 4.98, Bold 5.91, Wild 5.50; synthetic low contrast rejected true |
| `npm run design:manifest` | exit 0 — **728 raw, quality-gated 679/679**; references **200/200**; palettes 113/100; aesthetics 50/50; typography 40/40; layouts 30/30; components 60/60; imagery 30/30; materials 40/40; motion 35/35; effects 30/30; sound 15/15; copyVoices 12/12; accessibility 12/12; libraries 25/25 |
| `node --experimental-strip-types scripts/reference-blind-check.mjs` | exit 0 — **sample 20/20, all 200/200**; failures `[]` |
| R4 screenshot oracle `docs/design-library/swarm-r4-screenshots-oracle.json` | PASS — declared 12, actual 12, unique SHA-256 12, every hash matches file, every dimension matches 1440x900 / 375x812, 0 page errors |
| `npm run test:e2e` | exit 1 at browser launch — **NOT RUN** (Chromium `libglib-2.0.so.0` missing; Firefox/WebKit launch closed). Attempted once; never labelled passed. |
| `npm run check:contrast` | exit 1 at browser launch — Chromium missing `libglib-2.0.so.0`; contrast audit blocked in this VM, named limit |

No discrepancy against the checkpoint metrics: tests 77/621, lint 0, build/typecheck 0, oracles 38/31/23/20, pixel 72/72, manifest 679/679 refs 200/200, blind 20/20 + 200/200, R4 oracle 12/12.

## Same-commit screenshot and oracle audit

| Row commit | Screen | Desktop 1440x900 in commit | Mobile 375x812 in commit | Oracle JSON in same commit | PNG dimensions |
|---|---|---|---|---|---|
| `3c3e7ed` | A01 home | yes `screenshots/swarm-r4/desktop/a01-home-1440x900.png` | yes `mobile/a01-home-375x812.png` | yes | 1440x900, 375x812 |
| `f75e9e5` | A03 questions | yes `desktop/a03-questions-1440x900.png` | yes `mobile/a03-questions-375x812.png` | yes | 1440x900, 375x812 |
| `f2cdaca` | A04 readback | yes `desktop/a04-readback-1440x900.png` | yes `mobile/a04-readback-375x812.png` | yes | 1440x900, 375x812 |
| `3ca6b6b` | A05 clarity | yes `desktop/a05-clarity-1440x900.png` | yes `mobile/a05-clarity-375x812.png` | yes | 1440x900, 375x812 |
| `9941937` | A06 plan | yes `desktop/a06-plan-1440x900.png` | yes `mobile/a06-plan-375x812.png` | yes | 1440x900, 375x812 |
| `e3a0251` | A11 iteration | yes `desktop/a11-iteration-1440x900.png` | yes `mobile/a11-iteration-375x812.png` | yes | 1440x900, 375x812 |
| `cea2024` | A15 all primary screens | `docs/v14/screenshots/a15-<screen>-1440x900.png` (10 screens) | `a15-<screen>-375x812.png` (10 screens), plus 768x900 (10 screens) | A15 test + 30 files in same commit | all 30 exact |

- A15: 30 files for 10 primary screens (`home, idea, question, readback, clarity, look, plan, iteration, build, delta`) x 3 viewports; all PNG dimensions exact; `tests/v14-a15-responsive-evidence.test.ts` passes inside the 77/621 suite. Source has `aria-label` in `Slice2App.tsx` (12) and `v14/*.tsx` (7 total), alt text in clarity/img markup, `:focus-visible` and `prefers-reduced-motion` in CSS. The checkpoint's 150% scaling and keyboard claims are consistent with the A15 acceptance row as **automated probe evidence**, not a human visual audit.
- R4 oracle entries: 12 screenshots across six row pairs; unique hashes 12/12; exact dimensions; no duplicate or missing files.

## R4 row verdicts

| Row | Verdict | Independent note |
|---|---|---|
| V14-A01 Home UI | CLOSED for Home UI; acceptance row stays **PARTIAL** | `v14-home`, start (`aria-label`), recent, muted purple; test 3/3; screenshots in same commit. Electron window still cannot run in VM (`libglib-2.0.so.0` missing), so in-window proof is missing; PARTIAL is correct. |
| V14-A03 Questions | **CLOSED / PASS** | Exact 9 V14 questions/order, no name/10th question, collapsed `<details>` specifics, dump evidence, skip/Back/progress, skill/time choices; tests 4/4 + lane-b-flow; screenshots present. |
| V14-A04 Readback | **CLOSED / PASS** | Skipped/vague look, conflicts, clarify cap 3, editable assumptions change ranking and lint; wired into readback; tests 4/4; screenshots present. |
| V14-A05 Clarity | **CLOSED / PASS** | Real clarity screen; 9 groups, budgets 6/8/9, max 3 choices, selected collapsed/unclear open, Accept all/Change/See all/Skip all, reference image grid, font specimens, palette surface, material recipe; explicit choice `aria-label`; tests 4/4; screenshots present. |
| V14-A06 Plan | **CLOSED / PASS** | Stream edit with checked delta, Write spec, Copy prompt, primary Export, collapsed Pro tweaks; tests 3/3; screenshots present. |
| V14-A11 Iteration | **CLOSED / PASS with disclosed local-preview limit** | Dump, chips, visual picks, one-line ask, Now/Next/Later delta cards, before/after, Keep/Send back/Undo, numbered history; tests 3/3; screenshots present. Local preview only; no live host turn sent or timed. |
| Carried reference health | **CLOSED** | Blind 200/200, sample 20/20, failures `[]`; per-archetype report 39 archetypes, 0 failed; strengthened skeletons and dark contact-sheet background present; regenerated previews present. |
| D2-05 ruling + identity test | **PASS with disclosed seed limit** | Ruling present; `tests/r4-d2-05-identity.test.ts` 2/2; changing starting suggestion keeps `novel-composition`, no canonical `stylePackId`. Seed fallback still uses suggestion pack values when no weighted/role/custom source exists, disclosed. |
| Lint / A14 | **CLOSED / PASS with disclosed VM limit** | Lint 0, typecheck/build/tests green. `npm run check:contrast` blocked in VM by missing Chromium library; e2e NOT RUN. A14 label is honest only because the VM limit is disclosed alongside the passing code checks. |
| A15 | **CLOSED / PASS with disclosed automated limit** | 30 screenshots exact dimensions; A15 test 2/2; source aria/alt/focus/reduced-motion present; automated probe evidence only, no human pixel-overlap audit. |

## Mutation / repair probes (temporary edits, restored after each)

| Probe | Mutation | Command | Result |
|---|---|---|---|
| Reference gate duplicate/template check | Disable planted duplicate signature detection in `referencePreviewGate.ts` (`(signatureCounts.get(...) ?? 0) > 1` -> `false`) | `npx vitest run tests/lane-a-reference-previews.test.ts` | **CAUGHT** — exit 1, 1 failed / 4 passed; planted duplicate test failed |
| Material trait composition | Replace `fields.material.push(\`${record.name}: ${record.traits.material}\`)` with empty string in `slice3References.ts` | `npx vitest run tests/slice3-references.test.ts` | **NOT CAUGHT** — exit 0, 9/9 passed. Low-severity coverage gap: no unit test asserts that material-trait text is carried into `composeReferenceRoles().fields.material`; structural gate/material pack tests still pass. Not a P0 regression (source is unchanged and no acceptance row depends on this text assertion), but worth adding a test later. |
| Novel-base canonical identity | Force `const selected = recommendedPack` in `slice5Directions.ts` (drop `NOVEL_COMPOSITION_ID`) | `npx vitest run tests/r4-d2-05-identity.test.ts` | **CAUGHT** — exit 1, 1 failed / 1 passed; `expected 'minimal-utility' to be 'novel-composition'` |
| Palette dedupe/count | Append a duplicate of preset 0 (id/name replaced from preset 1) to `buildPalettePresets()` in `slice4Palettes.ts` | `npx vitest run tests/slice4-palettes.test.ts` | **CAUGHT** — exit 1, 1 failed / 6 passed; expected length 100, got 101 |

- P0 survivors: **zero**. The material-trait text probe is an uncovered low-severity mutation (named above), not a P0 defect. No other survivor found.
- All probe edits restored with `git checkout -- <file>`; working tree clean except untracked `node_modules` symlink.

## V14 acceptance and 34-row classification verification

- `docs/v14/V14-ACCEPTANCE.md` parsed independently: **PASS (10): A03, A04, A05, A06, A07, A08, A11, A14, A15, A16; PARTIAL (6): A01, A02, A09, A10, A12, A13; FAIL (0).** Tally matches 10/16 PASS (62.5% of named 16 rows), 0 FAIL.
- Labels are honest: A08 vision limit disclosed; A11 local-preview limit disclosed; A14 contrast-audit VM limit disclosed (e2e NOT RUN); A15 automated-limit disclosed (no human pixel-overlap audit); A16 VM limit disclosed. A01 stays PARTIAL for VM window launch. Slices 1-7 remain **0/7 complete**; no design-library percentage is quoted as V14 completion.
- 34-row classification carried and consistent with R3: **32 PASS / 2 PARTIAL (S2-21, D2-11) / 0 FAIL across 34**. **R2-01 remains PARTIAL separately; D2-11 stays PARTIAL because it requires R2-01.** D2-05 PASS with disclosed seed limit. No row was renamed PASS without its exact partial condition removed.

## Limits

- `npm run test:e2e` attempted once: exit 1 at browser launch (Chromium `libglib-2.0.so.0` missing; Firefox/WebKit closed) — **NOT RUN**, never passed.
- `npm run check:contrast` exit 1 at browser launch (same missing library) — contrast audit not run in this VM; R3 pixel contrast oracle 72/72 covers 6 element screenshots x 3 tiers x 2 viewports, not full WCAG.
- A15 evidence is automated (PNG dimensions, test checks, source hooks, probe claims in checkpoint); no human pixel-overlap audit was rerun by this verifier.
- Taste ratings 0/50 and Gate 0 Windows remain Jatin-side, non-blocking.
- Material-trait text mutation not caught by current unit tests (low-severity coverage gap; named above). No P0 survivors.
- Vault copy of this addendum and final vault hash are owned by the orchestrator after merge.
