# V14-A10 labelled stub-run evidence (R6)

- Status: **V14-A10 stays PARTIAL**. This is demo/stub evidence only. No live agent, model, project folder or live loop ran.
- Route: `/?screen=stub-run&demo=1&idea=a%20private%20galaxy%20music%20library`.
- Screenshots in this row: `docs/v14/screenshots/a10-stub-run-1440x900.png` and `docs/v14/screenshots/a10-stub-run-375x812.png` (exact dimensions; page fits the viewport with no sideways overflow).
- Honest label on screen: "Labeled stub run. Demo data from the built-in stub lane. No live agent, model or project folder is used."
- Shown on both screenshots:
  - Orchestrator and stages: Lead (Orchestrator, active), Plan, Design, Build (done), QA (waiting).
  - Percentage boxes from verified checks: 70% (7 of 10 checks verified) and 30% (3 of 10 checks open), computed as `round(done / total * 100)`.
  - Plain log: five plain-English demo lines on the phone view, eight on desktop.
  - Checkpoint state: paused at checkpoint 1 of 2 at 70%, 1440 x 900 still waiting.
  - Blocked state: QA is blocked by the checkpoint decision.
  - Decision state: keep the 1440 still or send one line back; demo buttons Accept still / Send back / Reset decision.
  - Auto and manual states: Auto and Manual toggle with plain copy; default Auto.
- Tokens: `src/v14/r6-stubrun.css` uses design-library CSS variables only; no raw hex colours, no emoji.
- Tests: `tests/v14-a10-stub-run.test.ts` (4/4) checks demo label, data math, states/controls, token-only CSS, exact screenshot files/dimensions. `tests/v14-local-preview-proof.test.ts` (10/10) remains green.
- Capture: `npm run shots:a10` (needs dev server on `:3000` and staged browser libs in `/tmp/pwlibs`). Script also clicks Manual, Auto and Send back to assert state changes, checks no overflow and viewport fit, and fails on console errors.
- Still unproven (why PARTIAL remains): live loop against a real host CLI, live checkpoint screenshot of a built app, a real project-folder live run, and live orchestration. Jatin's single Windows sitting packet covers the live proof: `docs/v14/WINDOWS-LIVE-PROOF.md`.
