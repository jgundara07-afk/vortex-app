# Gate 2 turn 1 report: dump-first design flow + multi-user scaling

Status: turn 1 scope implemented and verified on fixtures. No model lane ran. No vault writes. No external sends.

## What shipped

1. **Dump-first entry** — paste one messy dump (text, links, image notes). `parseDump` fills the questions the dump already answers with the exact quote substring as evidence; `mergeDumpIntoAnswers` merges them and the flow skips filled questions. Links and named images are captured as notes only: never fetched, never decoded in parsing.
2. **Signal readback** — `buildSignalReadback` shows Understood / Assumed / Still unknown in plain language with provenance (`dump`, `explicit`, `domain-pack`, `style-pack`, `default`). Each understood answer line is editable and recompiles the graphs live; assumed lines are editable and recompile too.
3. **Three coherent directions** — `buildDirections` returns exactly three directions with distinct style pack, screen archetype, type stance, layout stance, one-line trade-off, and exactly one recommended pick with a reason. Directions obey explicit colour bans and the one-day scope. Non-software briefs get zero directions and keep the slice 2 redirect block unchanged.
4. **Palette three ways** — custom hex entry, describe in words, extract from a locally decoded image. Every token carries provenance `explicit` or `style-pack` with its source; described words resolve to concrete hex tokens; missing roles fall back to the style pack labelled `style-pack`. Custom/described/extracted palettes render a `Palette provenance` block in prompt and DESIGN.md and pass the new `palette-provenance` gate.
5. **Pro axes** — `proAxesFor` exposes only axes the shipped pack implements (read from its real DesignGraph fields) and lists the rest as hidden; no fake axes. The old Material/Composition/Motion/Taste Pro controls were removed from the look screen.
6. **Multi-user scaling** — new canonical prompt section `# 8. SCALING AND CONCURRENCY` (12 prompt headings now). `buildScalingPlan` generates asks and specs from the domain pack plus explicit user cues: concurrent users, read/write ratio, realtime, uploads, auth/tenancy, data per user; cache keys with TTL and invalidation, queue jobs with retries and idempotency, indexes, pagination, rate limits, connection pooling, stateless API, object storage, observability, load-test thresholds and cost caps. Single-user briefs stay SQLite and are labelled single-user; multi-user briefs get Stateless Node 22 API + PostgreSQL 16 + Redis 7 + S3 object storage and are labelled multi-user. Negated clauses ("no accounts", "no login", "no cloud sync") do not trigger the multi-user cue. New `scaling-label` gate checks both directions; fixtures cover one single-user and one multi-user brief.
7. **UI** — `src/v2/Slice2App.tsx`: dump preview with fills and evidence, dump-filled question badge/quote, signal readback screen with provenance chips and editable inputs, three-direction cards, palette three-way panel with provenance badges and local image decode, Pro axes panel, non-software skip to redirect plan.

## Fixture runs (deterministic compiler, from `scripts/compiler-gate2-proof.mjs`, output in `docs/compiler-gate2/gate-results.txt`)

- golden-learning-game: PASS 29/29 gates; scaling=single-user; style=pixel-16bit; domain=learning-game.
- heldout-music-vinyl: PASS 27/27 gates; scaling=single-user; domain=music-library.
- non-software-cinema: PASS 18/18 gates; scaling=single-user; redirect branch; design directions = 0.
- multi-user-team-board: PASS 28/28 gates; scaling=multi-user; style=minimal-utility.
- single-user-reading-tracker: PASS 28/28 gates; scaling=single-user; style=minimal-utility.
- dump: 8 fills, 1 link, 1 image note, every quote exact; readback understood=13, assumed=9, unknown=4, dump line who=dump.
- directions: 3 (pixel-16bit, bright-playful, editorial-paper), recommended=pixel-16bit with reason.
- palette custom-hex / describe / extract: each PASS with `palette-provenance` gate and explicit/style-pack labels.
- Pro axes: minimal-utility 9 axes, hidden 7; pixel-16bit 9 axes including pixel-assets, hidden 7.

Prompt and INFERENCE outputs for each fixture are in `docs/compiler-gate2/*.prompt.md` and `*.inference.json`.

## Checks

- `npm run typecheck` — pass (exit 0).
- `npm run lint` — pass (exit 0, zero warnings).
- `npm test` — pass: 33 files, 348 tests (334 previous + 14 new Gate 2 tests in `tests/compiler-gate2.test.ts`).
- `npm run build` — pass (exit 0).
- Screenshots (fresh, fixture data): `docs/shots/compiler-gate2/` at 1440×900 and 375×812: dump entry (messy paste with 8/9 fills and evidence), dump question, signal readback, three directions, palette custom hex, palette describe, palette extract, Pro axes. Viewed at 1440 and 375; screenshots are fixture screens, not live model output.

## Honest labels and limits

- Everything above is a deterministic fixture/stub run. No model lane ran.
- Image palette extraction is local canvas decode of a supplied file only; nothing uploaded.
- Windows proofs (Electron window, folder picker, real `.vortex` files, live lane, Tauri, voice) remain unproven.
- Non-software redirect branches return before the `scaling-label` gate; they keep the slice 2 18-gate set and carry label `single-user` with no server plan. This is noted in the proof output as N/A (redirect branch).
- The gate allows two turns; turn 1 scope is complete.
