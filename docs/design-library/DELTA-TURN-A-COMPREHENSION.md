# Delta turn A: restatement, plan and unknowns (written before code)

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Tree inspected: `main` at `1c3a6a7f4c6dafd67d4b44accee1c84a87bd4df3`, clean worktree before this document. Source documents read in full: attached `DESIGN-LIBRARY-COMPLETION-DELTA.md` (sections 1-16), `DELTA-REVIEW-DESIGN-SLICE2.md` (D2-01 to D2-12 and sequencing), `RUNNING-WRONG-LIST.md` P0 items 52-57. No row below comes from chat memory.

## Plain-language outcome

The design library should show previews that look like the aesthetic they name, rank briefs for inspectable reasons without leaking banned traits, and keep an honest independent verifier record. This turn fixes only the four rows in review step 1 before Slice 3 starts.

## Slice, scope and turn budget

- Slice: **Delta turn A (before Slice 3)**. Maximum two turns, then checkpoint, push and stop.
- In scope: D2-01, D2-11, D2-02, D2-08 (Delta §§4, 13.3, 13.6, 14, 15.4-15.7, 16.3; review D2-01, D2-02, D2-08, D2-11).
- Out of scope: D2-03, D2-04, D2-05, D2-06, D2-07, D2-09, D2-10, D2-12; Slice 3 references; palette controls; component imagery; flow controls.
- Starting denominator: Slice 2 quality-gated 289 / 679; aesthetics 50 / 50; verifier rows classified 0 / 22; ranking reasons 0 / 7 named briefs; trait assertions 0 / 50.
- Target denominator: quality-gated 289 / 679 unchanged (no new options count); aesthetics 50 / 50 with named trait assertions; verifier rows classified 22 / 22; named 7 + held-out 8 + adversarial 4 = 19 brief fixtures ranked with ban leakage 0; ranking reasons on 100% direction cards and in `INFERENCE.json`; 50 / 50 aesthetic previews pass trait assertions; 10 distinct aesthetic spot-checks at 1440 and 375 (20 PNGs) plus before/after pairs for changed surfaces.

## Rows in this turn

