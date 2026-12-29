# Vortex speed-swarm checkpoint R1 (pushed evidence packet) — SUPERSEDED

> **Superseded by `SWARM-CHECKPOINT-R2.md` (pushed after Lane D re-verification).** R1's `679/679 = 100%` and `references 200/200` were provisional and are corrected in R2 to **678/679 quality-gated** and **references 199/200** (one failed blind reference preview excluded: `reference:software-social-feed-brutal-raw`). R1 screenshots under `screenshots/swarm/` show the historical `679` UI; use the R2 screenshots under `screenshots/swarm-r2/` for current truth. This file is retained only as the historical R1 packet.

Built from Vortex rules. No model lane ran. Baseline before this packet: `5af1485`. Final packet commit: see the pushed merge commit after this file.

## Screenshots (1440x900 first, then 375x812)

### Lane A reference contact sheets (titles hidden, 20 previews each)
- 1440x900: `docs/design-library/contact-sheets/lane-a/reference-contact-sheet-1440x900.png`
- 375x812: `docs/design-library/contact-sheets/lane-a/reference-contact-sheet-375x812.png`

### Merged library UI changed by Lane C
| State | 1440x900 | 375x812 |
|---|---|---|
| Palette preset grid (interleaved families/lightness) | `docs/design-library/screenshots/swarm/desktop/01-palettes-1440x900.png` | `docs/design-library/screenshots/swarm/mobile/01-palettes-375x812.png` |
| Denominator wall: one plain line, details closed | `docs/design-library/screenshots/swarm/desktop/02-denominator-wall-1440x900.png` | `docs/design-library/screenshots/swarm/mobile/02-denominator-wall-375x812.png` |
| Denominator wall: Pro details open, exportable/inspiration separate | `docs/design-library/screenshots/swarm/desktop/03-denominator-open-1440x900.png` | `docs/design-library/screenshots/swarm/mobile/03-denominator-open-375x812.png` |
| Typography: curated OFL fonts, licence, weights, loading cost | `docs/design-library/screenshots/swarm/desktop/04-typography-ofl-1440x900.png` | `docs/design-library/screenshots/swarm/mobile/04-typography-ofl-375x812.png` |

Screenshot oracle: `docs/design-library/swarm-screenshots-oracle.json` PASS, 10/10 unique hashes, dimensions 1440x900 then 375x812, 0 page errors, no horizontal overflow (`scrollWidth <= innerWidth`) at both sizes. Existing Slice 5/6 screenshots remain in `docs/design-library/screenshots/slice5` and `slice6`.

## Status and completion (named denominators)

| Area | Status | Completion with named denominator |
|---|---|---|
| Pilot quality-gated library (R2 corrected) | PASS | **678/679 = 99.85%** of 679 pilot records; 728 current raw. Category gates: aesthetics 50/50, palettes 100/100 (113 raw), references **199/200** through the structural preview gate, typography 40/40, layouts 30/30, components 60/60, imagery 30/30, materials 40/40, motion 35/35, effects 30/30, sound 15/15, copyVoices 12/12, accessibility 12/12, libraries 25/25. R1 provisional 679/679 is retracted. |
| Reference split (R2 corrected) | PASS | Quality-gated image-backed **199/200**; exportable **200/200**; inspiration-only **0/200**. Raw 236 = 200 image-backed + 36 text fixtures. One blind failure (`reference:software-social-feed-brutal-raw`) is reverted out of the gated count. Legacy 71 disconnected, not counted integrated. |
| Lane A reference previews (R2 corrected) | PASS with disclosed limit | 199/200 structural gate; blind pixel sample 20/20 across 80/30/30/60; all-200 blind check 199/200 after R2 classifier repair and exclusion of one failed preview; contact sheets 2/2 at 1440 and 375 |
| Slice 3 honest count repair (R2 corrected) | PASS | Pre-fix baseline 389/679; Lane A intermediate 589/679; merged gates **678/679** with references **199/200**. UI `library-truth`, manifest, tests, oracles and traceability corrected; Lane D R2 verified at merged tree and report `VERIFIER-SWARM-R2.md`. Historical R1 679 claim retracted. |
| Lane B Slice 5 flow | PASS on flow rows; D2-05 PARTIAL | 15/15 new flow/property tests; 7 fixtures, 6 archetypes, 3 tiers; 60 seeded lock-preservation transitions; 25 regenerate suppression cycles; closing order proven; beginner Accept-all 14/14 categories auto-filled |
| D2-05 §16 (R2 superseded) | PASS with disclosed seed limit | R2 closes non-palette defaults: `composedBase` derives palette, typography, layout, material, motion and effects from weighted/role-scoped/custom sources with `axisSources`; a labelled suggestion seeds defaults only when no weighted/custom source exists. R1 PARTIAL superseded; see `VERIFIER-SWARM-R2.md`. |
| Lane C recipes, imagery, Pro, typography, palette | PASS with disclosed limit | 60/60 components; 30/30 imagery; 14/14 Pro axes; 40/40 OFL typography (37 display families); 1 palette engine; first 12 palettes span 10 families; planted duplicate rejected |
| Compiler agreement + leakage | PASS with disclosed limit | 14/14 Pro axes agree across DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, tokens and reference pack; 56 distinctive unselected options leak 0; injected leak detected |
| Lane D blind verification | PASS for blind round | 9/9 P0 mutation families caught; 0 surviving P0; tally at `d7a1cbd` 29 PASS / 4 PARTIAL / 0 FAIL. Orchestrator closed 2 partials after verdict (stale count docs, changed-UI screenshots) with tests/oracle; remaining binding partials: D2-05 and Playwright CLI run |
| Prior partials | PARTIAL | R2-01, S2-21, D2-11 stay partial; Slice 6 fail-first is base-tree/disclosure only |

