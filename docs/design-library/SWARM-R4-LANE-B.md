# Swarm R4 Lane B receipt — V14-A03 exact 9 questions with collapsed specifics

- Branch: `lane/r4-b` off main `0896b3a` (worktree `wt-r4-b`).
- Row: **V14-A03** — exact 9 questions with collapsed specifics, replacing the 10-question adaptive browser flow.
- Commit: `59d8ca4` (row implementation + tests + fail-first log); this receipt commit follows.

## What changed
- Added `src/v14/v14Questions.ts`: exact 9 ids `idea, who, features, look, success, not, skill, time, specifics`; `V14_QUESTIONS` is the exact V14 `QUESTIONS` list from `src/v13/core.ts` (including question 9 `Optional specifics, collapsed inside their sections, not at the bottom.`); no `name` question and no 10th adaptive question; section mapping `idea->build, who->who, features->features, look->look, success->success, not->not`; hints and time options.
- Added `src/v14/V14SpecificsDetails.tsx` + `src/v14/a03-questions.css`: each section has a native `<details>` (collapsed by default, no `open`), with hint and editable textarea labelled `<Section> specifics`.
- Updated `src/v2/Slice2App.tsx` question screen: uses `V14_QUESTION_IDS` / `V14_QUESTIONS`; shows `Question N of 9` (`data-testid="v14-question-count"`); renders one collapsed details block for the current section on questions 0–5 and all six collapsed sections plus an "Other specifics" textarea on question 9; combines section + other specifics into `answers.specifics` for compile compatibility; removed the old name question from the browser flow (name remains editable in readback); added `data-testid="v14-question"`, `v14-question-title`, `v14-question-next`, `v14-question-back`; `finishQuestion`/`notSure`/Back use the 9-question array; skip clears specifics.
- Updated `tests/lane-b-flow.test.ts` old source contract that required `setQIndex(QUESTION_IDS.length - 1)` in Slice2App (directly encoded the old 10-question flow); engine `designEngine.ts` keeps its exported 10-question compatibility data so existing compiler/storage tests stay green.
- Added `tests/v14-a03-questions.test.ts` (4 tests): exact nine wording/order vs v13, no name/10th question, section mapping/hints, SSR collapsed `<details>` with no open attribute and editable value, and Slice2App source contract.

## Tests and checks
- Fail-first: `docs/design-library/fail-first-r4-lane-b.txt` — new test failed before implementation because `src/v14/v14Questions.ts` did not exist.
- Focused: `npx vitest run tests/v14-a03-questions.test.ts` -> 4/4 passed.
- Full lane suite: `npx vitest run` -> exit 0, **71 files / 602 tests passed** (lane-local; merged denominator owned by orchestrator).
- `npm run typecheck` -> exit 0.
- `npm run build` -> exit 0.
- Targeted eslint on new files/tests: no errors from new `src/v14` files or `tests/v14-a03-questions.test.ts`; pre-existing errors remain in `Slice2App.tsx` (`Check`, `setDirectionWeights`) and `tests/lane-b-flow.test.ts` (unused imports/non-null) and are counted in the repo's 26+ pre-existing lint errors.

## Limits / strongest counterexample
- The question screen is source/SSR tested; the lane did not open it in a live browser. Orchestrator must capture merged-main screenshots at 1440x900 first, then 375x812, and include them in the final row commit/oracle.
- `answers.name` is no longer asked in the browser question flow; it remains editable on readback and the working-title suggestion path still compiles. Question 9 keeps the exact V14 wording even though it reads as a meta-instruction; the collapsed per-section details are the actual input.
- `designEngine.ts` still exports its legacy 10-question array for compatibility; only the browser flow is replaced. No V15 scope added.

## Efficiency receipt
- Rows attempted: 1 (V14-A03); closed: 1 (code/tests; screenshots pending orchestrator capture on merged main).
- Commits: `59d8ca4` (row), receipt commit follows.
- Tests: lane-local 71 files / 602 tests; base 70 files / 598 tests; merged denominator owned by orchestrator.
- Wall clock: started ~03:26 UTC, finished ~03:34 UTC (~8 min). Idle: 0.