| Requirement ID | Delta section | Plain-language requirement | Current state at `1c3a6a7` | Planned change | Code/data surface | Acceptance test | Screenshot/evidence | Denominator |
|---|---|---|---|---|---|---|---|---|
| DA-01 | §15.4; D2-01 | Verifier record is in `main`, classifies all 22 rows itself and names its strongest counterexample. Partial/fail rows get repaired or restated honestly; no row rests on builder assertion. | `docs/design-library/BLIND-VERIFIER-SLICE2.md` exists in `main` at `1c3a6a7`, but has no 22-row table and names no single strongest counterexample. | Run a fresh independent auditor on the turn A tree; record its own 22-row classification and strongest counterexample; repair rejected rows or list them as disclosed limits. | `docs/design-library/BLIND-VERIFIER-SLICE2.md`, `SLICE2-CHECKPOINT.md` | Auditor-owned row table is present; builder asserts no pass row without it | Verifier record file + commit hash | 22 / 22 rows |
| DA-02 | §§14.1-14.7; D2-11 | Read the delta in full, re-trace Slice 2 against §§13-16, cite sections by number, list missed rows as new delta rows, and state repo commit inspected. | Delta absent during Slice 2 (S2-A1); no delta-cited restatement. | Write restatement, traceability, plan and assumption ledger before code; list missed Slice 2 rows `S2-M-01` to `S2-M-12` with disposition. | `DELTA-TURN-A-COMPREHENSION.md`, `DELTA-TURN-A-TRACEABILITY.md`, `DELTA-TURN-A-UNKNOWNS.md` | Doc review; every turn A row cites a delta or review section | Docs committed before code | 1 restatement + 1 matrix |
| DA-03 | §4, §13.8; D2-02 | All 50 aesthetic previews visibly carry defining traits; named trait assertions in quality gate; failed assertion means not quality-gated. | `DesignLibraryPanel` renders palette + radius + stripe/gloss only. Pixel preview is not a pixel grid; editorial has no columns; hardware has no panel/knobs; gate checks palette/geometry/texture only. | Add 50-entry trait spec and renderer (`aestheticTraits.ts`), tokens and trait assertions in gate, trait-specific DOM/CSS previews; mutations that break traits fail gate. | `src/designLibrary/aestheticTraits.ts`, `slice2.ts`, `slice2Data.ts`, `DesignLibraryPanel.tsx`, `slice2.css`, tests | Contract: 50/50 specs and assertions pass; mutations fail; browser asserts DOM/computed styles | Before/after 1440+375; 10 distinct aesthetics at 1440+375 (20 PNGs) | 50 / 50 previews; 20 spot-check PNGs |
| DA-04 | §13.6; D2-08 | Ranking reasons on every direction card and in `INFERENCE.json`: signals fired, traits matched, ban filtering, More/Less weight changes. Add held-out paraphrase and adversarial briefs; ban leakage zero. | `rankAesthetics` returns score + matchedCues; library shows score only; `buildDirections` has one recommended reason; `INFERENCE.json` has no ranking block; 7 named briefs only. | Add structured ranking reasons, weights, runner-up difference; show reasons on library direction cards and Gate 2 direction cards; add ranking block to `INFERENCE.json`; add 8 held-out and 4 adversarial briefs; More/Less weight controls at ranker level. | `slice2.ts`, `slice2Data.ts`, `DesignLibraryPanel.tsx`, `directions.ts`, `render.ts`, `Slice2App.tsx`, tests | Contract/property: 19 briefs ranked, ban leakage 0, reasons complete, weight changes inspectable, `INFERENCE.json` matches cards | Before/after ranker and look direction card screenshots 1440+375 | 19 briefs; 100% cards and `INFERENCE.json` |
| DA-05 | §16.1-16.4; P0 item 56 | Do not close the door on novel composition. No new code may require one canonical `aestheticId` where weighted influences belong. | Turning A code has `DesignGraph.aestheticId` from earlier scope (D2-05 later). Library ranker can force a top aesthetic with no novel label. | Keep turn A additions optional/weighted. Novel-composition brief is labeled closest starting points, not a forced preset replacement; no new required canonical id field. | `slice2.ts`, `DesignLibraryPanel.tsx`, traceability docs | Test: novel brief sets `novelComposition: true`, `closestStartingPoint: true`, reason says no forced preset; static check no new `aestheticId` requirement in turn A files | Json/test evidence | 1 / 1 novel fixture |

## New Slice 2 rows missed because scope came from a message (D2-11)