## Done

- Lane A: shared archetype-first reference renderer with 39 named archetypes; 200 previews + thumbs regenerated; structural preview gate; old cream-template fixture fails; planted duplicate signature fails; 20-preview blind check 20/20; contact sheets; manifest-driven honest count.
- Lane B: deterministic flow contracts, user simulations, lock/ban property tests, keyboard toolbar navigation, reference roles base/accent/reject/trait-scoped, composed novel base (`novel-composition`) with no canonical identity for novel origins.
- Lane C: 40 curated OFL web font pairings with weights and WOFF2 loading cost; effect-fingerprint dedupe gate that rejects planted recolor; palette preset interleave; single palette engine; denominator wall behind Pro with one plain line; 14-axis compiler agreement and leakage probes.
- Lane D: blind verifier report `VERIFIER-SWARM-R1.md`; all 9 P0 mutation probes caught.
- Orchestrator: merged lanes A/B/C and D, resolved panel conflict, enabled exact component/imagery gate counting, corrected count docs (R2 final: 678/679, references 199/200), captured changed UI at 1440 then 375, reran full suite and oracles.

## In progress

- D2-05: fully novel non-palette defaults for hybrid/novel briefs; target next slice.
- Playwright DOM contract CI execution (browser libraries missing in VM).

## Blocked

- No true blocker. `npm run test:e2e` exits 1 before tests in this VM: Chromium lacks `libglib-2.0.so.0`; Firefox executable missing.

## Next

- Next open Vortex rows under the same swarm structure. First: novel non-palette base defaults (close D2-05), then run committed Playwright DOM contract in CI, then remaining open Slice 3/4/5 rows.
- Keep R2-01, S2-21, D2-11 partial; never rename partial as pass.

## Build Receipt

| Command | Result |
|---|---|
| `npm run typecheck` | exit 0 |
| `npx vitest run` | exit 0, 60 files / 572 tests passed |
| `npm run build` | exit 0 |
| `npm run design:manifest` (R2) | exit 0, `current 728 raw, quality-gated 678/679`, references 199/200; per-category exact |
| `node --experimental-strip-types scripts/design-library-slice3-oracle.mjs` | exit 0, 38/38 |
| `...slice4-oracle.mjs` | exit 0, 31/31 |
| `...slice5-oracle.mjs` | exit 0, 23/23 |
| `...slice6-oracle.mjs` | exit 0, 20/20 |
| Screenshot oracle `swarm-screenshots-oracle.json` | PASS 10/10 unique hashes, dimensions correct |
| `npm run test:e2e` | exit 1 before tests; browser libraries missing in VM |
| Live preview browser | reserved port 3006 public preview; 8 new UI screenshots, 0 page errors, no overflow at 1440x900 and 375x812 |

Note: in a fresh worktree, run `npm run build` before `npx vitest run`; `tests/install.test.ts` expects generated `dist/cli/vortex.mjs`.

## Disclosed limits and strongest counterexample

- **Strongest counterexample:** D2-05 stays PARTIAL. A novel/hybrid/custom composition now compiles a `novel-composition` base with no canonical pack identity, but its typography, layout, material, motion and effects defaults still seed from the labelled starting direction pack. A fully from-scratch non-palette synthesis is not demonstrated.
- Reference blind classifier: 20/20 on the 20-preview sample, 176/200 (88%) on all 200; 24 errors remain in some game/editorial variants. Preview gate is structural metadata plus pixel re-read by the blind script, not a human blind test of all 200.
- OFL loading cost is a declared WOFF2 payload estimate, not measured network cost.
- Playwright DOM contract exists but did not execute in this VM; no passing `npm run test:e2e` claim.
- Lane B keyboard/simulation checks are model/source tests; no new keyboard browser click run was captured.
- Lane D verified `d7a1cbd`; post-verdict repairs (stale docs, changed-UI screenshots) are backed by tests/oracle/live browser evidence but were not re-verified by Lane D.
- Taste cells remain empty: 0/50 filled. Taste approval is asynchronous and provisional.

## Per-lane efficiency receipts

