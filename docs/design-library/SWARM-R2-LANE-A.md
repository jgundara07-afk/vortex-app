# Swarm R2 Lane A receipt — references visual gate and honest count

- Baseline: main `5dbed47` (R1 referenced 679/679 with 200/200 references; full blind check was 176/200).
- Branch: `lane/r2-a`.

| Row | Status | Evidence |
|---|---|---|
| P0-1a structural gate fails old cream fixture + duplicate signature | CLOSED | `tests/lane-a-reference-previews.test.ts` 5/5; old cream metadata fails, duplicate signature fails; planted structural failure drops gated count 199 -> 198 |
| P0-1b 20-preview blind check titles hidden names archetype | CLOSED (sample) | `blind-check.json`: sample 20/20 across 80/30/30/60; improved pixel-only normalized edge descriptor (32x24, luminance-controlled gradients); all 199/200; 1 failure `reference:software-social-feed-brutal-raw` |
| P0-1c count equals gate-passed count everywhere | CLOSED | One blind failure reverted: references **199/200**, total **678/679** (not 679). Manifest, UI `library-truth` (manifest-driven), tests, Slice 3/4/6 oracles updated; refs breakdown exportable 200 / inspiration-only 0 separate; 728 raw |
| P0-1d fail-first record | CLOSED with disclosure | Baseline mismatch 679 claimed vs 176 blind-passed (24 rows); gate now consumes generated blind failure IDs; tests first contract count = gate count |

## Tests and checks
- `npx vitest run`: 60 files / 572 tests passed after `npm run build` in fresh worktree (before build, `tests/install.test.ts` fails because `dist/cli/vortex.mjs` is generated).
- `npm run typecheck`: exit 0. `npm run build`: exit 0.
- Oracles: Slice 3 38/38, Slice 4 31/31, Slice 5 23/23, Slice 6 20/20.
- `npm run design:manifest`: current 728 raw, quality-gated 678/679; references 199/200.

## Limits / strongest counterexample
- Full-200 blind check is 199/200, not 200/200; one social-feed preview is excluded rather than claimed gated. 20-preview sample is 20/20.
- `npm run test:e2e` remains not run in this VM (browser libraries missing).
- Classifier was improved (still pixel-only, titles hidden) from 176 to 199 of 200; this is a gate improvement, disclosed, not a claim that all 200 pass.
