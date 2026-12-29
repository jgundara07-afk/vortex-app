# Swarm R4 Lane A receipt — V14-A01 Home + carried reference health

- Branch: `lane/r4-a` off main `0896b3a` (worktree `wt-r4-a`).
- Fail-first record: `docs/design-library/fail-first-r4-lane-a.txt`.

## Rows
| Row | Status | Evidence | Commit |
|---|---|---|---|
| V14-A01 Home screen inside window shell | CLOSED for Home UI; A01 stays PARTIAL for VM window launch limit | `src/v2/Slice2App.tsx` `screen === 'home'` now renders `data-testid="v14-home"`, `data-v14-screen="home"`, `v14-home-start` (`aria-label="Start a new build"`), `v14-home-recent`; `src/v14/r4-home.css` muted purple hero; test `tests/v14-a01-home.test.ts` 3/3. No localhost path or terminal questionnaire on Home. **Limit:** Electron window cannot launch in this VM (missing `libglib-2.0.so.0`), so the in-window proof stays PARTIAL; the Home UI itself is code-tested and orchestrator captures 1440/375 merged-main screenshots. | `f1880c3` |
| Carried reference health row (`DELTA-REVIEW-SWARM-MERGE.md`) | CLOSED | All-200 pixel blind check **200/200**, sample **20/20**, failures `[]`; per-archetype table in `docs/design-library/contact-sheets/lane-a/blind-per-archetype.md` shows every archetype passing (39 archetypes, 0 failed ids). Strengthened skeletons: `film-title-card` (cinema letterbox, sprocket strips, title panel, play badge), `exhibition-poster` (poster frame, three stacked artwork cards, date strip), `hardware-panel` (display, three big knobs, four vertical faders, output switches), `civic-wayfinding` (signpost with three arrow boards and legend), `transit-map` (three bold routes, interchange rings, station legend). Contact sheet background changed to dark neutral (28) so cream previews have clear edges. Regenerated 200 records / 400 PNGs and both contact sheets; structural gate and tests stay green. | `4bf156c` |

## Tests and checks (lane-local; merged denominator owned by orchestrator)
- `npx vitest run tests/v14-a01-home.test.ts` -> 3/3 passed.
- `npx vitest run tests/lane-a-reference-previews.test.ts tests/slice3-references.test.ts` -> 14/14 passed.
- `npm run typecheck` -> exit 0.
- `npm run build` -> exit 0 (needed before `tests/install.test.ts` in fresh worktree).
- `npx vitest run` -> exit 0, **71 files / 601 tests** (lane-local; one new test file added by this lane).
- `node --experimental-strip-types scripts/generate-slice3-references.mjs` -> exit 0, 200 records / 400 PNGs.
- `node --experimental-strip-types scripts/reference-blind-check.mjs` -> exit 0, `blind sample 20/20, all 200/200`.
- `npm run design:manifest` -> exit 0, quality-gated 679/679, references 200/200.
- `npm run test:e2e` -> NOT RUN in this lane; VM browser limit remains.

## Limits and strongest counterexample
- A01 remains **PARTIAL** at acceptance-row level because the Electron window cannot run in this VM; Home screen UI is implemented and tested, not a full live-window pass. Do not rename A01 PASS.
- Per-archetype check is the same pixel-only title-hidden classifier; all 39 archetypes pass 200/200, but it is not a human visual review. Contact sheet dark background improves cream edge contrast; previews remain procedural.
- Final 1440x900 then 375x812 screenshots for Home and contact sheets are captured by orchestrator on merged main and included in the final row evidence; no lane screenshots claimed.
- `npm run test:e2e` remains NOT RUN; no e2e pass claimed.

## Efficiency receipt
- Rows attempted: 2; closed: 2 (A01 Home UI with window-run limit disclosed; reference health row).
- Commits: `f1880c3` (A01 Home), `4bf156c` (reference health), plus this receipt commit.
- Tests: lane-local **71 files / 601 tests**; single merged denominator owned by orchestrator; blind 200/200; manifest 679/679 refs 200/200.
- Wall clock: started ~03:26 UTC, finished ~03:35 UTC (~9 min). Idle: 0.
- Starts next without waiting: orchestrator merges and captures merged-main screenshots; Lane D verifies merged pushed tree.
