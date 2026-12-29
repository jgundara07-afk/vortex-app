# Swarm R4 Lane C receipt — V14-A04 readback and V14-A05 clarity board

- Branch `lane/r4-c` off main `0896b3a` (worktree `wt-r4-c`). No merge to main. Node_modules symlink is untracked and not committed.
- Rows: 2 attempted, 2 closed at code/test level. Final merged-main screenshots and oracle are owned by the orchestrator (the lane cannot use the reserved preview port from its worktree); the orchestrator will capture 1440x900 then 375x812 for `?screen=readback&demo=1` and `?screen=clarity&demo=1` and include them in the final row commits.

## Rows and commits

| Row | Status | Commit | Evidence |
|---|---|---|---|
| V14-A04 readback assumption edit re-ranks and re-lints, skipped look, conflicts, max 3 clarifying questions | CLOSED in lane | `b8afd5d` | `src/v14/v14Readback.tsx` adds `v14ReadbackModel`, conflict detection (look vs palette/bans), skipped/vague look detection, clarify capped at 3, editable assumptions that change `rankLibrary` top 3 and `lintPrompt` failed details. `ReadbackV14Panel` is wired into `Slice2App` readback with test ids `v14-readback`, `v14-readback-assumption`, `v14-readback-conflict`, `v14-readback-clarify`, `v14-readback-rank`, `v14-readback-lint`, `v14-readback-skipped-look`, and an open-clarity button. Test `tests/v14-a04-readback.test.ts` 4/4. |
| V14-A05 clarity board groups, budgets, actions and reference image grid | CLOSED in lane | `5424ca5` | `src/v14/v14Clarity.tsx` makes `clarity` a real screen (`?screen=clarity&demo=1`, alias removed), 9 named groups; budgets Beginner 6 / Builder 8 / Pro 9 with See all showing all 9; max 3 choices per group; selected groups collapsed and unclear groups open; Accept all / Change / See all / Skip all; 3 reference images from `/library/*`; font specimens, palette on real surface, material recipe; Pascal test ids `v14-clarity-*`. Test `tests/v14-a05-clarity.test.ts` 4/4. |

## Tests and checks (lane-local; merged denominator owned by orchestrator)

- `npx vitest run tests/v14-a04-readback.test.ts tests/v14-a05-clarity.test.ts` -> exit 0, 8/8 passed.
- `npm run typecheck` -> exit 0.
- `npm run build` -> exit 0.
- `npx vitest run` (after build) -> exit 0, **72 files / 606 tests** passed (lane-local; baseline 70/598 + 8 new tests). Fresh worktree needs build first because `tests/install.test.ts` checks `dist/cli/vortex.mjs`.
- `npx eslint src/v14/v14Readback.tsx src/v14/v14Clarity.tsx tests/v14-a04-readback.test.ts tests/v14-a05-clarity.test.ts` -> exit 0.
- Fail-first: `docs/design-library/fail-first-r4-lane-c.txt` (baseline run failed missing V14 readback panel, unchanged ranking fixture, and clarity alias/screen).
- `npm run test:e2e` -> NOT RUN in this lane; never labelled passed.

## Limits / strongest counterexample

- A04 ranking/lint are deterministic local functions over the edited assumptions, not a full compiler rerun of the entire Slice2App graph; the existing readback and compiler still recompile on answer edits. The V14 panel edits local assumptions; the existing "Correct ..." inputs edit answers directly.
- A05 budgets limit visible groups (6/8/9), and each group shows the first 3 choices; extra choices in a group are not expandable in this pass (See all expands groups, not choices). Reference grid uses the top 3 ranked library images.
- No new screen CSS was added; V14 panels use existing `s0-*` classes plus a few local class names. `s2-clarity-*` classes have minimal styling from existing grid behavior; visual polish should be checked in the orchestrator screenshot pass.
- Screenshots for A04/A05 are not in this lane; they must be captured on merged main at 1440x900 then 375x812 and added with oracle update before checkpoint acceptance.
- Wall clock: started ~03:25 UTC, finished ~03:39 UTC (~14 min). Idle: 0.
