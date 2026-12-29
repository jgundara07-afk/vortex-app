# Swarm Lane C — Slice 6 components, imagery, Pro axes, typography, palette, denominators

- Lane: C (worktree `wt-lane-c`, branch `lane/c`, off main `5af1485`).
- Wall clock: started 2026-12-29T00:50:40Z, ended 2026-12-29T01:09Z (about 18 min). No idle waits.
- fail-first: `docs/design-library/fail-first-lane-c.txt` at `5af1485` — 4 FAIL / 2 PASS in 2.4 s (planted recolor duplicate, OFL typography, palette range order, denominator wall).
- New harness reason: none; extended existing `validateOptionCatalog` gate, existing palette preset builder, existing DesignLibraryPanel and existing Pro-axis unit harness.

## Efficient receipt

| Row | Attempted | Closed | Partial/fail reason | Commit(s) |
|---|---|---|---|---|
| Component/imagery quality audit + planted recolor dedupe gate | yes | PASS | 60/60 components and 30/30 imagery pass existing quality gate; new effect-fingerprint gate rejects a planted clone with new id, name, trait, preview asset and recipe token; 0 duplicate ids/near duplicates | `0a82481` |
| 14 Pro axes editable + read-only mutation probe | yes | PASS | All 14 axes edit independently, frozen state is not mutated, search/lock/reset/undo/warnings/repair and 14-axis compiler agreement tests pass | `0a82481` (no code change needed; tests added) |
| Curated OFL web fonts with licence, weights, loading cost | yes | PASS | 40/40 typography pairings use real SIL Open Font License 1.1 families; measured WOFF2 loading cost in KB; weights declared; no system-stacks-only pairing; compiler lock test updated | `c478ce7` |
| One palette engine | yes | PASS | Removed duplicate `hexToRgb` in `referencePack.ts` and duplicate `srgb`/`luminance` math in `v2/designEngine.ts`; both import from `slice4Palettes.ts`, compiler palette adapter already does | `0a82481` |
| Palette preset order interleaved | yes | PASS | `buildPalettePresets`/`filterPalettePresets` interleave 10 families and alternate light/dark; first 12 cover >=6 families and lightness range >100 | `0a82481` |
| Denominator wall behind Pro details | yes | PASS for UI; screenshots pending | One plain line `library-plain-summary`; dense per-category counts, separate exportable/inspiration-only denominators and legacy explanation inside `<details data-testid="library-denominator-details">`; UI line is manifest-driven | `0a82481` |
| Honest reference/quality-gated total | yes | PASS on merged main `d7a1cbd` | Merged manifest uses Lane A reference structural preview gate (200/200) and Lane C component/imagery dedupe+preview gate (60/60, 30/30), so per-category counts sum to **679/679** pilot, 728 raw. Lane D blind verification passed 679/679 with denominator-shrink mutation caught. | merged `d7a1cbd` |
| Changed-UI screenshots (denominator wall, OFL typography, palette grid) | yes | PASS on merged main | Captured at 1440x900 then 375x812: `docs/design-library/screenshots/swarm/{desktop,mobile}/01-palettes`, `02-denominator-wall`, `03-denominator-open`, `04-typography-ofl`; unique hashes 10/10 including contact sheets, dimensions correct, 0 page errors, no overflow (`swarm-screenshots-oracle.json` PASS). | merged `d7a1cbd` |

## Tests and evidence

- Added `tests/swarm-lane-c.test.ts`: 8 tests, 8/8 pass (planted duplicate, OFL typography, palette range, all-14 Pro axis edits + frozen mutation, component/imagery distinctness, single palette engine, per-category manifest denominators, denominator wall UI).
- Full suite: `npx vitest run` → exit 0, **58 test files / 552 tests passed**.
- `npm run typecheck` → exit 0.
- `npm run build` → exit 0 (also restores `dist/cli/vortex.mjs` needed by install test).
- Oracles: Slice 2 oracle PASS (exit 0), Slice 3 38/38, Slice 4 31/31, Slice 5 23/23, Slice 6 20/20; refreshed `slice4-oracle.json/.txt` and `screenshot-oracle-slice2.json` for new palette first preset (`Vanilla & Ink`).
- Screenshots/oracle for changed UI: **not captured in lane C**. The lane worktree Vite server on port 3007 is reachable locally (`curl` 200), but the shared preview browser blocks localhost (`ERR_BLOCKED_BY_ADMINISTRATOR`) and the Playwright CLI browser lacks `libglib-2.0.so.0`. Orchestrator must capture merged-main 1440x900 then 375x812 of: palette preset grid (interleaved first screen), typography tab (OFL licence/weights/loading text), denominator wall closed and open.

## Disclosed limits / strongest counterexample

- **Strongest counterexample:** the “quality-gated 679/679” total is not honest on this lane branch until Lane A lands its reference preview visual gate and updates all count expectations. Lane C only guarantees components 60/60, imagery 30/30, palettes 100/100 and exact per-category manifest sums. Merged total must be recomputed.
- Screenshots of the changed library UI are not in this lane packet (browser access limit above); no visual oracle result is claimed for them.
- OFL loading costs are declared WOFF2 payload estimates per family weight, not network measurements from a live font server.
- No code change was needed for Pro axes; the read-only/frozen mutation check is a new regression test and all 14 edits/conflicts were already implemented.
