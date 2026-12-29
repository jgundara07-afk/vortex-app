# Turn context packet — Vortex R7

Machine-readable source: `docs/context/TURN-CONTEXT.json` (schema 1). Workers start from this packet plus only the cited row sections. Full-spec rereads need a logged reason in the receipt.

## Heads and active delta

- vortex-app HEAD before R7 hash-record sync: `f41d42c` (R7 docs truth, reviewer, repair, receipts; hash-record sync commit follows).
- Vault HEAD at R5 push: `cae212e`; active binding delta commit `bf57e37`.
- Binding: `Freebuff messages/Vortex/DELTA-TURN-SPEED.md` sections 1-8 + acceptance (`CONTEXT-1`, `LANES-2`, `GENERATORS-3`, `CACHE-4`, `INCR-ORACLE-4`, `FAIL-FAST-5`, `VERIFIER-6`, `RECEIPT-7`, `DELTA-ACCEPT`).
- Folded/settled: `DELTA-REVIEW-R3-V14.md` (`1d8f8b9`).
- Do not read unless cited: full `V14-STANDALONE-APP.md`, R3/R2/R1 checkpoints, R3 verifiers, old slice checkpoints and old screenshot sets.

## Open rows (5) — stay PARTIAL until live proof runs

| Row | State | Lane | Denominator | Blocker | Last evidence |
|---|---|---|---|---|---|
| V14-A02 | PARTIAL | F | 1 row; 4 host adapters local preview | No live host slash in VM; local adapter/fallback proof at `404fbae` | `404fbae` |
| V14-A09 | PARTIAL | F | 1 row; live OpenCode turn unreachable | No live turn/checkpoint/cost cap/SENT proof; local stub/cancel/scope proof at `404fbae` | `404fbae` |
| V14-A10 | PARTIAL | D | 1 row; live run unreachable | No live run or project folder; labelled stub-run screenshots at 1440/375 added `956631d`; mobile hides log lines 6-8; A10 stays PARTIAL | `956631d` |
| V14-A12 | PARTIAL | F | 1 row; 2 deltas not run on real Galaxy | No exported CLI turn changed Galaxy | `a6a9434` |
| V14-A13 | PARTIAL | F | 1 row; Windows install proof | No Windows/PowerShell/NSIS/Tauri proof | `a6a9434` |

Closed rows are compressed to one line each in `TURN-CONTEXT.json.closedRows` (A01, A03-A08, A11, A14, A15, A16; plus R2-01/S2-21/D2-11 PARTIAL and D2-05 seeded limit). Closed detail stays in `SWARM-CHECKPOINT-R5.md` and `VERIFIER-SWARM-R5-MERGED.md`.

## Settled decisions

- V14 UI entry: `src/v2/main.tsx` -> `Slice2App.tsx`; routes `?screen=<name>&demo=1`; legacy `src/App.tsx` v3 is separate.
- V14 acceptance R5: **11 PASS / 5 PARTIAL / 0 FAIL of 16** (A01 closed on real Electron headless-ozone window; A02/A09/A10/A12/A13 remain PARTIAL); slices **0/7 complete**. Design library is 555/679 quality-gated, refs 76 image-backed of 112 raw; never quote library percentage as V14 completion.
- 34 rows: 32 PASS / 2 PARTIAL (S2-21, D2-11); R2-01 PARTIAL separately; D2-05 PASS with seed limit.
- Section 16 novel composition has no canonical stylePackId; Safe/Bold/Wild design-only; provider-before-folder; push-equals-start; no V15.
- Taste rules: no generic filler, design-library tokens only, no emoji in UI.
- Vault: pull before write, commit `agent(Freebuff): ...`, never move/rename/delete folders, append dated updates, no secrets.

## Lane cache defaults (R6)

