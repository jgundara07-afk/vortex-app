# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Galaxy Music Library (explicit)
Domain pack: music-library — music-library pack, deterministic, no model lane
Shape: player (confidence: high)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
Galaxy Music Library: a local-first music library for people who own their audio files. It probes real file metadata, fingerprints every track for honest dedupe, tells the quality truth, plays gapless albums with sample-accurate scheduling and crossfades, and keeps every metadata claim traceable to its source. [answer.user]

Primary audience: The person who asked, as owner of a personal audio collection, plus anyone who shares this device. Secondary: Local agents that use the token-gated MCP server over stdio or 127.0.0.1 HTTP; write and playback tools need explicit toggles and every call is audited. No shared accounts.

## 2. Core loop
1. Import files and see the measured report
2. Browse or search the library
3. Open a track and check its quality truth and provenance
4. Play now with queue, gapless or crossfade
5. Build playlists and export vault notes



## 3. Scope by timebox
Timebox: existing repo; no new build timebox stated. Skill: Existing beta app, version 0.2.0, on GitHub.

In version one:
- Windows desktop app: Tauri 2 shell, bundled Node 24 runtime, React 19 UI and local SQLite store
- SHA-256 content dedupe with a managed library folder and interrupted-import recovery
- Playback V2: 10-band Web Audio equalizer, equal-power crossfade, ReplayGain, gapless and OS media keys through Media Session
- Measured quality truth: lossless, lossy or unknown with reason; no auto-delete or auto-replace
- Per-field metadata provenance, MusicBrainz and Cover Art Archive enrichment, and LRCLIB synced lyrics
- Local MCP over stdio and 127.0.0.1 HTTP: read tools by default, write and playback toggles, audit log and masked token
- Permission-gated YouTube link import with a permanent lossy source ceiling
- Mobile PWA is a cached library preview only; no streaming or sync

Later:
- accounts
- cloud sync
- streaming services
- mobile native apps
- audio fingerprint matching against online databases
- multi-room output

Never:
- fake lossless claims from file extensions
- dedupe by title alone
- invented lyrics or invented metadata
- copied brand or visual identity from any music product
- MCP write or playback tools without their explicit toggles
- automatic delete or replace without user action

[timebox.primary] [skill.level]

## 4. User journeys
### first-import
1. Open Import
2. Choose a folder of audio files
3. See added, merged, skipped and failed counts
4. Open Library and play the first track
Failure: Unreadable files are listed with a plain reason and the rest of the batch still imports.
### repeat-import
1. Import the same folder again
2. See added 0 and merged or skipped counts
3. Library count stays the same
Failure: A fingerprint collision with different file bytes is impossible by SHA-256; a partial batch resumes without duplicates.
### album-listen
1. Open an album
2. Play track one with gapless mode on
3. Queue shows the exact sample boundary
4. Turn crossfade to 4 seconds and hear the equal-power ramp
5. Reload and see the queue restored
Failure: Mixed sample rates fall back to boundary mode with a visible note, never false gapless.
### vault-agent
1. Enable the local MCP endpoint
2. Read tools list albums and playlists with the bearer token
3. Enable Allow write tools, call enrich_track, and see the audit row and metadata undo journal
4. Export a listening note to the vault folder
Failure: Without the token MCP rejects the call; a write or playback tool without its toggle changes nothing and lands in the audit log.

## 5. Screens
- **Library** (library): Browse every track, album and artist with a fast search box, sort menu and cover grid that stays readable with thousands of tracks. Primary action: Play a track or open an album.. States: empty, loading, error, success. Search filters as you type with a 120ms debounce; the list uses paging of 100 rows; no full-library render. [screen.library]
- **Import** (import): Add folders or files, show a live import report with added, deduped, skipped and failed counts. Primary action: Choose files and start the import.. States: empty, loading, error, success. Import runs in batches of 25 files. A duplicate file merges into the existing track and adds its source; a duplicate title with a different fingerprint stays a separate track. [screen.import]
- **Track detail** (track): Show one track with every metadata field, its quality truth badge, its provenance list and every file that maps to it. Primary action: Play the track, edit tags or open the source file location.. States: empty, loading, error, success. Quality badge says lossless, lossy or unknown with the measured reason. Unknown is never shown as lossless. [screen.track]
- **Now playing** (player): Mini-player and full player with cover, title, artist, scrub bar, queue preview, gapless indicator and crossfade control. Primary action: Play, pause, seek, skip or change volume.. States: empty, loading, error, success. The mini-player stays visible across every screen. Audio starts only after a user action. [screen.player]
- **Queue** (queue): Show what plays next, reorder items and toggle gapless album mode or crossfade seconds. Primary action: Reorder, remove or jump to an item.. States: empty, loading, error, success. Reordering is saved with the queue snapshot so a reload restores the same order. [screen.queue]
- **Playlists** (playlists): Create, rename and order playlists; add tracks from the library or the queue. Primary action: Create a playlist or add a track to one.. States: empty, loading, error, success. Playlist order is explicit; deleting a playlist never deletes tracks. [screen.playlists]
- **Provenance** (provenance): List where each metadata field and quality claim came from: embedded tag, file name, folder name, user edit or unknown. Primary action: Inspect one track or filter all tracks with missing or conflicting tags.. States: empty, loading, error, success. Conflicts between embedded tags and file names show both values and keep the embedded value as primary. [screen.provenance]
- **Lyrics** (lyrics): Show embedded plain lyrics or a sidecar .lrc file synced line by line when timestamps exist. Primary action: Toggle lyrics and follow the current line.. States: empty, loading, error, success. No invented lyrics. When no lyrics exist, show a plain "No lyrics in this file" state. [screen.lyrics]
- **Vault and MCP** (vault): Export listening notes as Markdown into the local vault folder and run the local MCP server over stdio and 127.0.0.1 HTTP with a bearer token. Primary action: Enable the local MCP endpoint, toggle write or playback tools, or export notes.. States: empty, loading, error, success. MCP read tools work with the token by default; write tools need Allow write tools and playback tools need Allow playback control. Every call is audited. The token is masked, rotated from Settings and never logged or rendered. [screen.vault]
- **Settings** (settings): Audio output and 10-band EQ, crossfade seconds, ReplayGain, library folders, AI and MCP panel, backup export and library move. Primary action: Change a setting, rotate the MCP token or export the JSON catalog.. States: empty, loading, error, success. Backup writes one JSON index file; restore validates schemaVersion before replacing anything. [screen.settings]

