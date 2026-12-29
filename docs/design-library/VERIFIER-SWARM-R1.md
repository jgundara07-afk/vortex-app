# Independent blind verifier report R1 — Vortex speed swarm

- Lane D, independent blind verifier.
- Commit verified: `d7a1cbd` on `main` (merge of lanes A, B, C; worktree branch `lane/d`).
- Working tree at start: clean except the `node_modules` symlink. This report is the only committed file added by Lane D.
- Scope reconstructed from the binding swarm delta (Lane A/B/C/D requirements), the repo at `d7a1cbd` (source, tests, fixtures, traceability, oracles, evidence packets, lane receipts), and prior verifier reports `VERIFIER-SLICE5-SLICE6.md` / `VERIFIER-SLICE5-SLICE6-R2.md`. Builder pass claims in the conversation were treated as unverified.

## Commands run independently

| Command | Result |
|---|---|
| `git status --short` / `git log -3 --oneline` | `d7a1cbd`; only untracked `node_modules` symlink |
| `npm run typecheck` | exit 0 |
| `npx vitest run` (first run, clean worktree) | exit 1: 59 files / 571 tests passed; `tests/install.test.ts` failed because `dist/cli/vortex.mjs` did not exist yet |
| `npm run build` | exit 0 |
| `npx vitest run` (after build) | exit 0, **60 files / 572 tests passed** |
| `node --experimental-strip-types scripts/design-library-slice3-oracle.mjs` | exit 0, `SLICE3 ORACLE PASS 38/38` |
| `...slice4-oracle.mjs` | exit 0, `SLICE4 ORACLE PASS 31/31` |
| `...slice5-oracle.mjs` | exit 0, `SLICE5 ORACLE PASS 23/23` |
| `...slice6-oracle.mjs` | exit 0, `SLICE6 ORACLE PASS 20/20` |
| `npm run test:e2e` | exit 1: Chromium headless shell fails to load `libglib-2.0.so.0`; Firefox executable missing. **DOM contract not executed.** |
| Independent probe `/tmp/lane-d-probe.mjs` + `/tmp/lane-d-probe2.mjs` | all final probes PASS (results below) |
| Visual inspection of `contact-sheets/lane-a/reference-contact-sheet-1440x900.png` | 20 unlabelled thumbnails; music player, booking calendar/slots, dashboard metrics/charts, editorial masthead/columns/pull quote, commerce grid, game play-field/HUD visible |

Note: the first full-suite failure is a build-order artifact in a fresh worktree (`dist/` is generated), not a product failure; with `npm run build` first the full suite passes. CI must build before the install test.

## Lane A rows — references fix and count truth

| Row | Verdict | Independent evidence |
|---|---|---|
| Archetype-specific previews for 200 image-backed references (music player artwork/track list/transport; booking calendar/slots/confirm; dashboard charts/metrics; editorial masthead/columns/pull quote; commerce grid/price; game play-field/HUD/sprite) | PASS | `referencePreviewGateFailures` 0/200; 200 unique structural signatures; contact sheet inspected; renderer is shared archetype-first (`scripts/reference-renderer.mjs`, `referenceArchetypeRequirements.ts`). Limit: previews are deterministic vector-style renders, metadata gate plus pixel re-read by blind script, not a human blind test of all 200. |
| Structural/perceptual gate replaces byte difference; old cream template fails | PASS | Probe: old cream-template fixture gives `1 failure(s); gated 0/1`; planted duplicate signature gives `duplicate or template structural signature`. |
| Blind check on 20 previews across 80/30/30/60, titles hidden | PASS with disclosed limit | `blind-check.json`: sample 20/20, all-200 176/200 (88%); classifier pixel-only edge-map nearest-neighbour leave-one-out. Sample is deterministic but full 200 is not 100% (24 errors concentrated in craft-warm/luxe-serif games and some editorial variants). |
| Contact sheet ≥20 previews at 1440 and 375 | PASS | 2 PNGs: 1440x900 and 375x812, 20 previews each, titles hidden, unique hashes, test verifies dimensions; 1440 inspected by verifier. |
| Honest quality-gated count globally = gates passed | **PASS in code/manifest/UI/oracles; PARTIAL in traceability docs** | At `d7a1cbd` merged gates pass: manifest **679/679** quality-gated, 728 raw, per category exact (components 60/60, imagery 30/30, palettes 100/100, references 200/200, others full). UI `library-truth` is manifest-driven; oracles updated to 679. **Stale docs:** `SLICE3-TRACEABILITY.md:38` and `SWARM-LANE-A.md:12` still say **589/679** and "components 0/60, imagery 0/30"; `SWARM-LANE-C.md:18` still says merged total may be 589. Historical lane receipts are snapshots, but the Slice 3 traceability line is an authoritative current doc and breaks "count shown anywhere equals gate count". Repair: update those lines to 679/679 with components 60/60 and imagery 30/30, note 589 was the intermediate lane-A count. |
| Exportable vs inspiration-only separate denominators | PASS | Manifest `currentBreakdown`: imageBacked 200, exportable 200/200, inspirationOnly 0/200; raw 236 = 200 + 36 text fixtures; legacy 71 not counted integrated; UI details shows both separately. |

