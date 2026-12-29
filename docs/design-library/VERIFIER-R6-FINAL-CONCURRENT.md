# Lane V final R6 concurrent verification — pushed tree f2dc726

- Verified commit: `f2dc7269192923a168b064cd0ab5cf3f55c18b75` on `main` (pushed before this check).
- Verifier worktree: `wt-r6-final-verifier`, branch `lane/r6-final-verifier`, off pushed `f2dc726`. Not the builder on these rows. Independent input: `/tmp/r6-final-verifier-packet.md` from `gen-verifier-packet.mjs`; no builder pass claims used.
- Concurrency: this pass started while builder lanes were still writing the R6 efficiency receipt/checkpoint. The earlier Lane V pass (`6e3fa51`, merged `bfcf91a`) started from the first R6 row packet `433544a` while other rows were being built. Missing `EFFICIENCY-RECEIPT-R6` and R6 checkpoint at verification time are expected and not counted as P0 for this pass.

## Command results (independent)

| Command | Result |
|---|---|
| `npx vitest run` focused five files | exit 0 — **5 files / 28 tests passed** (`r6-lane-cache`, `turn-speed-infra`, `v14-a10-stub-run`, `v14-local-preview-proof`, `v14-windows-proof-packet`) |
| `npm run test:e2e` (all three engines) | **exit 0 — 24 passed (3.1m)**: Chromium 8/8, Firefox 8/8, WebKit 8/8 |
| `npm run typecheck` | exit 0 |
| `npm run lint` | **exit 1 — 1 error** (P0 survivor below) |
| `npm run build` | exit 0 |
| `npx vitest run` full | exit 0 — **83 files / 651 tests passed** |
| `npm run check:contrast` | exit 0 — legacy 22 screens / 4393 text nodes min 4.63:1; V14 20 screens / 1922 text nodes min 4.87:1 |

## R6 row verdicts

### Speed-cache row + repair — accepted with one lint survivor

- `scripts/lane-cache.mjs` now reads the plural summary keys (`tests`, `screenshots`) for `measuredKinds` and writes `.cache/hit-rate-<lane>.json`; the prior crash is fixed on pushed tree.
- Manifest has test entries for all seven builder lanes A–G; screenshot entries for A10 1440 and 375.
- Cold verifier cache in this worktree: `lane:start --lane D` recorded **2 test misses + 2 screenshot warm-up misses** separately; `lane:check --lane D --min-rate 0.6` then **4/4 HIT = 100%** (tests 2/2, screenshots 2/2), exit 0. `lane:start/check --lane G` recorded 2 prewarm misses then **2/2 HIT = 100%**, exit 0. Log counts: 6 misses in warm-up, 6 hits in check; warm-up misses are not counted as hits.
- Real keys recorded in `.cache/hit-rate-D.json`: `local-preview-a02-a09-a10:0b2aaffb661acf7c:true`, `build-loop:2228d54226eba0cf:true`, `a10-stub-run-1440:7643fb32df051fcd:true`, `a10-stub-run-375:a6e0d33634a286ca:true`; `whyKeyMatches` includes source/font/browser digests and original run commit.
- Integration test `tests/r6-lane-cache.test.ts` (3 tests) exercises a real pre-warm-to-hit path and was previously missing; repair `e4253c3` added it. `tests/turn-speed-infra.test.ts` still passes.
- **P0 survivor:** pushed `scripts/lane-cache.mjs` line 8 imports `existsSync` but never uses it. `npm run lint` on pushed `f2dc726` exits 1 with `'existsSync' is defined but never used`. Main worktree has an uncommitted removal, but it is not in the pushed commit. Repair: commit and push the unused-import removal in a small commit and rerun lint.

### A10 stub-run evidence — accepted as PARTIAL evidence, A10 stays PARTIAL