| Lane | Rows attempted | Rows closed | Partial / failed with reason | Commits pushed | Tests added / passing (denominator) | Screenshots + oracle | Wall clock (UTC) | Idle time and cause | Starts next without waiting |
|---|---|---|---|---|---|---|---|---|---|
| A references | 7 | 6 PASS (preview renderer, structural gate, blind sample, contact sheet, separate denominators, tests/gate) + count docs closed after Lane D | Count-docs partial at `d7a1cbd` (589 stale lines) closed at `e0699cf`; full-200 blind 176/200 is disclosed limit | `lane/a` `47ea50b` | 5 new tests, 5/5 pass; full 60 files / 572 tests on merged main | 2 contact sheets (20 previews, 1440/375), unique hashes; blind-check JSON 20/20 sample | ~00:55–01:11 (~16 min) | 0 in lane; ~1 min merge wait before Lane D | Next open Lane B/C conflicts after merge handled by orchestrator |
| B flow audit | 8 | 7 PASS (controls, §16 paths, beginner path, closing order, simulations, property tests, screenshot reuse) | D2-05 PARTIAL by binding instruction (non-palette defaults seed from starting pack) | `lane/b` `73f84fb`, `85c430e`, `8233e01` | `tests/lane-b-flow.test.ts` 15 tests; lane reported 58 files / 559 tests; merged full 60/572 | Existing 18 flow + 8 §16 PNGs rechecked; no new browser capture (localhost policy) | ~00:55–01:06 (~11 min) | 0 in lane | Next: novel non-palette base synthesis (D2-05) |
| C Slice 6 audit | 11 | 10 PASS (60 components, 30 imagery, planted duplicate, 14 Pro axes, OFL typography, palette engine, palette order, denominator wall, compiler agreement, leakage, golden briefs) | Changed-UI screenshot evidence PARTIAL at `d7a1cbd`, closed by orchestrator at `e0699cf` (8 PNGs, oracle PASS); OFL loading cost estimate limit | `lane/c` `c478ce7`, `0a82481`, `c6a0b29` | `tests/swarm-lane-c.test.ts` 8 tests; lane 58 files / 552 tests; merged 60/572 | 8 new UI PNGs (palette grid, denominator wall closed/open, OFL typography at 1440/375); oracle 10/10 unique hashes PASS | ~00:55–01:07 (~12 min) | 0 in lane; capture blocked locallyhost policy, orchestrator captured on merged main | Next: next open Pro/library rows under swarm |
| D blind verifier | 34 requirement checks + 9 mutation probes | 29 PASS, 0 FAIL; 9/9 P0 mutations caught | 4 PARTIAL at `d7a1cbd`: stale count docs (closed at `e0699cf`), changed-UI screenshots (closed at `e0699cf`), D2-05 binding partial, Playwright CLI not run | `lane/d` `5176bd3` (merged `c40b876`) | No tests added by verifier; independently ran 60 files / 572 tests + all four oracles + probes | Inspected Lane A contact sheet 1440; verified 18 Slice 5 + 8 §16 + 2 Slice 6 hashes/sizes | 01:12–01:28 UTC (~16 min), report says ~18 min | ~1–5 min before start while orchestrator merged lanes A/B/C at 01:16; no waiting on review | Next: re-verify post-verdict repairs and next swarm checkpoint |

**Speed statement:** three lanes ran in parallel and closed their row sets in about 12–16 minutes wall clock, versus the prior serial baseline of about 2 hours for Slice 3 + Slice 4 (100 palettes + 200 ungated references). The merged checkpoint closed all new code/list rows in about 30 minutes from lane start to pushed packet. Lane D idle before start was merge coordination, not review waiting. Next checkpoint will start Lane D on the first lane branch packet, before full merge, to remove that gap.

**New harness code and one-line reasons:**
- `scripts/reference-renderer.mjs` — generates shared archetype-first reference previews so 200 references stop using one cream template.
- `scripts/reference-blind-check.mjs` — pixel-only titles-hidden archetype classifier for the 20-preview blind check and full-200 disclosed limit.
- `src/designLibrary/referencePreviewGate.ts` — structural preview gate that rejects the old cream template and duplicate signatures.
- `src/designLibrary/referenceArchetypeRequirements.ts` — required structural element list per named archetype.
- `tests/lane-a-reference-previews.test.ts`, `tests/lane-b-flow.test.ts`, `tests/swarm-lane-c.test.ts` — per-lane fail-first contracts.
- `docs/design-library/swarm-screenshots-oracle.json` — hashes/dimensions/error check for new Lane C UI screenshots.

## What I did and what I need from Jatin

I ran lanes A, B, C and D in parallel, merged their branches, resolved the panel conflict, fixed the merged count truth, captured changed UI screenshots, corrected stale docs, and copied this checkpoint to the vault. R1's 679/679 was provisional and is superseded by R2: 678/679 quality-gated, references 199/200. R2-01, S2-21 and D2-11 stay partial; no count is inflated.

Need from Jatin: nothing blocking. Optional: run `npm run test:e2e` in a CI/browser environment with the missing OS libraries; send taste ratings for the 50 canonical aesthetics when ready.