**Lane A strongest counterexample:** a reader opening `SLICE3-TRACEABILITY.md` or the Lane A receipt sees 589/679 and components 0/60 while the merged tree and UI compute 679/679. The gate and code are correct; the stale receipt text is the counterexample to "everywhere". Secondary limit: blind classifier 176/200 on full set.

## Lane B rows — Slice 5 flow audit and repair

| Row | Verdict | Independent evidence |
|---|---|---|
| Dump -> signal readback -> Safe/Bold/Wild on real product archetype, identical content | PASS with evidence limit | Tests + oracle cover 7 fixtures, 6 archetypes, 3 tiers, same content, distinct previews; existing 18 screenshots reused. No new browser run in Lane B (preview admin policy blocked localhost); existing screenshot evidence checked unique hashes. |
| Every control as deterministic state transition (Accept all, Mix, Change, Lock, Reject, Ban trait, More/Less, 5 feedback kinds, Regenerate one axis/unlocked, Search, Compare, Undo, Reset) | PASS | `tests/lane-b-flow.test.ts` 15/15 + `slice5-directions.test.ts` 13/13 + oracle 23/23; deterministic replay hash and undo hash tests. |
| §16 origin, weighted influences, reference roles (base/accent/reject/trait-scoped), custom axis values, Save as custom, reuse, snapshot safety | PASS | `slice5-section16` 7/7 + lane-b tests; probe: novel description compiles with `stylePackId=none`, `packId=novel-composition`, `aestheticName=Custom composition (description-led)`, composedBase present, closest starting suggestion only. |
| Novel base gap (D2-05) | **PARTIAL (binding instruction)** | Lane B added explicit novel-composition base with no canonical identity and composed palette from roles/hybrid/custom; non-palette defaults still seed from starting direction pack (disclosed). Delta row 5 in this turn explicitly says D2-05 stays honestly partial; not renamed pass. |
| Beginner path never browses 679 options | PASS | Accept-all test: 14/14 categories auto-filled in one step; panel source has no "679 options" / "browse all 679" / "choose your aesthetic". |
| Closing question order: name second-to-last, anything-else-specific last | PASS | Probe and tests: `ANSWER_IDS` ends `name,anythingElseSpecific`; `QUESTION_IDS` ends `name,specifics`; app contains `setQIndex(QUESTION_IDS.length - 1)`; mutation swap fails invariant. |
| User simulations (beginner Accept-all, pixel direction, Galaxy red-black-beige, reference-led palette extraction, contradiction resolution, keyboard + reduced-motion) | PASS at model/source level; browser click not re-run | All simulations in `tests/lane-b-flow.test.ts` pass; keyboard toolbar source contract + reduced-motion CSS present, no clickable divs. |
| Property tests lock preservation + rejected-trait suppression | PASS | 60 seeded mixed transitions preserve locked palette/typography; my probe: 4 transitions preserve locked palette, removing lock lets it change (invariant would fail); 25 regenerate cycles suppress rejected pack/banned trait across aesthetic/palette/references; clearing bans leaks 1/1/2 results. |
| Flow screenshots at 1440 then 375 | PASS for existing; no new Lane B browser capture | 18 Slice 5 + 8 §16 PNGs exist, unique hashes 9/9, 9/9, 4/4, 4/4; oracle 23/23. |

**Lane B strongest counterexample:** composed novel base still takes typography/layout/material/motion/effects defaults from the starting direction pack (relabelled `novel-composition` and labelled closest suggestion only); a fully from-scratch typography synthesis is not demonstrated. D2-05 stays partial by directive. Also Lane B's new keyboard/simulation checks are source/model tests, not a clicked browser run.

## Lane C rows — Slice 6 components, imagery, Pro axes, typography, palette, denominators