## 6. Systems and responsibilities
- **Library store** (library-store): Own the canonical library index: tracks keyed by fingerprint, albums, playlists, queue snapshot and settings. Every write goes through one typed repository. Inputs: import batches, user edits. Outputs: library index, change events. [system.library-store]
- **Import and fingerprint dedupe** (import-dedupe): Probe each file, compute its content fingerprint, then add, merge or skip. Duplicate identity is the fingerprint, never the title alone. Inputs: File objects, existing fingerprints. Outputs: ImportReport, Track records. [system.import-dedupe]
- **Playback engine** (playback): Play through Web Audio with a 10-band equalizer, presets, equal-power crossfade, ReplayGain and gapless scheduling; OS media keys go through the Media Session API. Session and settings live in SQLite. Inputs: queue, AudioContext, settings. Outputs: audio output, playback state events. [system.playback]
- **Metadata and provenance** (metadata-provenance): Record for every field where its value came from (embedded tag, filename, MusicBrainz, Cover Art Archive, LRCLIB, user edit or unknown) and keep conflicting values so the user can review them. Inputs: probed tags, file path, user edits. Outputs: field provenance records. [system.metadata-provenance]
- **Quality truth** (quality-truth): Decode the container header and report the real codec, sample rate, bit depth and bitrate. Lossless is claimed only when the measured format is lossless; otherwise lossy or unknown. Inputs: decoded header fields. Outputs: QualityClaim with reason. [system.quality-truth]
- **Lyrics reader** (lyrics): Read embedded lyrics, a sidecar .lrc file or LRCLIB synced lyrics when online; parse timestamps and expose plain or synced lines. Never generate or invent lyrics. Inputs: tags, sidecar .lrc. Outputs: LyricLine[]. [system.lyrics]
- **Vault and local MCP bridge** (vault-mcp): Generate Markdown notes from SQLite into a local vault folder with guarded two-way sync. Run a local MCP server over stdio and 127.0.0.1 HTTP with a bearer token: read tools by default, separate write and playback toggles, audit log for every call, token masked by default. Inputs: library index, vault path, MCP request. Outputs: Markdown notes, MCP read responses. [system.vault-mcp]
- **Backup and restore** (backup-restore): Export the index as one JSON file with schemaVersion and checksum; validate before replacing and keep a backup of the prior index. Inputs: library index, backup file. Outputs: backup file, validated index. [system.backup-restore]