- Every lane test and screenshot check runs through `cached-test.mjs` / `cached-screenshot.mjs`. Manifest: `docs/context/LANE-CACHE.json`.
- Lane start: `npm run lane:start -- --lane <id>` pre-warms test and existing screenshot keys.
- Check after warm-up: `npm run lane:check -- --lane <id> --min-rate 0.6` reuses keys and writes `.cache/hit-rate-<id>.json` with real keys; warm-up misses are reported separately and never counted as hits.
- Lane V starts from the first row evidence packet, concurrently with builder lanes.

## Lanes and shared-file integrator

| Lane | Scope | Rows |
|---|---|---|
| A | Shell / Home / projects / history | V14-A01 |
| B | Question flow / readback / re-rank | closed rows |
| C | Clarity / plan controls / stream edit | closed rows |
| D | Build graph / sidebar / checkpoint controls | V14-A10 |
| E | Iteration screen / delta / history | closed rows |
| F | Install / doctor / slash / export local preview | V14-A02, A09, A12, A13 |
| G | Lint / e2e / oracle / cache / report | SPEED-* |
| V | Independent verifier (concurrent, never builder on verified rows) | ALL |

Integrator: **orchestrator (Buffy)**. Shared file merge order: `src/v2/Slice2App.tsx` A -> B -> C -> D -> E; `package.json` G only; `docs/context/TURN-CONTEXT.json` every row commit; R4 screenshot oracle updated in same commit as changed screen screenshots; verifier probes never commit source mutations.

## Generators and cache tools

| Tool | Purpose |
|---|---|
| `scripts/gen-row-packet.mjs --row V14-A01` | Row packet from context + requirement/tests/screenshots/blocker/verifier prompt/receipt fields |
| `scripts/gen-screen.mjs --name X --title ... --purpose ... --route ... --testid ...` | Token-only accessible screen scaffold; rejects emoji/missing purpose; warns if token contract missing |
| `scripts/gen-component-recipe.mjs --name ... --category components|imagery --archetype ...` | Recipe with tokens, states, variants, do-not rules, preview fixture, screenshot hook, compiler fields |
| `scripts/gen-oracle-fixture.mjs --name ... --brief ... --archetype ...` | Fixture with signals, bans, expected graph, forbidden outputs, compiler agreement, mutation probes |
| `scripts/gen-screenshot-manifest.mjs --dir ... --oracle ...` | Route/viewport/fixture/state/commit/timestamp/sha256/dHash/requirements/before-after manifest |
| `scripts/gen-verifier-packet.mjs [--row ID]` | Traceability, fixtures, commits, evidence, strongest-counterexample prompt, classification table; excludes builder reasoning/pass claims |
| `scripts/gen-receipt.mjs --input facts.json` | Nine-field efficiency receipt + targets comparison + rows/hour vs serial baseline |
| `scripts/cached-test.mjs --files ... --tests ... -- npx vitest run ...` | Keyed test cache; miss then hit; records key/runCommit/duration/why; quarantine never cached |
| `scripts/cached-screenshot.mjs --route ... --viewport ... --fixture ... --state ... --file ... --requirement ...` | Keyed screenshot cache with metadata proof (sha/dimensions/overflow/distinct/requirements) |
| `scripts/incremental-oracle.mjs [--full] [--row ID] [--probe]` | Dependency-keyed oracle; reports run/cached/skipped/denominator; --probe must catch canonical-stylePackId mutation |

Cache root: `.cache/` (untracked; `VORTEX_CACHE_DIR` overrides). Keys, invalidation rules and schemas are in `TURN-CONTEXT.json.cacheIndex`. Quarantine list: `docs/context/QUARANTINE.json`.

## Repo map and measured runtimes

