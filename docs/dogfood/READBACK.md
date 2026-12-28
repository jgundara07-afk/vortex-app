# Gate 4 dogfood readback

Lane: off. Model lane did not run. Every compiled file says: `Built from Vortex rules. No model lane ran.`

This is a human readback of two real briefs, not a claim that the compiler is proven. Gate 0 still needs Jatin's Windows laptop.

## Galaxy Music Library

Sources: read-only Galaxy repo at `908c548f3cba1bae140ab350d4b409800a3862d8` plus read-only vault notes. Exact list in [galaxy/BRIEF.json](galaxy/BRIEF.json). Full outputs in [galaxy/](galaxy/).

### Got right

- Classified as `music-library` / `player`, single-user local app, and passed 28/28 gates.
- Followed the real repo over the task wording: Tauri 2 shell (Rust), bundled Node 24 local API, built-in `node:sqlite` with schema v9 (`v9-research-provenance`), WAL, migrations and pre-migration backup. Did not claim Electron as the shell.
- Named the real commands and paths: `npm run tauri:build`, `server/db.mjs`, `server/mcp.mjs`, `src-tauri/src/main.rs`, `src/lib/audioEngine.ts`, `src/components/EqPanel.tsx`.
- Kept the real MCP boundary: bearer token, read tools by default, separate write and playback toggles, audit log, token masked. No longer says "read-only MCP only".
- Kept 10-band Web Audio EQ, equal-power crossfade, ReplayGain, gapless, Media Session, MusicBrainz/Cover Art Archive/LRCLIB provenance, and no fake lossless claims.
- Translated the Cosmic Plum tokens exactly: ground `#120E1E`, surface `#1B1530`, raised `#241B42`, ink `#F4F0FF`, soft `#A99BC7`, tyrian `#7B2D8E`, bright `#A855F7`, glow `#C9A7EB`, line `#332A52`, with explicit provenance for all nine. Type is Inter Variable + IBM Plex Mono.
- Contrast check surfaced a real palette risk: accent `#7B2D8E` on ground `#120E1E` is 2.36:1, below 4.5:1. The real app uses `bright` for focus/active states, so the prompt must not use tyrian alone for small focus text.
- Stated plainly that Windows install, real speakers and live services are unproven (repo is Linux/headless only).

### Got wrong (found and fixed in this slice)

- Bare hex input reversed ground and ink by lightness guessing -> added named role parsing (`ground`, `surface`, `ink`, `soft`, `accent`, `line`, extras `raised`, `bright`, `glow`).
- Custom hex palette was falsely failed by `style-obedience` as "missing Instrument Sans" because `default-clean` was remapped to `minimal-utility` -> `default-clean` now stays `default-clean`.
- Typography answer naming Inter/IBM Plex Mono was ignored by the default pack -> now explicit override with a decision node.
- Desktop brief still had browser-only leftovers (IndexedDB index line, read-only MCP copy in journeys/screens/acceptance, old `src/screens/*` checkpoints, JSON "MusicLibraryIndex" entity, 1 MiB head/tail fingerprint) -> desktop branch now uses SQLite tables from `server/db.mjs`, full-file SHA-256, real desktop checkpoints and paths.
- DESIGN carried a stale "Space Grotesk + Galaxy Night" legacy appendix next to the real Cosmic Plum palette and Inter -> legacy picks appendix is skipped when palette/type are explicit.

### Still open

- The prompt is a greenfield rebuild plan for a project that already exists, not a delta against existing code. Gate 4's live edit + Keep/Undo is not done because both repos were read-only for this slice.
- Entity fields are a faithful summary of tables in `server/db.mjs`, not a full column-by-column dump of all 25 tables/columns.
- Scope labels (`single-user`, timebox) are generic compiler labels, not repo roadmap facts.
- Windows install, real speakers, live MusicBrainz/LRCLIB/MCP clients were not tested (Linux/headless VM). No model lane ran.

## Avalanche Visual Prototype

Sources: vault notes only (Avalanche Aesthetic, Positioning, Writer Skill, Four Agent, People Notes, Writing Audit, visual prototype PROMPT). No GitHub repo exists. Exact list in [avalanche/BRIEF.json](avalanche/BRIEF.json). Full outputs in [avalanche/](avalanche/).

### Got right

- After the classifier fix, no longer misclassifies it as `commerce-store` or `learning-game`; it is an honest `generic-web-app` fallback with "no domain specificity claimed" and passes 27/27 gates.
- Ignores anti-vision bans and backlog sentences when classifying ("no invented metrics", "optional snowboarder mini-game is only a backlog idea").
- Keeps every supplied fact verbatim where the generic pack uses answers: positioning, user zero, campaign board + next-action queue, human approval before send, three-color limit, black-ink weathered-print hero, static/no-backend scope, no invented metrics.
- Uses no invented users, revenue, email volume or performance numbers. Marks the style as a labelled default, not the user's chosen look.

### Got wrong (still open)

- Avalanche's visual direction is not a shipped style pack. DESIGN falls back to `default-clean` (Galaxy Night dark purple `#0B0B10`/`#A855F7`, Space Grotesk + IBM Plex Mono, six tokens). That ignores the black-ink/weathered-print/low-res hero and the "maximum three UI colors" rule. The compiler has no max-3-color constraint yet.
- The generic-web-app fallback writes generic CRUD screens, systems and entities. It does not turn "campaign board, next-action queue, reply/status states, follow-up planning" into real screens, journeys or data models; those facts sit only in the Known answers list.
- `scaling = single-user` is a generic cue, not a researched fact about outreach teams.

### Why not fixed here

Both gaps need new library packs (an Avalanche-style print/goggle aesthetic pack and a campaign-outreach domain pack with an explicit three-color limit). That is Gate 6 library expansion, out of scope for Gate 4 turn 1. The fallback is labelled honestly rather than faked.

## Checks and limits

- No UI or app screen changed in this slice. No screenshots were needed; screenshots from Gate 3 remain at `docs/shots/compiler-gate3/1440-plan-lane-off.png` and `375-plan-lane-off.png`.
- All outputs are deterministic compiler output with lane off. No live model was called and no endpoint exists.
- Galaxy repo and vault were not modified. Avalanche has no repo.
- Gate pass counts (Galaxy 28/28, Avalanche 27/27) mean the generated artifacts satisfy the compiler's own lint gates. They do not prove architecture quality or a working build.
- Gate 0 (real Windows laptop proof) is still pending with Jatin.