## 7. Entities and fields
- **Track**: id: string (primary key in tracks); file_path: string; file_hash: string (full-file SHA-256 content hash); source_hash: string (indexed, duplicate key); format: string; bitrate: integer; sample_rate: integer; duration_ms: integer; title: string; artist_id: string; album_id: string; liked: boolean; replaygain_source: string?; lyrics_offset_ms: integer (default 0); chromaprint_fingerprint: string?; enrichment_status: string. Relationships: stored in tracks; belongs to Artist and Album; has many Play, MetadataProvenance and QualityAudit rows. 
- **Artist**: id: string (primary key in artists); name: string; sort_name: string?. Relationships: stored in artists; has many Track. 
- **Album**: id: string (primary key in albums); title: string; artist_id: string; year: integer?; cover_path: string?. Relationships: stored in albums; has many Track. 
- **Playlist**: id: string (primary key in playlists); name: string; created_at: string; updated_at: string. Relationships: stored in playlists; has many Track through PlaylistTrack. 
- **PlaylistTrack**: id: string (primary key in playlist_tracks); playlist_id: string; track_id: string; position: integer (unique per playlist). Relationships: stored in playlist_tracks; belongs to Playlist and Track. 
- **Play**: id: string (primary key in plays); track_id: string; started_at: string; counted: boolean (only counted plays reach stats). Relationships: stored in plays; belongs to Track. 
- **Import**: id: string (primary key in imports); source_path: string; started_at: string; finished_at: string?; status: string (interrupted after crash); added: integer; merged: integer; skipped: integer; failed: integer. Relationships: stored in imports; creates Track rows. 
- **MetadataProvenance**: track_id: string (indexed with field); field: string; value: string; source: string; model: string?; fixture: boolean (default 0). Relationships: stored in metadata_provenance; belongs to Track; every edit is traceable. 
- **MetadataReview**: id: string (primary key in metadata_reviews); status: string; track_id: string; proposed_value: string?. Relationships: stored in metadata_reviews; resolves to Track. 
- **MetadataUndo**: id: string (primary key in metadata_undo); batch_id: string; track_id: string; prior_value: string. Relationships: stored in metadata_undo; undo restores prior metadata. 
- **EnrichmentJob**: id: string (primary key in enrichment_jobs); track_id: string; status: string; created_at: string. Relationships: stored in enrichment_jobs; belongs to Track. 
- **ResearchSource**: id: string (primary key in research_sources); track_id: string; url: string; retrieved_at: string. Relationships: stored in research_sources; keeps retrieval time. 
- **McpAudit**: id: integer (primary key in mcp_audit); at: string; tool: string?; allowed: boolean?. Relationships: stored in mcp_audit; written for allowed and denied MCP calls. 
- **PlayerSession**: id: string (primary key in player_session); queue: string (JSON queue); position: integer (min 0). Relationships: stored in player_session; one current session. 
- **Settings**: key: string (primary key in settings); value: string (JSON value). Relationships: stored in settings; single local row set. 
- **EqPreset**: id: string (primary key in eq_presets); name: string; bands: string (JSON 10-band gain array). Relationships: stored in eq_presets. 
- **QualityAudit**: id: string (primary key in quality_audit); track_id: string; verdict: string; created_at: string. Relationships: stored in quality_audit; belongs to Track. 
- **VaultSyncHash**: id: string (primary key in vault_sync_hashes); vault_path: string; exported_hash: string. Relationships: stored in vault_sync_hashes; detects external edits. 

## 8. State machines
- **import**: states idle, probing, fingerprinting, saving, done, partial. Transitions: idle -> probing (files chosen); probing -> fingerprinting (header read); fingerprinting -> saving (fingerprint computed); saving -> done (batch finished); saving -> partial (some files failed).
- **player**: states idle, ready, playing, paused, crossfading, ended. Transitions: idle -> ready (queue has items); ready -> playing (user presses play); playing -> paused (pause); playing -> crossfading (entering crossfade window); crossfading -> playing (next track owns audio); playing -> ended (queue end).

## 9. Algorithms and formulas
- **track-fingerprint**: Identity is the content fingerprint, never the title. Hash the whole file with SHA-256 (node:crypto createHash) and compare file_hash / source_hash. Two files with the same hash merge as sources of one track; the same title with a different hash stays a separate track. Formula: `file_hash = sha256(entire file bytes); source_hash indexes the source path and content hash`. [algorithm.track-fingerprint]
- **import-dedupe**: For each probed file: existing fingerprint match merges the new file as an extra SourceFile on that track (no duplicate row); no match adds a new track. Failed probe records an ImportBatch error and never blocks the rest of the batch. Re-running the same import adds nothing. Formula: `if index.byFingerprint.has(fp) then mergeSource(track, file) else addTrack(probe(file)); idempotent because the fingerprint key is unique`. [algorithm.import-dedupe]
- **quality-truth**: Claim lossless only when the measured codec is in {flac, alac, wav, aiff} and bit depth is at least 16 and the header probe succeeded. Claim lossy with the measured codec and bitrate for lossy codecs. If the header is missing, unreadable or contradicts the extension, claim unknown and show the reason. Never upgrade a claim from the file extension or a tag. Formula: `lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16; lossy = probeOk && !lossless && codec in [mp3, aac, ogg, opus]; else unknown`. [algorithm.quality-truth]
- **gapless-plan**: Gapless album mode schedules the next track on the same AudioContext timeline at the exact sample offset of the current track end, including encoder delay and padding read from the header (or zero when absent). No silence is inserted and no timer-based start is used. Formula: `nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding; schedule all sources at context time = nextStartSample / sampleRate`. [algorithm.gapless-plan]
- **crossfade-gain**: When crossfade seconds C is above 0 and below the shorter track duration, start the next track C seconds before the current one ends and ramp equal-power gains: out = cos(t * pi / 2), in = sin(t * pi / 2) for t from 0 to 1. C = 0 means gapless boundary and no ramp. Clamp C to min(C, 0.5 * min(durationA, durationB)). Formula: `C_eff = min(C, 0.5 * min(durA, durB)); t = (elapsed - (durA - C_eff)) / C_eff; outGain = cos(t * pi / 2); inGain = sin(t * pi / 2)`. [algorithm.crossfade-gain]
- **search-rank**: Case-insensitive diacritic-folded search over title, artist, album and playlist name. Exact prefix matches rank first, then word prefix, then substring; ties break by artist then album then track number then id. Formula: `score = 3 if prefix(title) else 2 if wordPrefix else 1 if substring else 0; sort by score desc, artist asc, album asc, trackNumber asc, id asc`. 
- **lyrics-sync**: Parse [mm:ss.xx] timestamps from sidecar .lrc files into sorted LyricLine entries; show the line whose start time is at or before the current position. Untimed lyrics show as plain text with no highlight. Formula: `currentLine = last line where line.startMs <= positionMs, else -1`. [algorithm.lyrics-sync]