| New ID | Delta section | Missed requirement | Current state | Disposition |
|---|---|---|---|---|
| S2-M-01 | §3, §4 | Each aesthetic needs 3+ reference records, palette/type/layout/motion tendencies, compatible effects, common bans, suitable/unsuitable product types and one eval brief. | Palette, trait, cues, avoid bans present; 0 references per aesthetic; tendencies unstructured; one shared product list; no eval brief per aesthetic. | Deferred: references Slice 3; tendencies/eval brief Slice 5/6. Not claimed pass. |
| S2-M-02 | §13.3 | Overlapping aesthetic names need boundary definitions and unsuitable-use examples. | Traits and nearest-neighbor differences exist; no explicit overlap boundary for close pairs. | Deferred to a later delta row; disclosed in checkpoint. |
| S2-M-03 | §13.5; D2-03 | Named product archetypes (game, music, booking, dashboard, etc.) with identical content across Safe/Bold/Wild. | One `calm-booking` archetype only. | Deferred to Slice 5 D2-03. |
| S2-M-04 | §13.7; D2-04 | Full control state machine: Accept, Mix, Lock, Reject, Ban, More, Less, Regenerate, Search, Compare, Undo, Reset. | Select, lock and per-card More/Less weight controls only; no Safe/Bold/Wild flow. | Deferred to Slice 5 D2-04; More/Less weight evidence only for D2-08 in this turn. |
| S2-M-05 | §13.9 | Lazy-load categories, stated bundle/search/render budgets, offline behavior, Vortex UI keyboard/focus/target/contrast/reduced-motion and text summary for every preview. | 375 layout, focus rings, reduced motion for motion previews; no budgets, lazy loading or full accessibility audit. | Deferred to Slice 5/6 accessibility and performance pass. |
| S2-M-06 | §15.6 | Requirement coverage gate report: tests/screenshots/quality-gate assertions per denominator. | Slice 2 checkpoint reports counts and code coverage, not requirement coverage rows. | Addressed in this turn's evidence packet for the 22 Slice 2 rows and turn A rows. |
| S2-M-07 | §15.7, §14.7; D2-10 | Screenshot metadata includes route, viewport, fixture, state, commit, timestamp, hashes, requirement IDs; before/after pairs; top-of-page mobile; honest capture environment. | Oracle has subset; zero before shots; mobile scrolled; capture env disclosed. | Partly addressed now for changed surfaces (before/after, top-of-page mobile, metadata JSON); full D2-10 taste packet stays Slice 6. |
| S2-M-08 | §16.1-16.5; D2-05 | Custom and novel composition: origin, weighted influences, reference roles, custom axis values, save/reuse/versioned custom aesthetic. | Not implemented; `DesignGraph` has a canonical `aestheticId`. | Deferred to Slice 5 D2-05. Turn A adds no required canonical field and labels novel ranking as closest starting points. |
| S2-M-09 | §13.4, §13.8, §13.10 | Reference rights split exportable/inspiration-only; real OFL typography; compiler agreement across outputs and unselected filtering. | References text-only; system stacks only; agreement only partly tested. | Deferred to Slice 3 (references), Slice 6 (D2-07 typography, D2-12 compiler). |
| S2-M-10 | §15.2 | Versioned oracle fixture pack with golden briefs, held-out paraphrases, control and compiler fixtures. | 7 named briefs; 10 guard probes; no held-out ranking pack. | D2-08 adds held-out/adversarial ranking fixtures now; control/compiler fixtures stay later. |
| S2-M-11 | §§14.2-14.5 | Pre-code restatement, traceability matrix, slice plan with denominator, unknowns ledger. | Missing because delta absent (`S2-A1`). | Closed now by this document, traceability, plan and unknowns files. |
| S2-M-12 | §15.5, §15.8 | P0 mutation list and seven full user simulations. | 10 guard probes; partial simulation (36 checks), no full user simulations. | Deferred to Slice 5/6; new D2-02/D2-08 mutations added now. |

## Slice plan

- Dependencies: Slice 2 catalog and browser at `1c3a6a7`; delta attached now.
- Not built: any Slice 3 reference record/export; palette repository/controls; archetype switching; full Safe/Bold/Wild flow; custom aesthetic save; OFL fonts.
- Failure examples: a pixel preview with no pixel grid/integer scale/limited palette/sprite shapes; an editorial preview with one column; any aesthetic whose gate passes after its trait token is removed; any banned term in top results; a direction card or `INFERENCE.json` without ranking reasons; any new required canonical `aestheticId`; duplicate or fixture screenshots.

## Unknowns and assumptions

- **Blocking unknowns:** none.
- **Assumptions (reversal path in `DELTA-TURN-A-UNKNOWNS.md`):** A1 capture uses the preview browser via CDP because local Chromium lacks OS libraries (same as Slice 2); A2 trait assertions are verified by deterministic spec checks plus DOM/computed-style browser checks, not human taste; A3 weight feedback is trait-level ranking input at the brief ranker, not the full Slice 5 control flow; A4 held-out brief expectations are fixed before implementation and cue lists are not edited to fit them.

## Stop condition

Stop after D2-01, D2-11, D2-02 and D2-08 pass checks, screenshots and an independent verifier pass are recorded, commit and push to `jgundara07-afk/vortex-app` `main`, write the checkpoint, then wait for review. Do not start Slice 3.
