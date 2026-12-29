# Swarm Lane B receipt — Slice 5 flow audit and repair

- Worktree: `/workspace/chats/0ffb26b229793f0602a6dad3/wt-lane-b`; branch `lane/b`, off `5af1485`.
- Commits: `73f84fb` (code/tests/oracle), `85c430e` (docs/evidence), final evidence refresh commit on `lane/b`.
- Wall clock: start 2026-12-29 00:51 UTC; end 2026-12-29 01:04 UTC (~13 min). Idle time: 0 min.
- Rows attempted: D2-03/D2-04 flow audit + simulations (regression protection plus new contracts); D2-05 novel composed base repair; carried flow-order/keyboard/reduced-motion checks.
- Rows closed by Lane B evidence: D2-05 novel base gap closed in code/tests (pending Lane D independent verdict); flow controls, lock/rejection property tests, simulations, question order, keyboard/reduced-motion contracts closed.
- Rows partial/failed: none in Lane B model/oracle scope. Honest limits below.
- Tests: new `tests/lane-b-flow.test.ts` 15/15 passing (fail-first recorded: 3 intended D2-05 FAILs on 5af1485; 1 contract-import error fixed before implementation). Regression: `slice5-directions` 13/13, `slice5-section16` 7/7, full suite 58 files / 559 tests, typecheck exit 0.
- Oracles: Slice 3 38/38, Slice 4 31/31, Slice 5 23/23, Slice 6 20/20; build exit 0.
- Screenshots: existing 18 Slice 5 flow screenshots reused (1440x900 then 375x812, unique hashes 18/18, no overflow, 0 page errors) and Slice 5 oracle passes; `slice5-evidence.json` now records the Lane B block. New browser capture attempt against lane dev server port 3018 was blocked by the preview browser administrator policy (`ERR_BLOCKED_BY_ADMINISTRATOR`), so no new lane-specific screenshot is claimed. No new harness code added.
- Files changed: `src/compiler/types.ts`, `src/compiler/inference.ts`, `src/designLibrary/slice5Directions.ts`, `src/v2/DirectionStudioPanel.tsx`, `scripts/design-library-slice5-oracle.mjs`, `tests/lane-b-flow.test.ts`, docs/evidence.

## What closed
1. **Novel base DesignGraph (D2-05).** `directionCompilePatch` no longer emits `stylePackId` for novel origins; it emits `customComposition.composedBase` with palette, typography, layout, material, motion and effects. Compiler sets `packId`/`aestheticId` to `novel-composition`, builds palette from colour-only/base/accent reference roles or custom palette axis or weighted hybrid, keeps explicit palette input priority, labels `fallbackLabel` "closest starting suggestion only", and keeps the starting direction name as a suggestion only. Explicit preset start keeps canonical pack.
2. **Reference roles.** `roleFields` supports `base`, `accent`, `reject`/`avoid` and trait-scoped roles; reject/avoid contribute no colour/layout traits; base and accent colour sources both named; layout-only never leaks colour.
3. **Flow simulations and property tests.** Beginner Accept-all (14 categories auto-filled, one step, no 679 browsing), pixel game quest/map, Galaxy red-black-beige music identity, reference-led palette extraction, contradiction resolution (ban beats look want), closing-question order (`name` second-last, `anything-else-specific` last), deterministic replay hash for all controls, undo restores prior hash, 60 seeded mixed transitions preserve locked palette/typography, 25 repeated regenerations suppress rejected pack and banned trait in search/choices.
4. **Keyboard + reduced-motion.** Toolbar has `onKeyDown` ArrowRight/ArrowLeft/Home/End navigation across enabled native buttons; CSS `prefers-reduced-motion: reduce` disables preview motion; contract asserts no clickable divs.

## Strongest counterexample / limits
- Composed novel base still seeds its starting typography/layout/material/motion defaults from the selected direction pack; it is relabelled `novel-composition` and the pack is a labelled closest suggestion, not forced identity. A fully from-scratch typography synthesis is not claimed.
- Lane-specific live browser interaction was blocked by admin localhost policy; UI controls are verified by native-element/source contracts and existing oracle/evidence, not a new browser run in this lane.
- The question-order check is a source/data contract; it did not click through the 10-question UI in a browser.