## 10. Content model and seed content
A local library index document: tracks keyed by fingerprint, source files, field provenance, albums, playlists, queue snapshot, import batches and settings. No server content.

- No fake sample tracks ship. The empty state explains one import action and the supported formats: FLAC, ALAC, WAV, AIFF, MP3, AAC, OGG, Opus.

Authoring: The library is built from the user's own audio files through Import, or restored from a validated backup file.

Correctness: Every quality claim follows the quality-truth rule from measured header data. Every metadata field has a provenance record. Lyrics are read from the file or a sidecar .lrc and never generated.



## 11. Design translation
Style pack: default-clean — default-clean style pack (labelled default; no explicit style pack matched, following your picks)
Aesthetic: Labelled default style with explicit palette and type. Default-clean layout and motion with the brief's own palette input (Custom hex palette (#120E1E, #1B1530, #F4F0FF, #A99BC7, #7B2D8E, #332A52, #241B42, #A855F7, #C9A7EB)) and typography (Inter Variable + IBM Plex Mono). No shipped style pack matched; this is a labelled default, not a claimed style pack match.
Tokens: ground #120E1E, surface #1B1530, ink #F4F0FF, soft #A99BC7, accent #7B2D8E, line #332A52, raised #241B42, bright #A855F7, glow #C9A7EB
Type: Display Inter Variable; Label IBM Plex Mono; Body Inter Variable
Layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use radius 8px and a 1px line border. Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.
Material and motion: Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow. 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.
Sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class.
[style.pack] [style.tokens] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Windows desktop app: Tauri 2 shell (Rust) with a bundled Node 24 local API and SQLite; React 19 + TypeScript UI
- **UI shell and static build**: React 19 + TypeScript 5 + Vite 7. Why: The repo UI is React 19 and TypeScript strict built with Vite; dist/ is served by the local Node API and bundled into the desktop app. Licence: MIT. Rejected: Next.js server rendering. Revisit: Revisit only if a hosted web build becomes a goal..
- **Windows desktop window and installer**: Tauri 2 shell (Rust). Why: The real repo uses a Tauri 2 shell, not Electron: it starts the bundled Node runtime, opens the app at 127.0.0.1 and builds a per-user NSIS installer. Licence: MIT / Apache-2.0. Rejected: Electron shell (the real repo uses Tauri 2). Revisit: Revisit only if a Tauri capability blocks a core feature..
- **local HTTP API, SQLite store and static UI host**: Node.js 24 local API + built-in node:sqlite. Why: The repo runs a local Node 24 server (server/index.mjs) and keeps the library in SQLite through server/db.mjs with versioned migrations up to schema v9. Licence: MIT. Rejected: IndexedDB as the primary library store, remote database. Revisit: None for the local single-user app..
- **UI state and server-state cache**: Zustand 5 + TanStack React Query 5. Why: The repo already uses Zustand for player and UI state and React Query for API data; localStorage is only a rebuildable cache. Licence: MIT. Rejected: Redux Toolkit. Revisit: None for version one..
- **playback, EQ, crossfade, ReplayGain, gapless and OS media keys**: Web Audio API 10-band EQ + Media Session API. Why: The player uses Web Audio (src/lib/audioEngine.ts, src/lib/crossfade.ts) for the 10-band EQ, equal-power crossfade, ReplayGain and gapless scheduling, and Media Session for OS media keys. Licence: W3C web standard. Rejected: HTMLAudioElement only, Howler.js, Tone.js. Revisit: Revisit only if a native audio engine is required..
- **metadata enrichment, lyrics and permitted link import**: MusicBrainz + LRCLIB + local ffmpeg/ffprobe/yt-dlp tools. Why: The repo enriches metadata from MusicBrainz and Cover Art Archive and synced lyrics from LRCLIB; bundled ffmpeg, ffprobe and yt-dlp handle permitted YouTube links with a permanent lossy source ceiling. Licence: MIT / service terms. Rejected: general web scraping, unlicensed audio downloads. Revisit: Revisit only when a new official source is approved..
- **tests**: node:test + Vitest + Playwright. Why: The repo runs backend node:test suites, Vitest unit tests and a Playwright headless end-to-end script. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
Rejected as defaults: No Electron shell: the real repo uses Tauri 2; No IndexedDB primary store: SQLite through the local Node API; No HTMLAudioElement-only player: EQ, gapless and crossfade need Web Audio scheduling; No Howler.js or Tone.js; No component UI kit for the visual identity
Scaling label: single-user — local single-user cue: data stays on this device for one user
Scaling label: single-user. Reason: local single-user cue: data stays on this device for one user.
This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: 1 (one local user on one device)
- What is the read/write ratio? Assumed: Local reads and saves; no network ratio needed.
- Are realtime needs present? Assumed: No realtime; changes show on this device immediately.
- Are there uploads? Assumed: Local audio files only; no shared upload queue.
- What auth and tenancy model? Assumed: No login and one tenant: the person at this device.
- How much data per user? Assumed: One local data set; stays on this device.
Cache: none shared; one in-memory memo with a 60 second TTL, invalidated on the next local save. Key pattern local:{entity}:{id}.
Background jobs: none queued; import, export and backup run inline with a retry prompt on the next open. No worker process.
Indexes: SQLite primary keys plus the lookup indexes needed by the local list and search: (updated_at) and any unique natural key.
Pagination: local list pages of 50 rows in memory; no cursor API needed.
Rate limits: none for one local user; button-level guard stops double submits.
Connection pooling: one SQLite connection in the local process, closed on exit; no server pool.
Stateless API: not applicable; the app runs locally with no server API.
Object storage: none; local files and local exports only.
Observability: local error log in the app folder and one status line on the settings screen; no metrics server.
Load test: 1 local user with 10,000 rows; first list render under 100ms, save under 50ms; record the result in the build report.
Cost cap: $0 per month hosting; no paid services and no cloud spend.

