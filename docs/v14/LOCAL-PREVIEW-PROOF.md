# V14 local-preview proof — A02, A09, A10 (R5, 2026-12-29)

Scope: local preview only. No live OpenCode/Claude/Codex/Freebuff host, no live OpenCode build turn, no Electron window and no Windows install ran. These three rows stay **PARTIAL**. The new test `tests/v14-local-preview-proof.test.ts` adds direct local evidence; it does not rename a partial row to PASS.

## V14-A02 — Slash opens app (PARTIAL)

Proven locally:
- `src/v13/adapters.ts` writes launcher shims for OpenCode (`/vortex` command), Claude (`/vortex` skill), Codex (`$vortex` / skills picker; no custom slash command), and Freebuff (`/vortex` or `/skills` picker). Each shim runs `vortex launch --tool <tool> --idea "$ARGUMENTS" --return-file .vortex/VORTEX-PROMPT.md`, checks `.vortex/DONE`, and tells the host to report cancelled and do nothing when `.vortex/CANCELLED` exists.
- Codex and Freebuff share `~/.agents/skills/vortex/SKILL.md`; the shared file keeps the correct `--tool freebuff` / `--tool codex` command.
- `markDone` and `markCancelled` write separate markers; a cancel leaves no `DONE`, no `SENT.md`, and no prompt file in the cancel folder.
- `pushToHost` returns `sent: false` and writes no `SENT.md` for clipboard fallback or a missing session. Only a recorded same-turn/session push logs `.vortex/SENT.md`, with tool, folder, mechanism, session and text.
- `mechanismFor` labels fallback behavior and states live-host verification is not done.

Still unproven (why PARTIAL remains): no live OpenCode `/vortex` slash run, no live Claude/Codex/Freebuff host session, and no real app-window open in this VM.

## V14-A09 — Export runner (PARTIAL)

Proven locally:
- The labeled stub lane writes real files (`index.html`, `styles.css`, `app.js`, `check.mjs`, `.vortex/VORTEX-PROMPT.md`, `.vortex/history.json`) inside the chosen project folder only; it reports `labeled: true`, streams plain-English log lines without raw JSON, and records history with lane, snapshot ID and status.
- An edit turn reads `.vortex/SENT.md`, puts it into the edit-turn prompt section, records `editTurn: true` and `sentPath: '.vortex/SENT.md'` in history, and keeps the edit inside the project folder.
- `Stop` aborts a running custom-lane process tree; history records `stopped`; `restoreSnapshot` restores every file hash from the pre-turn snapshot.
- The UI source has honest local labels: `BuildFlow.tsx` says the real build runs in the desktop window and that the browser preview cannot write files; the stub lane says no live agent is used and it is labeled, not live.
- SENT.md accuracy and `sent: false` behavior are covered by the local marker/push tests above.

Still unproven (why PARTIAL remains): no live OpenCode background turn, no live checkpoint screenshot of a built app, no live cost/time cap stop, and no end-to-end live `SENT.md` accuracy run in this VM.

## V14-A10 — Live loop (PARTIAL)

Proven locally:
- `src/v2/run.ts` builds a local scripted run from the compiled prompt. The source stays `local`; percentage is exactly `round(done / total * 100)`, with 10 done items, and only moves when an item flips done.
- The scripted run pauses at the 1440 checkpoint at 70% (7 of 10 done) with a waiting approval/change card, accepts or sends back with a one-line note, then pauses at the 375 checkpoint at 80% (8 of 10 done). Agent states come from the run state (Lead, Plan, Design, Build, QA).
- `startRunThroughAdapter` returns the local scripted run when the model endpoint is missing, offline or refuses; a model-narration run is labelled `source: 'model'` with the model name. The UI source `src/v2/App.tsx` labels the local path "Local demo run, scripted from your prompt, no model configured" and the model path "Free lane narration by ...".
- `BuildFlow.tsx` and `Slice4Flow.tsx` label the stub/demo surface as labeled, not live, and demo fixtures are for the screenshot path only.

Still unproven (why PARTIAL remains): no live loop against a real host CLI, no live checkpoint screenshot of a built app, and no browser/desktop run that opens a real project folder and drives the live loop. The local stage/percentage evidence is scripted engine proof, not a live run.

## Test and check results

- `npx vitest run tests/v14-local-preview-proof.test.ts` — passed (10 tests).
- Existing related suites remain green: `tests/desktop.test.ts`, `tests/build-loop.test.ts`, `tests/export.test.ts`, `tests/v2/v5.test.ts`.
- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0.