| Row | Verdict | Independent evidence |
|---|---|---|
| 60 component recipes + 30 imagery/icon styles, quality-gated, distinct, no recolor duplicates/padding | PASS | Manifest components 60/60, imagery 30/30; 90 unique preview assets/distinct traits; validator 0 failures for 90; planted recolor clone (`modal-dialog-recolor-copy` with new id/name/trait/asset/token) fails `nearDuplicateFailures`. |
| Dedupe gate rejects planted duplicate | PASS | Probe: planted duplicate fails catalog; planted duplicate reference signature fails preview gate. |
| 14 Pro axes independently editable (preview/search/lock/reset/warnings/repair) | PASS with evidence limit | Probe: all 14 axes edit on a frozen copy while frozen state stays unchanged; conflict repair and lock tests pass; live browser probe in `slice6-evidence.json` (builder-recorded, not re-driven here). |
| Curated OFL web fonts with licence, weights, loading cost | PASS with disclosed estimate limit | Probe: 40/40 typography pairings have `SIL Open Font License 1.1`, weights without undefined, loading cost `N KB`, no "system fonts only"; 37 distinct display families. Costs are declared WOFF2 payload estimates, not live network measurements. |
| One consolidated palette engine (no third copy) | PASS | Probe: no duplicate `hexToRgb`/`rgbToHex`/`relativeLuminance`/`srgb`/`lum` definitions in compiler palette, referencePack, designEngine; all three import `slice4Palettes.ts`. |
| Denominator wall behind Pro with one plain user line; exportable/inspiration separate | PASS source; screenshot evidence PARTIAL | `library-plain-summary` line is manifest-driven; per-category + separate exportable/inspiration + legacy inside `<details data-testid="library-denominator-details">`. **No 1440/375 screenshot of the changed library UI captured** (palette grid, typography OFL text, denominator wall closed/open); Lane C explicitly defers capture to orchestrator. |
| Interleaved palette preset order | PASS | Probe: 100 presets; first 12 span 10 families; light/dark ground lightness range 229.0 (>100). |
| Compiler agreement across DESIGN.md, ARCHITECTURE.md, VORTEX-PROMPT.md, INFERENCE.json, tokens and reference pack | PASS | Probe with 14/14 Pro axes selected: `proAgreementReport.failures = 0`; INFERENCE tokens exactly equal design tokens; referenceSelections present; tests + oracle 20/20 include reference-pack checks. |
| Unselected options never leak into compiled output | PASS with disclosed limit | Probe: 56 distinctive unselected options checked, 0 leaks; injected prompt leak detected (1); option IDs absent. Generic short names checked by ID, not name. |
| Golden briefs + Jatin tattoo brief | PASS | Slice 6 tests/oracle compile 6/6 including Jatin: one artist, two chairs, no online payment, single user, Pro; payments disabled, no checkout. |
| Per-category denominators exact | PASS | Manifest categories sum to 679/679; current 728; references raw 236 = 200 image-backed + 36 text fixtures; palettes 113 raw/100 gated. |

**Lane C strongest counterexample:** all code gates pass, but the changed library UI was never captured at 1440x900 or 375x812 after the denominator-wall, OFL typography and palette-order changes. There is no visual evidence packet for those UI rows yet. Also OFL loading cost is an estimate, not measured network cost.

## Lane D rows — verification and mutations

| Row | Verdict | Evidence |
|---|---|---|
| Blind classification per row pass/partial/fail | PASS | This report; rows below/above; no builder pass claim adopted without probe/test/source check. |
| Mutation probes (9 P0 families) | PASS — all caught, no surviving P0 | Table below. |
| Strongest counterexample per lane | PASS | Named per lane above. |
| Efficiency receipts present | PASS for lanes A/B/C receipts present; orchestrator checkpoint + vault copy still required | Lane A/B/C `SWARM-LANE-*.md` include rows, commits, tests, screenshots, limits, wall-clock and next; no idle waits claimed. Lane D receipt below. |
| Honest partials preserved | PASS | R2-01/S2-21/D2-11 remain PARTIAL (prior R2 and design history); D2-05 remains PARTIAL by binding instruction; Slice 6 fail-first is base-tree/disclosure only; Playwright DOM contract not executed (exit 1, missing libs). |
| Playwright DOM contract runnable in CI | **PARTIAL** | Contract exists at `tests/e2e/direction-flow.spec.ts` and includes 18 tests across projects; `npm run test:e2e` fails before tests due `libglib-2.0.so.0` / missing Firefox. Must run in an environment with browsers installed. |
| Reports copied to vault | Not done by Lane D (orchestrator owns checkpoint/vault copy) | This report lives in `wt-lane-d/docs/design-library/VERIFIER-SWARM-R1.md` and is pushed to `origin/lane/d`; orchestrator must merge/copy checkpoint to vault. |

## Mutation probe table