## 13. File tree and module boundaries
```text
index.html  # Vite entry document.
package.json  # Pinned versions and scripts: dev, test, build, preview, test:e2e, prepare:runtime, tauri:build.
vite.config.ts  # Vite React and Tailwind build.
src/main.tsx  # React root.
src/App.tsx  # Router and app shell with persistent player bar.
src/pages/LibraryPage.tsx  # Library screen with filter chips, sort and virtualized rows.
src/pages/AddMusicPage.tsx  # Local import and permitted YouTube link import screen.
src/pages/ReviewPage.tsx  # Metadata review queue and batch editor.
src/pages/NowPlayingPage.tsx  # Full Now Playing screen with seek, shuffle, repeat and queue.
src/pages/SettingsPage.tsx  # Library locations, favorites, AI and MCP panel, backup export.
src/components/PlayerBar.tsx  # Pinned mini-player and playback controls.
src/components/EqPanel.tsx  # 10-band equalizer presets and live curve.
src/lib/playerStore.ts  # Zustand player store: queue, crossfade, equalizer, ReplayGain and Media Session.
src/lib/audioEngine.ts  # Web Audio graph: slot gain, preamp, 10 EQ bands and limiter.
src/lib/crossfade.ts  # Equal-power crossfade gain math and clamp.
src/lib/pwa.ts  # Rebuildable cached library preview for the mobile PWA; no streaming or sync.
server/index.mjs  # Local Node HTTP API and static UI host.
server/db.mjs  # SQLite store with versioned migrations through v9 and WAL mode.
server/importer.mjs  # Managed-folder import, SHA-256 dedupe and staging pipeline.
server/metadata.mjs  # Tag probe, metadata editing and confidence score.
server/musicbrainz.mjs  # MusicBrainz lookup with offline switch and rate limit.
server/lyrics.mjs  # Embedded, sidecar .lrc and LRCLIB lyrics lookup.
server/mcp.mjs  # Local MCP server with bearer token, permission toggles and audit log.
server/mcp-stdio.mjs  # Stdio MCP entry for local clients.
src-tauri/src/main.rs  # Tauri 2 shell: starts bundled Node runtime, opens window, stops child tree on exit.
src-tauri/tauri.conf.json  # Tauri 2 app config and NSIS bundle settings.
tests/import.test.mjs  # Import pipeline and dedupe tests.
tests/player.test.mjs  # Playback, EQ and session tests.
tests/mcp-research-tools.test.mjs  # MCP schema, dry-run, audit and permission tests.
src/lib/crossfade.test.ts  # Equal-power crossfade unit tests.
```

## 14. Data storage, migration and privacy
The library lives in a local SQLite database through server/db.mjs with WAL mode, foreign keys and versioned migrations up to schema v9 (v9-research-provenance). localStorage is only a rebuildable cache for the queue and settings. Audio files stay in the managed library folder; state, playlists, history, provenance and the MCP audit log live in SQLite. Backup exports one JSON catalog file without audio. Vault notes are generated into a user-chosen local folder.



## 15. Local interfaces
- src/lib/fingerprint.ts: fingerprintFile(file): Promise<string>
- src/lib/probe.ts: probeFile(file): Promise<ProbeResult>
- src/lib/import.ts: importFiles(files, index): Promise<{ index, report }>
- src/lib/quality.ts: qualityTruth(probe): QualityClaim
- src/lib/player.ts: scheduleGapless(plan), crossfadeGains(t): { out, in }
- src/lib/library.ts: loadIndex, saveIndex, backupIndex, restoreIndex
- src/lib/mcp.ts: handleMcpRequest(req, token): McpResponse