- `docs/v14/screenshots/a10-stub-run-1440x900.png` is exact 1440x900; `a10-stub-run-375x812.png` is exact 375x812. Both fit height and width in the capture script (no page/sideways overflow).
- Screens show: honest demo label, orchestrator (Lead) + 5 stages with states, 70% / 30% verified-check boxes from 7 of 10 done items, plain log, checkpoint state, blocked state, decision state with Accept/Send back controls, Auto and Manual toggle and copy.
- `tests/v14-a10-stub-run.test.ts` 4/4 and `tests/v14-local-preview-proof.test.ts` 10/10 pass. CSS has no raw hex colours and no emoji; uses design-library variables.
- Strongest counterexample: phone screenshot hides log lines 6–8 by CSS (`nth-child(n+6)`) so only 5 of 8 log lines are visible at 375px; all data is demo fixture data, and there is no live run, real project folder or live orchestration. A10 correctly remains **PARTIAL** in `docs/v14/V14-ACCEPTANCE.md` (11 PASS / 5 PARTIAL) and `TURN-CONTEXT.json` open rows. Acceptance row text does not yet mention the R6 stub-run evidence; that is documentation debt, not a pass claim.

### Full e2e row — accepted

- `index.html` has no `fonts.googleapis.com` / `fonts.gstatic.com`; it links `./fonts/fonts.css`. `public/fonts/` has 21 WOFF2 files plus `fonts.css`; `tests/e2e/v3.spec.ts` asserts local fonts and no external hosts.
- `src/App.tsx` uses `sessionRef` in `applySession` and the `Ctrl+Enter` handler; stale keyboard listener race is fixed. Firefox keyboard-only test passes; no test skipped or weakened.
- Independent `npm run test:e2e` exits 0 with 24/24 passed across Chromium, Firefox and WebKit. `docs/context/QUARANTINE.json` still has zero rows/tests (no engine quarantine).
- Limit: `/tmp/pwlibs` WebKit/EGL/TLS staging is VM-local and not committed; a normal machine needs the system libraries. A01 virtual-display limit is unchanged.

### Windows live proof packet — accepted with Windows-side runtime unproven

- `docs/v14/WINDOWS-LIVE-PROOF.md` and `scripts/windows-live-proof.ps1` cover A01, A02, A09, A10, A12, A13; list exact commands, expected screenshots, artifact lands, send-back zip and no-secrets rule. Static test 2/2 passes.
- Script check: `Invoke-Logged` now pushes/pops the passed working directory so fresh-clone commands run in `fresh-clone`; A01 uses real `electron.cmd` screenshot args; A09 copies `.vortex\SENT.md` and checks tool/folder/session/text; A13 builds fresh clone, doctor, pack, electron-builder and checks `release\Vortex-Setup-*.exe`; A12 records before/after git status and patch; output writes `summary.json`, `RESULT.md` and zip.
- Strongest counterexample: PowerShell script has not run on Windows in this VM; actual OpenCode live turn, SENT.md truth, NSIS/Tauri build and Galaxy delta remain unproven until Jatin runs it. A02/A09/A10/A12/A13 correctly stay PARTIAL.

## Acceptance tally and limits

- V14: **11 PASS / 5 PARTIAL / 0 FAIL of 16**; slices **0/7 complete**; A02/A09/A10/A12/A13 stay PARTIAL; R2-01/S2-21/D2-11 stay PARTIAL; no design-library % quoted as V14 completion.
- Context packet in the pushed tree still reports R5 `vortexAppHead` 7c0c89c/vault dc2b133 and R5 `testSummary` 80 files / 642 tests; it was updated per row with R6 evidence entries but the aggregate heads/testSummary need the next docs commit. Not a proof pass claim.

## P0 survivors and repair rows

1. **P0 — pushed lint fails:** `scripts/lane-cache.mjs` unused `existsSync` import; commit and push the fix, rerun `npm run lint` and confirm exit 0 on pushed tree.
2. **Docs repair (non-P0):** update `TURN-CONTEXT.json` heads/testSummary to R6 and add R6 A10 stub-run evidence line to `V14-ACCEPTANCE.md`/report; publish `EFFICIENCY-RECEIPT-R6` and R6 checkpoint with post-warm hit rates and real keys.
3. No other code/test P0 found in the R6 rows. All R6 live-row limits are disclosed and honest.