| Probe | Planted mutation | Gate/test result | Caught? |
|---|---|---|---|
| Text-only previews | component record with `preview: undefined`; old cream-template reference metadata | `validateDesignOption` fails `missing preview`; reference gate fails `missing structural preview metadata`, gated 0/1 | YES |
| Read-only Pro axes | frozen state choices; each axis set to alternate | 14/14 axes change on returned state; frozen state unchanged; a read-only axis would fail the alternate-id assertion | YES |
| Duplicate recolors | planted `components:modal-dialog-recolor-copy` with new id/name/trait/asset/token; duplicate reference signature | catalog `nearDuplicateFailures` contains clone; reference gate `duplicate or template structural signature` | YES |
| Missing reference rights | reference option with `rights: undefined` | `validateDesignOption` fails `missing rights` | YES |
| Broken locks | locked palette through regenerate/mix/more; then lock array removed | lock held across 4 transitions; removing lock allows palette change and invariant fails | YES |
| Ban reintroduction | banned `brutalist` + rejected pack across 25 regenerations; clear ban/reject lists | suppressed 25/25; clearing lists leaks aesthetic:1, palette:1, references:2 | YES |
| Denominator shrink | manifest components gated set to 0 and total 619; one reference preview structure removed | `completionFailures` reports `components: 0 quality-gated of 60 pilot`; reference gate drops to 199/200 with structural failure | YES |
| Duplicate screenshots | overwrite `slice5/desktop/01-dump-entry-1440x900.png` with `02-signal-readback` | Slice 5 oracle fails 22/23; restore -> 23/23 pass | YES |
| Closing-question disorder | swap ending of `ANSWER_IDS` / `QUESTION_IDS` | endings become `time,name` and `specifics,name`; ordering invariants fail | YES |

No P0 mutation survived. All probes were run against `d7a1cbd` in `wt-lane-d`; no source changes were left behind (screenshot mutation restored with `git checkout`).

## Verdict summary

- **Lane A:** PASS on preview renderer, structural gate, blind sample 20/20, contact sheets and merged manifest/UI/oracle count. **PARTIAL** on "count everywhere": two authoritative/lane docs still show 589/679 and components 0/60. Strongest counterexample: stale traceability line vs 679/679 manifest.
- **Lane B:** PASS on controls, simulations, property tests, keyboard/reduced-motion and composed novel base. **D2-05 stays PARTIAL by binding instruction**; composed base still seeds non-palette defaults from the starting pack. No new browser capture.
- **Lane C:** PASS on 60/30 recipes, dedupe gate, 14 Pro axes, OFL typography, single palette engine, palette order, compiler agreement and leakage. **PARTIAL** on changed-library-UI screenshot evidence (not yet captured at 1440/375).
- **Lane D:** PASS for this blind round; all 9 P0 mutation families caught; Playwright CLI and vault copy remain orchestrator/CI follow-ups.

**Tallies:** Lane requirement checks: 29 PASS, 4 PARTIAL, 0 FAIL (A: 6 rows -> 5 PASS, 1 PARTIAL; B: 8 rows -> 7 PASS, 1 PARTIAL; C: 11 rows -> 10 PASS, 1 PARTIAL; D: 7 rows -> 6 PASS, 1 PARTIAL). Overall swarm acceptance is **PARTIAL pending repair**: fix stale count docs, capture changed library UI screenshots at 1440 then 375, run Playwright in CI, and copy the merged checkpoint to the vault. No surviving P0 mutation.

## Lane D efficiency receipt

- Rows attempted: 34 (A 6, B 8, C 11, D 9); closed by this verification: 29 PASS; partial: 4; failed: 0.
- Commits pushed: report commit on `origin/lane/d` (hash reported in final message); no app source edits.
- Tests added: none by Lane D; independent run: 60 files / 572 tests pass; oracles 38/38, 31/31, 23/23, 20/20; 9 mutation probes caught.
- Screenshots: inspected Lane A contact sheet 1440x900; verified hashes/sizes for 18 Slice 5 + 8 §16 + 2 Slice 6 screenshots; no new screenshots by Lane D.
- Wall clock: started ~01:12 UTC, ended ~01:30 UTC (~18 min); idle time 0; no waiting on review.
- Starts next without waiting: orchestrator merges this report, fixes stale count docs, captures changed library UI screenshots, reruns merged suite/oracles, and copies checkpoint to vault.

## Disclosed verifier limits

- Did not re-drive the live preview browser; screenshot/browser claims rely on hashes, oracle checks, source inspection and the Lane A contact sheet image.
- `npm run test:e2e` not executable here (Chromium `libglib-2.0.so.0`, Firefox missing); DOM contract is inspected/committed, not passed.
- Did not run the external vault copy (orchestrator owns vault).
- Lane C screenshot gap and stale count docs are real partials, not waived.