## 16. Accessibility
- Every control is a real DOM element in logical focus order with a visible focus ring; the audio graph is not the only way to control playback.
- An aria-live="polite" region announces track changes, import results and errors. Quality badges use text plus icon plus color, never color alone.
- Text scales to 150 percent without overlap at 375px; touch targets at least 48px; motion respects reduced motion; the cover grid exposes alt text or an empty decorative cover.

## 17. Performance budgets
- First screen under 2 seconds on a mid-tier phone connection, library list renders 100 rows per page, search on 10,000 tracks under 50 ms, no layout shift when the mini-player appears, bundle under 400 KB gzipped.

## 18. Edge cases and failure states
1. **Same title, different recording**: Two files called "Intro" with different audio have different fingerprints, so both stay as separate tracks. Title alone never dedupes. Test: Two files with equal title and different bytes produce two Track records.
2. **Same audio in two folders**: Equal fingerprints merge into one Track with two SourceFile entries; the library count stays one and both paths are listed. Test: Importing the same bytes from two paths gives added 1 then merged 1, tracks length 1.
3. **Lossless extension, lossy content**: A .flac file whose header is MP3 is reported as lossy with codec mp3 and bitrate, never as lossless. Unknown headers report unknown, never a guess. Test: qualityTruth returns lossy for a fake .flac with MP3 header.
4. **Unreadable header**: Probe failure records a plain per-file error, skips the file and keeps importing the batch. Test: Zero-byte file lands in failed count with reason and does not stop the batch.
5. **Missing metadata**: Title falls back to file name, artist to "Unknown artist"; provenance marks both as file-name or unknown, never invented. Test: Untagged file gets file-name provenance for title and unknown for artist.
6. **File moved or deleted**: A rescan marks a SourceFile missing but never deletes the Track or its provenance; the user can relink or remove it. Test: Rescan after deleting one of two sources keeps the Track and flags one source missing.
7. **Crossfade longer than half the shorter track**: Crossfade clamps to half the shorter track duration so tracks never both end in silence or overlap past the boundary. Test: crossfadeSeconds 12 on two 6 second tracks clamps to 3 seconds.
8. **Gapless tracks with different sample rates**: Different sample rates cannot share one exact sample timeline; the player adds a 0 ms resample boundary instead of false gapless and marks the boundary in the queue. Test: Mixed 44.1 kHz and 48 kHz album uses boundary mode and shows the boundary note.
9. **Import interrupted mid-batch**: Committed batches stay saved; the interrupted batch shows its partial counts and can be resumed without duplicating (fingerprint idempotence). Test: Stopping after 25 of 50 files then resuming adds exactly the remaining 25.
10. **Very large library**: Library list renders 100 rows per page and search runs against an index; 10,000 tracks stay usable with no full re-render. Test: Search on 10,000 synthetic records returns under 50 ms in the unit test.
11. **MCP token exposure**: The MCP bearer token is masked by default, never logged, never placed in a URL and never rendered. Write and playback tools need their explicit toggles; the server binds localhost only. Test: Prompt, console log capture and DOM contain no token value; a write tool call with writes disabled is rejected and audited.
12. **Corrupted backup file**: Restore validates schemaVersion and checksum before replacing the index and keeps the previous index as a backup. Test: Bad checksum shows a plain error and leaves the index unchanged.
13. **Desktop shell cannot find its bundled runtime**: The Tauri shell starts runtime/node/node.exe and waits for GALAXY_READY <port>; if runtime/ is missing or Node exits, the shell shows a plain error and stops. Test: Missing runtime folder shows a clear startup error and leaves the library untouched.
14. **MCP write or playback tool without its toggle**: Read tools work by default; write tools need Allow write tools and playback tools need Allow playback control. A denied call writes nothing, returns a plain error, and lands in the audit log. Test: Calling enrich_track with writes off is rejected; audit row exists; no database row changes.
15. **SQLite database locked by a second process**: The server sets a 5000 ms busy timeout; if the lock does not clear it shows a plain recoverable error and never corrupts or half-writes the database. Test: A second writer holding a write transaction gets a clear retry message after the timeout.
16. **Single-user label**: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
17. **Local store limit**: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

