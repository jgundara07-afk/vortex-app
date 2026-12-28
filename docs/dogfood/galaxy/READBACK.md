# Galaxy Music Library readback

Lane: off. Model lane did not run. Every compiled file says: `Built from Vortex rules. No model lane ran.`

Sources: read-only clone of `jgundara07-afk/galaxy-music-library` at `908c548f3cba1bae140ab350d4b409800a3862d8` (README, docs/DESIGN.md, package.json, server/db.mjs, src/lib/playerStore.ts, src/lib/audioEngine.ts) and read-only vault notes under `Freebuff messages/Galaxy/`. Full list in `BRIEF.json`. Nothing in the Galaxy repo or vault was changed.

## Got right

- Domain `music-library` / `player`, single-user local app, 28/28 gates.
- Uses the real shell and stack: Tauri 2 (Rust), bundled Node 24 local API, `node:sqlite`, SQLite schema v9 (`v9-research-provenance`), WAL, migrations and pre-migration backup. It records that Electron is not the shell.
- Real commands and paths: `npm run tauri:build`, `server/index.mjs`, `server/db.mjs`, `server/mcp.mjs`, `server/mcp-stdio.mjs`, `src-tauri/src/main.rs`, `src/lib/audioEngine.ts`, `src/lib/crossfade.ts`, `src/components/EqPanel.tsx`, `src/pages/SettingsPage.tsx`.
- Real local MCP rules: bearer token, read tools by default, separate write and playback toggles, audit log, token masked, localhost only. Removed the old "read-only MCP only / 405" copy.
- Real audio/system behaviour: Web Audio 10-band EQ, equal-power crossfade, ReplayGain, gapless scheduling, Media Session media keys, MusicBrainz/Cover Art Archive/LRCLIB provenance, quality truth (no fake lossless), SHA-256 content-hash dedupe (full file, matching `sha256File` in `server/importer.mjs`).
- Exact Cosmic Plum tokens and provenance: ground `#120E1E`, surface `#1B1530`, raised `#241B42`, ink `#F4F0FF`, soft `#A99BC7`, tyrian `#7B2D8E`, bright `#A855F7`, glow `#C9A7EB`, line `#332A52`. Type: Inter Variable + IBM Plex Mono. All nine tokens are explicit.
- Flags real contrast risk: accent `#7B2D8E` on ground `#120E1E` = 2.36:1 (large/icon only; use `bright` for focus/small action text).
- Honest unknowns: repo is Linux/headless only; Windows install, real speakers and live services are unproven. Mobile PWA is a cached library preview only.

## Fixed after dogfood exposed it

- Named hex roles keep dark ground and light ink instead of guessing by lightness.
- Custom palette stays `default-clean` and passes `style-obedience`.
- Inter + IBM Plex Mono answer overrides default typography and adds a decision node.
- Desktop branch replaces browser-only leftover text, checkpoints, screen paths, IndexedDB index line and JSON `MusicLibraryIndex` with SQLite tables from `server/db.mjs` and full-file SHA-256.
- Legacy DESIGN picks appendix no longer prints stale Galaxy Night + Space Grotesk beside the real Cosmic Plum + Inter output.

## Still open

- Output is a greenfield rebuild plan, not a delta on the existing Galaxy repo. No live edit/Keep/Undo was attempted.
- Data model is a summary of the real SQLite tables, not every column.
- Labels such as `single-user` and timebox wording are compiler defaults, not repo roadmap.
- Windows install, speakers, live MusicBrainz/LRCLIB and MCP clients were not run. No model lane ran.
