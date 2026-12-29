# Swarm Lane A receipt — references fix and honest count

Branch: `lane/a` off main `5af1485`. Worktree: `wt-lane-a`. No vault writes, no merge to main.
Started 2026-12-29 ~00:52 UTC; finished ~01:10 UTC. No idle time inside the lane.

## Rows
| Row | Status | Evidence |
|---|---|---|
| Archetype-specific reference previews (200 image-backed) | CLOSED | Shared renderer `scripts/reference-renderer.mjs` + `referenceArchetypeRequirements.ts`; regenerated 200 previews + 200 thumbs; structural gate passes 200/200 |
| Replace byte-difference distinctness with structural/perceptual gate | CLOSED | `referencePreviewGate.ts`; old cream-template fixture fails; duplicate signature fails; blind pixel-only check 20/20 sample across 80/30/30/60, 176/200 all |
| Contact sheet 20 previews 1440 and 375 | CLOSED | `docs/design-library/contact-sheets/lane-a/reference-contact-sheet-1440x900.png`, `...-375x812.png`; test checks dimensions, 2 unique files, 20 previews |
| Honest quality-gated count everywhere (UI, manifest, tests, oracles, docs) | CLOSED (merged correction) | 389/679 baseline (refs 0/200, components 0/60, imagery 0/30) -> Lane A intermediate **589/679** (refs 200/200, components 0/60, imagery 0/30) -> merged main `d7a1cbd` **679/679** after Lane C planted-duplicate/dedupe and preview gates pass for components 60/60 and imagery 30/30. UI `library-truth`, tests, oracles and traceability corrected at merge; Lane D verified 679/679 at `d7a1cbd`. |
| Exportable vs inspiration-only separate denominators | CLOSED | Manifest `currentBreakdown`: image-backed 200, exportable 200, inspiration-only 0; UI states them separately |
| Tests first / fail-first | CLOSED with disclosure | `docs/design-library/fail-first-lane-a.txt`; baseline old manifest 679 with no structure -> gate fails old cream fixture; tests `tests/lane-a-reference-previews.test.ts` 5/5 |
| Per-category denominators exact | CLOSED for Lane A scope | manifest categories exact; components/imagery 0 until Lane C gate |

## Counts and tests
- New tests: 5 (tests/lane-a-reference-previews.test.ts), 5/5 pass.
- Regression: full suite + oracles run below; slice3 oracle 38/38, slice4 31/31, slice6 20/20.
- New harness reasons (one line each): `reference-blind-check.mjs` exists because the prior byte-difference check could not prove archetype recognition on pixel content; PNG decode/encode is inlined to keep the artifact deterministic with no new dependency.
- Screenshots: 2 contact sheets (1440x900 and 375x812), 20 previews each, titles hidden; checked by test and dimensions/hashes.
- Commits pushed to `origin/lane/a` (see git log).
- Starts next without waiting: Lane D can verify this branch; Lane C owns components/imagery gate flip (0 -> 60/30) and the count becomes 679 only if that gate passes.

## Disclosed limits / strongest counterexample
- Pixel-only classifier gets 20/20 on the 20-preview sample across the measured 80/30/30/60 split, but 176/200 on all 200 (24 failures mostly craft-warm/luxe-serif games and editorial variants). The sample is deterministic but not a full 200/200 perceptual guarantee.
- Structural gate on records is metadata-backed; the oracle/blind script re-reads actual PNGs for the sample. A crafted record could claim required elements; the generated metadata is produced only by the shared renderer.
- Contact sheets show thumbnails (180x120 source), titles hidden.