## 19. Acceptance tests
- [a1] Importing a folder adds tracks with measured metadata and a per-field provenance record. Command: `npm test` Expected: tests/fingerprint.test.ts passes and every imported track has FieldProvenance for title, artist and quality.
- [a2] Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. Command: `npm test` Expected: Dedupe test: same title + different bytes = 2 tracks; same fingerprint twice = 1 track, 2 sources, 0 duplicates.
- [a3] A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Command: `npm test` Expected: tests/quality.test.ts passes for lossless, lossy, mislabeled and unknown fixtures.
- [a4] Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track. Command: `npm test` Expected: tests/player.test.ts asserts nextStartSample and cos/sin gain values within 1e-6.
- [a5] Play, pause, seek, next and volume change work with keyboard only; audio starts only after a user action. Command: `npm run test:e2e` Expected: Playwright keyboard script reaches playing state and no AudioContext is created before the first click or key.
- [a6] Queue order and unsaved position survive a reload. Command: `npm run test:e2e` Expected: Reload restores the same QueueSnapshot index and order.
- [a7] Lyrics show embedded or sidecar lines and never invent lyrics. Command: `npm test` Expected: lyrics-sync test parses .lrc timestamps and returns no lines for a track without lyrics.
- [a8] Vault export writes Markdown notes locally; MCP read tools work with a bearer token by default, write and playback tools require their toggles, and every call lands in the audit log. Command: `npm test` Expected: MCP rejects missing tokens and disabled write/playback tools; token never appears in logs or the DOM; audit row is written for allowed and denied calls.
- [a9] Backup then restore round-trips the index; a corrupt backup leaves the index unchanged. Command: `npm test` Expected: Round trip equal; bad checksum returns a plain error and keeps prior data.
- [a10] Screenshots at 1440 and 375 show the library grid, mini-player and player without overlap or sideways scroll. Command: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.

## 20. Build slices
- **Checkpoint 1, local desktop library**: Import files into the managed folder with SHA-256 dedupe and a SQLite schema v9 store; Library shows the rows. Files: server/index.mjs, server/db.mjs, server/importer.mjs, src/pages/LibraryPage.tsx. Detail: Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing; interrupted import is marked interrupted on restart. Verify: `npm test && npm run build`. Expected: Exit 0; import and SQLite tests pass; dist/ builds.
- **Checkpoint 2, Player V2 and MCP boundary**: Web Audio 10-band EQ, equal-power crossfade, ReplayGain, gapless and Media Session; local MCP read tools, toggles and audit. Files: src/lib/playerStore.ts, src/lib/audioEngine.ts, src/lib/crossfade.ts, src/components/EqPanel.tsx, server/mcp.mjs. Detail: Crossfade math passes; write tool without toggle is rejected and audited; token is masked. Verify: `npm test`. Expected: Exit 0; player, crossfade and MCP permission tests pass.
- **Checkpoint 3, metadata, lyrics and Windows shell**: MusicBrainz and LRCLIB provenance, synced lyrics, Tauri 2 shell runtime start and doctor output. Files: server/metadata.mjs, server/musicbrainz.mjs, server/lyrics.mjs, src-tauri/src/main.rs, src-tauri/tauri.conf.json. Detail: Metadata provenance is recorded; offline switch disables MusicBrainz; shell runtime handshake works where compiled. Verify: `npm test && npm run prepare:runtime && npm run tauri:build`. Expected: Tests pass; runtime/ assembles; Windows compile and installer proof stays pending until run on Windows.

## 21. Risks, open questions, editable assumptions
Risks:
- Tauri 2 shell and NSIS installer are written but not compiled or run on Windows in this environment; Windows install proof is pending.
- Real speakers, EQ, crossfade, ReplayGain and OS media keys are not proven on Windows hardware yet.
- Live MusicBrainz and LRCLIB calls depend on network and rate limits; MusicBrainz lookups are off when GALAXY_OFFLINE=1.
- MCP is local and token-gated; write and playback need their explicit toggles and every call is audited.
- The mobile PWA is a cached library preview only; it is not streaming or sync.

Assumptions:

Conflict resolutions:
- None. Precedence order: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste.

Clarifying questions from this compile:
- None.

## 22. Anti-slop and domain bans
- One focal point per screen; real file data only; no placeholder tracks, invented albums, fake track counts or fake audio stats.
- Quality badges must state the measured reason; no extension-based lossless badge.
- No copied logo, brand, palette or layout from any music product; the look comes from the style pack.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the library reads clearly in two seconds.
- Style ban: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- Style ban: No generic SaaS filler blocks, fake metrics or cards with no job.
- Style ban: The default style is labelled as a default, never presented as the user say-so look.