- Entry: `src/v2/main.tsx` -> `Slice2App.tsx`; legacy `src/App.tsx` v3 mounts only at `/?app=v3`; CLI `bin/vortex.mjs`; Electron `desktop/electron/main.cjs`.
- Screens: `Slice2App.tsx`, `src/v14/v14Questions.ts`, `V14SpecificsDetails.tsx`, `v14Readback.tsx`, `v14Clarity.tsx`, `v14Plan.ts`, `V14Iteration.tsx`, `DirectionStudioPanel.tsx`, `BuildFlow.tsx`, `Slice4Flow.tsx`.
- Compiler/library: `src/compiler/index.ts`, `directions.ts`, `src/designLibrary/slice3References.ts`, `slice4Palettes.ts`, `slice5Directions.ts`, `slice6Library.ts`, `src/v13/core.ts`.
- Routes: `/?screen=<home|idea|question|readback|clarity|look|plan|iteration|build|delta>&demo=1&idea=...` (see JSON `repoMap.screenshotRoutes`).
- Tests: focused `npx vitest run tests/<file>.test.ts` (~1s); full `npx vitest run` **85 files / 663 tests** (~90s R6); `npm run typecheck` (~4s); `npm run lint` (~10s); `npm run build` (~10s). Browser: `npm run check:contrast` exit 0 (~30s, both audits), all-engine `npm run test:e2e` 24/24 exit 0 (~3.0m; Chromium, Firefox, WebKit), fonts bundled locally; `npm run proof:a01` real Electron headless window.
- Oracles: slice3 38/38, slice4 31/31, slice5 23/23, slice6 20/20; blind 200/200; manifest 604 raw / 555 of 679 quality-gated / refs 76 image-backed of 112 raw; pixel 72/72; R4 screenshots 12/12. Run through `incremental-oracle.mjs` for cache/scope; measurements in R5 receipt.

## Evidence index

- Checkpoint: `docs/design-library/SWARM-CHECKPOINT-R5.md`; verifier: `docs/design-library/VERIFIER-SWARM-R5-MERGED.md`.
- Acceptance/report: `docs/v14/V14-ACCEPTANCE.md`, `docs/REPORT-V14.md`.
- Manifest/oracles: `docs/design-library/count-manifest.json`, `swarm-r4-screenshots-oracle.json`, `r3-pixel-contrast-oracle.json`; R5 tests 80/642, lint 0, typecheck 0, build 0; contrast audits PASS; Chromium/Firefox e2e 8/8 each; WebKit partial/VM shim; A01 window proof and local-preview proof added.
- Partial reasons are kept in `TURN-CONTEXT.json.evidenceIndex.partialReasons`; no compressed row hides debt.
- R6 Windows live proof packet: `docs/v14/WINDOWS-LIVE-PROOF.md` + `scripts/windows-live-proof.ps1` (A01, A02, A09, A10, A12, A13; rows stay PARTIAL until live artifacts are reviewed).
- R6: A10 labelled stub-run evidence at 1440/375 (A10 stays PARTIAL); full all-engine e2e exit 0; local fonts; speed lane cache manifest + pre-warm.

## Worker startup contract

1. Read `TURN-CONTEXT.json` + active row section only.
2. Read full specs only for contradiction/missing provenance/verifier challenge; log reason in receipt.
3. Restate active rows, denominators, files, tests, screenshots, unknowns and stop condition only.
4. If a field is stale, fix the packet in the same row commit and name the stale field.

- R7 docs truth: REPORT-V14.md and V14-ACCEPTANCE.md agree on 11 PASS / 5 PARTIAL / 0 FAIL, 85 files / 663 tests, full e2e 24/24; guard tests/v14-report-truth.test.ts; vault hash in TURN-CONTEXT.json vaultHead.

- R7 live proof reviewer: `scripts/review-windows-live-proof.mjs --zip <zip>` + `docs/v14/LIVE-PROOF-REVIEW.md`; synthetic fixture `tests/fixtures/live-proof/windows-synthetic.zip`; tests/review-windows-live-proof.test.ts; A02/A09/A10/A12/A13 stay PARTIAL until real zip gives CLOSED.