## 23. Inference provenance summary
Decision nodes: 72. Non-echo inference nodes: 70. Assumptions: 0. Bans: 9.
- intent.music-library [intent] (explicit, high): Music library intent
- ban.filler [ban] (explicit, high): No filler ban
- ban.accounts [ban] (explicit, high): User ban: accounts
- ban.streaming-subscriptions [ban] (explicit, high): User ban: streaming subscriptions
- ban.public-download-service [ban] (explicit, high): User ban: public download service
- ban.social-feed [ban] (explicit, high): User ban: social feed
- ban.recommendations [ban] (explicit, high): User ban: recommendations
- ban.telemetry [ban] (explicit, high): User ban: telemetry
- ban.cloud-sync [ban] (explicit, high): User ban: cloud sync
- ban.fake-lossless-claims [ban] (explicit, high): User ban: fake lossless claims
- ban.auto-delete [ban] (explicit, high): User ban: auto-delete
- platform.browser [constraint] (explicit, high): Platform from the final specifics
- timebox.primary [constraint] (explicit, high): Timebox
- skill.level [constraint] (explicit, high): Builder skill level
- answer.user [intent] (explicit, high): Who it is for
- answer.success [intent] (explicit, high): Success as stated
- name.primary [constraint] (explicit, high): Product name
- style.pack [design] (default, default-clean:aesthetic, high): Style pack
- style.tokens [design] (default, default-clean:tokens, high): Palette tokens
- style.contrast [design] (default, default-clean:contrast, high): Contrast pairs
- style.typography [design] (default, default-clean:typography, high): Typography roles
- style.layout [design] (default, default-clean:layout, high): Layout and targets
- style.rendering [design] (default, default-clean:rendering, high): Rendering and material
- style.motion [design] (default, default-clean:motion, high): Motion
- style.sound [design] (default, default-clean:sound, high): Sound
- style.bans [design] (default, default-clean:bans, high): Style bans
- design.typography [design] (explicit, high): Explicit typography from the brief
- design.palette [design] (user-edit, high): Palette input
- scaling.label [constraint] (domain-pack, music-library:scaling, high): Scaling label
- system.library-store [system] (domain-pack, music-library:library-identity, high): Library store keyed by fingerprint
- system.import-dedupe [system] (domain-pack, music-library:import-dedupe, high): Import and fingerprint dedupe
- algorithm.track-fingerprint [algorithm] (domain-pack, music-library:fingerprint, high): Track fingerprint rule
- algorithm.import-dedupe [algorithm] (domain-pack, music-library:import-dedupe, high): Import dedupe rule
- system.playback [system] (domain-pack, music-library:playback, high): Web Audio playback engine
- algorithm.gapless-plan [algorithm] (domain-pack, music-library:gapless, high): Gapless schedule rule
- algorithm.crossfade-gain [algorithm] (domain-pack, music-library:crossfade, high): Crossfade equal-power rule
- system.metadata-provenance [system] (domain-pack, music-library:provenance, high): Metadata provenance
- system.quality-truth [system] (domain-pack, music-library:quality-truth, high): Quality truth
- algorithm.quality-truth [algorithm] (domain-pack, music-library:quality-truth, high): Quality truth rule
- system.lyrics [system] (domain-pack, music-library:lyrics, high): Lyrics reader
- algorithm.lyrics-sync [algorithm] (domain-pack, music-library:lyrics, high): Lyrics sync rule
- system.vault-mcp [system] (domain-pack, music-library:vault-mcp, high): Vault and local MCP bridge
- algorithm.mcp-boundary [algorithm] (domain-pack, music-library:vault-mcp, high): MCP access rule
- system.backup-restore [system] (domain-pack, music-library:backup, high): Backup and restore
- constraint.no-fake-lossless [constraint] (domain-pack, music-library:quality-truth, high): No fake lossless claims
- constraint.local-first [constraint] (domain-pack, music-library:local-first, high): Local-first library
- constraint.timebox-scope [constraint] (domain-pack, music-library:scope, high): Timebox scope (existing repo; no new build timebox stated)
- screen.library [screen] (domain-pack, music-library:screens, high): Screen: Library
- screen.import [screen] (domain-pack, music-library:screens, high): Screen: Import
- screen.track [screen] (domain-pack, music-library:screens, high): Screen: Track detail
- screen.player [screen] (domain-pack, music-library:screens, high): Screen: Now playing
- screen.queue [screen] (domain-pack, music-library:screens, high): Screen: Queue
- screen.playlists [screen] (domain-pack, music-library:screens, high): Screen: Playlists
- screen.provenance [screen] (domain-pack, music-library:screens, high): Screen: Provenance
- screen.lyrics [screen] (domain-pack, music-library:screens, high): Screen: Lyrics
- screen.vault [screen] (domain-pack, music-library:screens, high): Screen: Vault and MCP
- screen.settings [screen] (domain-pack, music-library:screens, high): Screen: Settings
- edge.same-title-different-audio [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Same title, different recording
- edge.same-audio-two-paths [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Same audio in two folders
- edge.mislabeled-lossless [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Lossless extension, lossy content
- edge.unknown-header [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Unreadable header
- edge.missing-tags [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Missing metadata
- edge.missing-file-rescan [requirement] (domain-pack, music-library:edge-cases, high): Edge case: File moved or deleted
- edge.crossfade-longer-than-track [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Crossfade longer than half the shorter track
- edge.gapless-mismatched-rates [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Gapless tracks with different sample rates
- edge.interrupted-import [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Import interrupted mid-batch
- edge.huge-library [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Very large library
- edge.mcp-token-leak [requirement] (domain-pack, music-library:edge-cases, high): Edge case: MCP token exposure
- edge.corrupt-backup [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Corrupted backup file
- edge.desktop-missing-runtime [requirement] (domain-pack, music-library:edge-cases, high): Edge case: Desktop shell cannot find its bundled runtime
- edge.mcp-permission-toggle [requirement] (domain-pack, music-library:edge-cases, high): Edge case: MCP write or playback tool without its toggle
- edge.sqlite-lock [requirement] (domain-pack, music-library:edge-cases, high): Edge case: SQLite database locked by a second process
