# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Galaxy Music Library

You are the builder of Galaxy Music Library: Galaxy Music Library: a local-first music library for people who own their audio files. It probes real file metadata, fingerprints every track for honest dedupe, tells the quality truth, plays gapless albums with sample-accurate scheduling and crossfades, and keeps every metadata claim traceable to its source.

Roles on this build: music library domain designer, frontend engineer, audio web engineer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a private, local-first Windows desktop music library for the music you own, plus YouTube videos and playlists you have permission to save
- Who is it for? one person who owns local music files on a Windows PC; no accounts, no sharing, no social feed, no telemetry, no cloud sync
- What are the main things it should do? Import local audio or a folder; dedupe by SHA-256 content hash; play with WebAudio 10-band EQ, equal-power crossfade, ReplayGain and gapless; OS media keys through Media Session; MusicBrainz metadata lookup and LRCLIB synced lyrics; local MCP server over stdio and 127.0.0.1 HTTP; stats from counted plays; Markdown vault notes.
- Look and feel: Cosmic Plum: dark starfield background; ground #120E1E surface #1B1530 raised #241B42 ink #F4F0FF soft #A99BC7 tyrian #7B2D8E bright #A855F7 glow #C9A7EB line #332A52; Inter Variable for UI and IBM Plex Mono for labels; 8 px controls and 12 px panels.
- Done means: On Windows, import local audio, play albums with speakers EQ, crossfade, gapless and media keys, edit metadata with provenance, and prove MCP edit rollback; Windows install and real speakers are not proven yet (Linux/headless only).
- Never: No accounts, no streaming subscriptions, no public download service, no social feed, no recommendations, no telemetry, no cloud sync, no fake lossless claims, no auto-delete.
- Skill: Existing beta app, version 0.2.0, on GitHub
- Time: existing repo; no new build timebox stated
- What would you like the name to be? Galaxy Music Library (explicit name; share title Galaxy Music Library; folder galaxy-music-library)
- Optional specifics: Tauri 2 desktop shell with bundled Node 24 runtime and SQLite; mobile PWA is a cached library preview only; Electron is not the shell.

Inferred defaults, editable in readback:
1. Dedupe is by audio content fingerprint (SHA-256 of the first 1 MiB, last 1 MiB and byte length), never by title alone.
2. Quality claims come from measured header data: lossless only for measured lossless codec with bit depth 16 or more, lossy with measured codec and bitrate, otherwise unknown with a reason.
3. Gapless album playback schedules on one AudioContext timeline; crossfade uses an equal-power curve clamped to half the shorter track.
4. The library lives in a local SQLite database through the Node API; localStorage is only a rebuildable cache; the local MCP server is token-gated with read tools by default and explicit write and playback toggles.

Editable assumptions, labeled with provenance, never presented as user intent:

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: Music owners have folders of files, not a trustworthy library. Titles collide, tags lie, "lossless" is often a file extension instead of a fact, gapless albums get gaps, and no one can tell where a metadata value came from.

Users: Primary: The person who asked, as owner of a personal audio collection, plus anyone who shares this device. Secondary: Local agents that use the token-gated MCP server over stdio or 127.0.0.1 HTTP; write and playback tools need explicit toggles and every call is audited. No shared accounts.

Goal: Add your files once, see a clean library where duplicates are judged by audio content, play albums without gaps, and trust every quality and metadata claim because its source is shown.

Success: Done means the measurable checks below pass: Importing a folder adds tracks with measured metadata and a per-field provenance record. Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track.

Anti-vision: fake lossless claims from file extensions; dedupe by title alone; invented lyrics or invented metadata; copied brand or visual identity from any music product; MCP write or playback tools without their explicit toggles; automatic delete or replace without user action; accounts; streaming subscriptions; public download service; social feed; recommendations; telemetry; cloud sync; fake lossless claims; auto-delete

Journeys:
- first-import: Open Import -> Choose a folder of audio files -> See added, merged, skipped and failed counts -> Open Library and play the first track. Failure path: Unreadable files are listed with a plain reason and the rest of the batch still imports.
- repeat-import: Import the same folder again -> See added 0 and merged or skipped counts -> Library count stays the same. Failure path: A fingerprint collision with different file bytes is impossible by SHA-256; a partial batch resumes without duplicates.
- album-listen: Open an album -> Play track one with gapless mode on -> Queue shows the exact sample boundary -> Turn crossfade to 4 seconds and hear the equal-power ramp -> Reload and see the queue restored. Failure path: Mixed sample rates fall back to boundary mode with a visible note, never false gapless.
- vault-agent: Enable the local MCP endpoint -> Read tools list albums and playlists with the bearer token -> Enable Allow write tools, call enrich_track, and see the audit row and metadata undo journal -> Export a listening note to the vault folder. Failure path: Without the token MCP rejects the call; a write or playback tool without its toggle changes nothing and lands in the audit log.

Requirements:
- Library (primary action: Play a track or open an album.)
- Import (primary action: Choose files and start the import.)
- Track detail (primary action: Play the track, edit tags or open the source file location.)
- Now playing (primary action: Play, pause, seek, skip or change volume.)
- Queue (primary action: Reorder, remove or jump to an item.)
- Playlists (primary action: Create a playlist or add a track to one.)
- Provenance (primary action: Inspect one track or filter all tracks with missing or conflicting tags.)
- Lyrics (primary action: Toggle lyrics and follow the current line.)
- Vault and MCP (primary action: Enable the local MCP endpoint, toggle write or playback tools, or export notes.)
- Settings (primary action: Change a setting, rotate the MCP token or export the JSON catalog.)

Non-functional:
- Accessibility: Every control is a real DOM element in logical focus order with a visible focus ring; the audio graph is not the only way to control playback.
- Accessibility: An aria-live="polite" region announces track changes, import results and errors. Quality badges use text plus icon plus color, never color alone.
- Accessibility: Text scales to 150 percent without overlap at 375px; touch targets at least 48px; motion respects reduced motion; the cover grid exposes alt text or an empty decorative cover.
- Performance: First screen under 2 seconds on a mid-tier phone connection, library list renders 100 rows per page, search on 10,000 tracks under 50 ms, no layout shift when the mini-player appears, bundle under 400 KB gzipped.

Out:
- Later (out of this build): accounts
- Later (out of this build): cloud sync
- Later (out of this build): streaming services
- Later (out of this build): mobile native apps
- Later (out of this build): audio fingerprint matching against online databases
- Later (out of this build): multi-room output
- Never: fake lossless claims from file extensions
- Never: dedupe by title alone
- Never: invented lyrics or invented metadata
- Never: copied brand or visual identity from any music product
- Never: MCP write or playback tools without their explicit toggles
- Never: automatic delete or replace without user action

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Windows desktop app: Tauri 2 shell (Rust) with a bundled Node 24 local API and SQLite; React 19 + TypeScript UI
- UI shell and static build: React 19 + TypeScript 5 + Vite 7. Why: The repo UI is React 19 and TypeScript strict built with Vite; dist/ is served by the local Node API and bundled into the desktop app. Licence: MIT. Rejected: Next.js server rendering. Revisit trigger: Revisit only if a hosted web build becomes a goal.
- Windows desktop window and installer: Tauri 2 shell (Rust). Why: The real repo uses a Tauri 2 shell, not Electron: it starts the bundled Node runtime, opens the app at 127.0.0.1 and builds a per-user NSIS installer. Licence: MIT / Apache-2.0. Rejected: Electron shell (the real repo uses Tauri 2). Revisit trigger: Revisit only if a Tauri capability blocks a core feature.
- local HTTP API, SQLite store and static UI host: Node.js 24 local API + built-in node:sqlite. Why: The repo runs a local Node 24 server (server/index.mjs) and keeps the library in SQLite through server/db.mjs with versioned migrations up to schema v9. Licence: MIT. Rejected: IndexedDB as the primary library store, remote database. Revisit trigger: None for the local single-user app.
- UI state and server-state cache: Zustand 5 + TanStack React Query 5. Why: The repo already uses Zustand for player and UI state and React Query for API data; localStorage is only a rebuildable cache. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- playback, EQ, crossfade, ReplayGain, gapless and OS media keys: Web Audio API 10-band EQ + Media Session API. Why: The player uses Web Audio (src/lib/audioEngine.ts, src/lib/crossfade.ts) for the 10-band EQ, equal-power crossfade, ReplayGain and gapless scheduling, and Media Session for OS media keys. Licence: W3C web standard. Rejected: HTMLAudioElement only, Howler.js, Tone.js. Revisit trigger: Revisit only if a native audio engine is required.
- metadata enrichment, lyrics and permitted link import: MusicBrainz + LRCLIB + local ffmpeg/ffprobe/yt-dlp tools. Why: The repo enriches metadata from MusicBrainz and Cover Art Archive and synced lyrics from LRCLIB; bundled ffmpeg, ffprobe and yt-dlp handle permitted YouTube links with a permanent lossy source ceiling. Licence: MIT / service terms. Rejected: general web scraping, unlicensed audio downloads. Revisit trigger: Revisit only when a new official source is approved.
- tests: node:test + Vitest + Playwright. Why: The repo runs backend node:test suites, Vitest unit tests and a Playwright headless end-to-end script. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- Rejected as a default: No Electron shell: the real repo uses Tauri 2; No IndexedDB primary store: SQLite through the local Node API; No HTMLAudioElement-only player: EQ, gapless and crossfade need Web Audio scheduling; No Howler.js or Tone.js; No component UI kit for the visual identity

# 2. HARD ENGINEERING EDGE CASES

1. Same title, different recording: Two files called "Intro" with different audio have different fingerprints, so both stay as separate tracks. Title alone never dedupes. Test: Two files with equal title and different bytes produce two Track records.
2. Same audio in two folders: Equal fingerprints merge into one Track with two SourceFile entries; the library count stays one and both paths are listed. Test: Importing the same bytes from two paths gives added 1 then merged 1, tracks length 1.
3. Lossless extension, lossy content: A .flac file whose header is MP3 is reported as lossy with codec mp3 and bitrate, never as lossless. Unknown headers report unknown, never a guess. Test: qualityTruth returns lossy for a fake .flac with MP3 header.
4. Unreadable header: Probe failure records a plain per-file error, skips the file and keeps importing the batch. Test: Zero-byte file lands in failed count with reason and does not stop the batch.
5. Missing metadata: Title falls back to file name, artist to "Unknown artist"; provenance marks both as file-name or unknown, never invented. Test: Untagged file gets file-name provenance for title and unknown for artist.
6. File moved or deleted: A rescan marks a SourceFile missing but never deletes the Track or its provenance; the user can relink or remove it. Test: Rescan after deleting one of two sources keeps the Track and flags one source missing.
7. Crossfade longer than half the shorter track: Crossfade clamps to half the shorter track duration so tracks never both end in silence or overlap past the boundary. Test: crossfadeSeconds 12 on two 6 second tracks clamps to 3 seconds.
8. Gapless tracks with different sample rates: Different sample rates cannot share one exact sample timeline; the player adds a 0 ms resample boundary instead of false gapless and marks the boundary in the queue. Test: Mixed 44.1 kHz and 48 kHz album uses boundary mode and shows the boundary note.
9. Import interrupted mid-batch: Committed batches stay saved; the interrupted batch shows its partial counts and can be resumed without duplicating (fingerprint idempotence). Test: Stopping after 25 of 50 files then resuming adds exactly the remaining 25.
10. Very large library: Library list renders 100 rows per page and search runs against an index; 10,000 tracks stay usable with no full re-render. Test: Search on 10,000 synthetic records returns under 50 ms in the unit test.
11. MCP token exposure: The MCP bearer token is masked by default, never logged, never placed in a URL and never rendered. Write and playback tools need their explicit toggles; the server binds localhost only. Test: Prompt, console log capture and DOM contain no token value; a write tool call with writes disabled is rejected and audited.
12. Corrupted backup file: Restore validates schemaVersion and checksum before replacing the index and keeps the previous index as a backup. Test: Bad checksum shows a plain error and leaves the index unchanged.
13. Desktop shell cannot find its bundled runtime: The Tauri shell starts runtime/node/node.exe and waits for GALAXY_READY <port>; if runtime/ is missing or Node exits, the shell shows a plain error and stops. Test: Missing runtime folder shows a clear startup error and leaves the library untouched.
14. MCP write or playback tool without its toggle: Read tools work by default; write tools need Allow write tools and playback tools need Allow playback control. A denied call writes nothing, returns a plain error, and lands in the audit log. Test: Calling enrich_track with writes off is rejected; audit row exists; no database row changes.
15. SQLite database locked by a second process: The server sets a 5000 ms busy timeout; if the lock does not clear it shows a plain recoverable error and never corrupts or half-writes the database. Test: A second writer holding a write transaction gets a clear retry message after the timeout.
16. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
17. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

# 3. COMPLETE FEATURE MATRIX

### Music library, exact
1. Library: Browse every track, album and artist with a fast search box, sort menu and cover grid that stays readable with thousands of tracks. Primary action: Play a track or open an album. Behaviour: Search filters as you type with a 120ms debounce; the list uses paging of 100 rows; no full-library render. States: empty, loading, error, success.
2. Import: Add folders or files, show a live import report with added, deduped, skipped and failed counts. Primary action: Choose files and start the import. Behaviour: Import runs in batches of 25 files. A duplicate file merges into the existing track and adds its source; a duplicate title with a different fingerprint stays a separate track. States: empty, loading, error, success.
3. Track detail: Show one track with every metadata field, its quality truth badge, its provenance list and every file that maps to it. Primary action: Play the track, edit tags or open the source file location. Behaviour: Quality badge says lossless, lossy or unknown with the measured reason. Unknown is never shown as lossless. States: empty, loading, error, success.
4. Now playing: Mini-player and full player with cover, title, artist, scrub bar, queue preview, gapless indicator and crossfade control. Primary action: Play, pause, seek, skip or change volume. Behaviour: The mini-player stays visible across every screen. Audio starts only after a user action. States: empty, loading, error, success.
5. Queue: Show what plays next, reorder items and toggle gapless album mode or crossfade seconds. Primary action: Reorder, remove or jump to an item. Behaviour: Reordering is saved with the queue snapshot so a reload restores the same order. States: empty, loading, error, success.
6. Playlists: Create, rename and order playlists; add tracks from the library or the queue. Primary action: Create a playlist or add a track to one. Behaviour: Playlist order is explicit; deleting a playlist never deletes tracks. States: empty, loading, error, success.
7. Provenance: List where each metadata field and quality claim came from: embedded tag, file name, folder name, user edit or unknown. Primary action: Inspect one track or filter all tracks with missing or conflicting tags. Behaviour: Conflicts between embedded tags and file names show both values and keep the embedded value as primary. States: empty, loading, error, success.
8. Lyrics: Show embedded plain lyrics or a sidecar .lrc file synced line by line when timestamps exist. Primary action: Toggle lyrics and follow the current line. Behaviour: No invented lyrics. When no lyrics exist, show a plain "No lyrics in this file" state. States: empty, loading, error, success.
9. Vault and MCP: Export listening notes as Markdown into the local vault folder and run the local MCP server over stdio and 127.0.0.1 HTTP with a bearer token. Primary action: Enable the local MCP endpoint, toggle write or playback tools, or export notes. Behaviour: MCP read tools work with the token by default; write tools need Allow write tools and playback tools need Allow playback control. Every call is audited. The token is masked, rotated from Settings and never logged or rendered. States: empty, loading, error, success.
10. Settings: Audio output and 10-band EQ, crossfade seconds, ReplayGain, library folders, AI and MCP panel, backup export and library move. Primary action: Change a setting, rotate the MCP token or export the JSON catalog. Behaviour: Backup writes one JSON index file; restore validates schemaVersion before replacing anything. States: empty, loading, error, success.
- Library store: Own the canonical library index: tracks keyed by fingerprint, albums, playlists, queue snapshot and settings. Every write goes through one typed repository.
- Import and fingerprint dedupe: Probe each file, compute its content fingerprint, then add, merge or skip. Duplicate identity is the fingerprint, never the title alone.
- Playback engine: Play through Web Audio with a 10-band equalizer, presets, equal-power crossfade, ReplayGain and gapless scheduling; OS media keys go through the Media Session API. Session and settings live in SQLite.
- Metadata and provenance: Record for every field where its value came from (embedded tag, filename, MusicBrainz, Cover Art Archive, LRCLIB, user edit or unknown) and keep conflicting values so the user can review them.
- Quality truth: Decode the container header and report the real codec, sample rate, bit depth and bitrate. Lossless is claimed only when the measured format is lossless; otherwise lossy or unknown.
- Lyrics reader: Read embedded lyrics, a sidecar .lrc file or LRCLIB synced lyrics when online; parse timestamps and expose plain or synced lines. Never generate or invent lyrics.
- Vault and local MCP bridge: Generate Markdown notes from SQLite into a local vault folder with guarded two-way sync. Run a local MCP server over stdio and 127.0.0.1 HTTP with a bearer token: read tools by default, separate write and playback toggles, audit log for every call, token masked by default.
- Backup and restore: Export the index as one JSON file with schemaVersion and checksum; validate before replacing and keep a backup of the prior index.
- track-fingerprint: Identity is the content fingerprint, never the title. Hash the whole file with SHA-256 (node:crypto createHash) and compare file_hash / source_hash. Two files with the same hash merge as sources of one track; the same title with a different hash stays a separate track. Formula: file_hash = sha256(entire file bytes); source_hash indexes the source path and content hash
- import-dedupe: For each probed file: existing fingerprint match merges the new file as an extra SourceFile on that track (no duplicate row); no match adds a new track. Failed probe records an ImportBatch error and never blocks the rest of the batch. Re-running the same import adds nothing. Formula: if index.byFingerprint.has(fp) then mergeSource(track, file) else addTrack(probe(file)); idempotent because the fingerprint key is unique
- quality-truth: Claim lossless only when the measured codec is in {flac, alac, wav, aiff} and bit depth is at least 16 and the header probe succeeded. Claim lossy with the measured codec and bitrate for lossy codecs. If the header is missing, unreadable or contradicts the extension, claim unknown and show the reason. Never upgrade a claim from the file extension or a tag. Formula: lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16; lossy = probeOk && !lossless && codec in [mp3, aac, ogg, opus]; else unknown
- gapless-plan: Gapless album mode schedules the next track on the same AudioContext timeline at the exact sample offset of the current track end, including encoder delay and padding read from the header (or zero when absent). No silence is inserted and no timer-based start is used. Formula: nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding; schedule all sources at context time = nextStartSample / sampleRate
- crossfade-gain: When crossfade seconds C is above 0 and below the shorter track duration, start the next track C seconds before the current one ends and ramp equal-power gains: out = cos(t * pi / 2), in = sin(t * pi / 2) for t from 0 to 1. C = 0 means gapless boundary and no ramp. Clamp C to min(C, 0.5 * min(durationA, durationB)). Formula: C_eff = min(C, 0.5 * min(durA, durB)); t = (elapsed - (durA - C_eff)) / C_eff; outGain = cos(t * pi / 2); inGain = sin(t * pi / 2)
- search-rank: Case-insensitive diacritic-folded search over title, artist, album and playlist name. Exact prefix matches rank first, then word prefix, then substring; ties break by artist then album then track number then id. Formula: score = 3 if prefix(title) else 2 if wordPrefix else 1 if substring else 0; sort by score desc, artist asc, album asc, trackNumber asc, id asc
- lyrics-sync: Parse [mm:ss.xx] timestamps from sidecar .lrc files into sorted LyricLine entries; show the line whose start time is at or before the current position. Untimed lyrics show as plain text with no highlight. Formula: currentLine = last line where line.startMs <= positionMs, else -1
- 10 screens on one shell, 8 systems, 18 entities, 7 exact algorithms, local index only. Later: accounts, cloud sync, streaming, native apps.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Labelled default style with explicit palette and type. Default-clean layout and motion with the brief's own palette input (Custom hex palette (#120E1E, #1B1530, #F4F0FF, #A99BC7, #7B2D8E, #332A52, #241B42, #A855F7, #C9A7EB)) and typography (Inter Variable + IBM Plex Mono). No shipped style pack matched; this is a labelled default, not a claimed style pack match.
Style pack: default-clean style pack (labelled default; no explicit style pack matched, following your picks).
Palette tokens, exact hex: --ground: #120E1E (ground (custom hex)), --surface: #1B1530 (surface (custom hex)), --ink: #F4F0FF (ink (custom hex)), --soft: #A99BC7 (soft (custom hex)), --accent: #7B2D8E (accent (custom hex)), --line: #332A52 (line (custom hex)), --raised: #241B42 (raised (custom hex)), --bright: #A855F7 (bright (custom hex)), --glow: #C9A7EB (glow (custom hex)).
Palette provenance (explicit or style-pack): ground #120E1E [explicit; custom hex: ground = #120E1E]; surface #1B1530 [explicit; custom hex: surface = #1B1530]; ink #F4F0FF [explicit; custom hex: ink = #F4F0FF]; soft #A99BC7 [explicit; custom hex: soft = #A99BC7]; accent #7B2D8E [explicit; custom hex: tyrian = #7B2D8E]; line #332A52 [explicit; custom hex: line = #332A52]; raised #241B42 [explicit; custom hex: raised = #241B42]; bright #A855F7 [explicit; custom hex: bright = #A855F7]; glow #C9A7EB [explicit; custom hex: glow = #C9A7EB].
Contrast pairs, verified:
- ink on ground 16.94:1: Body text on the page ground; target 4.5:1 or better.
- ink on surface 15.67:1: Body text on panels; target 4.5:1 or better.
- soft on surface 6.85:1: Secondary text; target 4.5:1 or better.
- accent on ground 2.36:1: Accent labels and focus ring; large or icon weight below 4.5:1.
Typography, named fonts with licences:
- Display: Inter Variable (SIL Open Font License). Headings and screen titles; weight 600 or 700, minimum 26px, tight tracking. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Labels, counts and small meta text at 12px or larger; never body copy. Fallback: ui-monospace, monospace.
- Body: Inter Variable (SIL Open Font License). Body copy at 16px or larger, line height 1.5. Fallback: system-ui, sans-serif.
Layout:
- Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone.
- One primary action per screen. Panels use radius 8px and a 1px line border.
- Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.
Rendering and material:
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.
Effects:
- No decorative effect stack. One accent per screen. Focus ring visible on every control.
Motion:
- 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No raster art required. Any icons use one family and one stroke weight.
References:
- No named references in the answers. No invented references.
Design bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards with no job. The default style is labelled as a default, never presented as the user say-so look.
Screenshot checks: Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable body text. Palette hex values in the screenshot match the tokens above.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- Track { id: string (primary key in tracks), file_path: string, file_hash: string (full-file SHA-256 content hash), source_hash: string (indexed, duplicate key), format: string, bitrate: integer, sample_rate: integer, duration_ms: integer, title: string, artist_id: string, album_id: string, liked: boolean, replaygain_source: string?, lyrics_offset_ms: integer (default 0), chromaprint_fingerprint: string?, enrichment_status: string }. Relationships: stored in tracks; belongs to Artist and Album; has many Play, MetadataProvenance and QualityAudit rows.
- Artist { id: string (primary key in artists), name: string, sort_name: string? }. Relationships: stored in artists; has many Track.
- Album { id: string (primary key in albums), title: string, artist_id: string, year: integer?, cover_path: string? }. Relationships: stored in albums; has many Track.
- Playlist { id: string (primary key in playlists), name: string, created_at: string, updated_at: string }. Relationships: stored in playlists; has many Track through PlaylistTrack.
- PlaylistTrack { id: string (primary key in playlist_tracks), playlist_id: string, track_id: string, position: integer (unique per playlist) }. Relationships: stored in playlist_tracks; belongs to Playlist and Track.
- Play { id: string (primary key in plays), track_id: string, started_at: string, counted: boolean (only counted plays reach stats) }. Relationships: stored in plays; belongs to Track.
- Import { id: string (primary key in imports), source_path: string, started_at: string, finished_at: string?, status: string (interrupted after crash), added: integer, merged: integer, skipped: integer, failed: integer }. Relationships: stored in imports; creates Track rows.
- MetadataProvenance { track_id: string (indexed with field), field: string, value: string, source: string, model: string?, fixture: boolean (default 0) }. Relationships: stored in metadata_provenance; belongs to Track; every edit is traceable.
- MetadataReview { id: string (primary key in metadata_reviews), status: string, track_id: string, proposed_value: string? }. Relationships: stored in metadata_reviews; resolves to Track.
- MetadataUndo { id: string (primary key in metadata_undo), batch_id: string, track_id: string, prior_value: string }. Relationships: stored in metadata_undo; undo restores prior metadata.
- EnrichmentJob { id: string (primary key in enrichment_jobs), track_id: string, status: string, created_at: string }. Relationships: stored in enrichment_jobs; belongs to Track.
- ResearchSource { id: string (primary key in research_sources), track_id: string, url: string, retrieved_at: string }. Relationships: stored in research_sources; keeps retrieval time.
- McpAudit { id: integer (primary key in mcp_audit), at: string, tool: string?, allowed: boolean? }. Relationships: stored in mcp_audit; written for allowed and denied MCP calls.
- PlayerSession { id: string (primary key in player_session), queue: string (JSON queue), position: integer (min 0) }. Relationships: stored in player_session; one current session.
- Settings { key: string (primary key in settings), value: string (JSON value) }. Relationships: stored in settings; single local row set.
- EqPreset { id: string (primary key in eq_presets), name: string, bands: string (JSON 10-band gain array) }. Relationships: stored in eq_presets.
- QualityAudit { id: string (primary key in quality_audit), track_id: string, verdict: string, created_at: string }. Relationships: stored in quality_audit; belongs to Track.
- VaultSyncHash { id: string (primary key in vault_sync_hashes), vault_path: string, exported_hash: string }. Relationships: stored in vault_sync_hashes; detects external edits.
State machines:
- import: states idle, probing, fingerprinting, saving, done, partial. Transitions: idle -> probing (files chosen); probing -> fingerprinting (header read); fingerprinting -> saving (fingerprint computed); saving -> done (batch finished); saving -> partial (some files failed).
- player: states idle, ready, playing, paused, crossfading, ended. Transitions: idle -> ready (queue has items); ready -> playing (user presses play); playing -> paused (pause); playing -> crossfading (entering crossfade window); crossfading -> playing (next track owns audio); playing -> ended (queue end).
Storage: The library lives in a local SQLite database through server/db.mjs with WAL mode, foreign keys and versioned migrations up to schema v9 (v9-research-provenance). localStorage is only a rebuildable cache for the queue and settings. Audio files stay in the managed library folder; state, playlists, history, provenance and the MCP audit log live in SQLite. Backup exports one JSON catalog file without audio. Vault notes are generated into a user-chosen local folder.
Local interfaces:
- src/lib/fingerprint.ts: fingerprintFile(file): Promise<string>
- src/lib/probe.ts: probeFile(file): Promise<ProbeResult>
- src/lib/import.ts: importFiles(files, index): Promise<{ index, report }>
- src/lib/quality.ts: qualityTruth(probe): QualityClaim
- src/lib/player.ts: scheduleGapless(plan), crossfadeGains(t): { out, in }
- src/lib/library.ts: loadIndex, saveIndex, backupIndex, restoreIndex
- src/lib/mcp.ts: handleMcpRequest(req, token): McpResponse
File tree:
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
Commands, exact, with expected results:
- `npm ci`: Installs pinned dependencies, exit 0.
- `npm test`: Backend node:test suites and Vitest unit tests pass.
- `npm run build`: tsc -b && vite build writes dist/, exit 0.
- `npm run prepare:runtime`: Assembles runtime/ with Node, server, dist/ and local tools.
- `npm run tauri:build`: Builds the Tauri 2 shell and per-user NSIS installer; unsigned, so SmartScreen warns.
- `node server/doctor.mjs`: Prints environment and library checks with plain fixes.
Performance budget: First screen under 2 seconds on a mid-tier phone connection, library list renders 100 rows per page, search on 10,000 tracks under 50 ms, no layout shift when the mini-player appears, bundle under 400 KB gzipped.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- One focal point per screen; real file data only; no placeholder tracks, invented albums, fake track counts or fake audio stats.
- Quality badges must state the measured reason; no extension-based lossless badge.
- No copied logo, brand, palette or layout from any music product; the look comes from the style pack.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the library reads clearly in two seconds.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
- Hard ban ban.accounts: Never include: accounts.
- Hard ban ban.streaming-subscriptions: Never include: streaming subscriptions.
- Hard ban ban.public-download-service: Never include: public download service.
- Hard ban ban.social-feed: Never include: social feed.
- Hard ban ban.recommendations: Never include: recommendations.
- Hard ban ban.telemetry: Never include: telemetry.
- Hard ban ban.cloud-sync: Never include: cloud sync.
- Hard ban ban.fake-lossless-claims: Never include: fake lossless claims.
- Hard ban ban.auto-delete: Never include: auto-delete.
Domain bans from the style pack:
- No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- No generic SaaS filler blocks, fake metrics or cards with no job.
- The default style is labelled as a default, never presented as the user say-so look.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, local desktop library. Goal: Import files into the managed folder with SHA-256 dedupe and a SQLite schema v9 store; Library shows the rows. Files: server/index.mjs, server/db.mjs, server/importer.mjs, src/pages/LibraryPage.tsx. Detail: Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing; interrupted import is marked interrupted on restart. Verify: `npm test && npm run build` Expected: Exit 0; import and SQLite tests pass; dist/ builds.
- Checkpoint 2, Player V2 and MCP boundary. Goal: Web Audio 10-band EQ, equal-power crossfade, ReplayGain, gapless and Media Session; local MCP read tools, toggles and audit. Files: src/lib/playerStore.ts, src/lib/audioEngine.ts, src/lib/crossfade.ts, src/components/EqPanel.tsx, server/mcp.mjs. Detail: Crossfade math passes; write tool without toggle is rejected and audited; token is masked. Verify: `npm test` Expected: Exit 0; player, crossfade and MCP permission tests pass.
- Checkpoint 3, metadata, lyrics and Windows shell. Goal: MusicBrainz and LRCLIB provenance, synced lyrics, Tauri 2 shell runtime start and doctor output. Files: server/metadata.mjs, server/musicbrainz.mjs, server/lyrics.mjs, src-tauri/src/main.rs, src-tauri/tauri.conf.json. Detail: Metadata provenance is recorded; offline switch disables MusicBrainz; shell runtime handshake works where compiled. Verify: `npm test && npm run prepare:runtime && npm run tauri:build` Expected: Tests pass; runtime/ assembles; Windows compile and installer proof stays pending until run on Windows.

# 8. SCALING AND CONCURRENCY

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

# ACCEPTANCE TEST AND REPORT

- [a1] Importing a folder adds tracks with measured metadata and a per-field provenance record. Verify: `npm test` Expected: tests/fingerprint.test.ts passes and every imported track has FieldProvenance for title, artist and quality.
- [a2] Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. Verify: `npm test` Expected: Dedupe test: same title + different bytes = 2 tracks; same fingerprint twice = 1 track, 2 sources, 0 duplicates.
- [a3] A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Verify: `npm test` Expected: tests/quality.test.ts passes for lossless, lossy, mislabeled and unknown fixtures.
- [a4] Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track. Verify: `npm test` Expected: tests/player.test.ts asserts nextStartSample and cos/sin gain values within 1e-6.
- [a5] Play, pause, seek, next and volume change work with keyboard only; audio starts only after a user action. Verify: `npm run test:e2e` Expected: Playwright keyboard script reaches playing state and no AudioContext is created before the first click or key.
- [a6] Queue order and unsaved position survive a reload. Verify: `npm run test:e2e` Expected: Reload restores the same QueueSnapshot index and order.
- [a7] Lyrics show embedded or sidecar lines and never invent lyrics. Verify: `npm test` Expected: lyrics-sync test parses .lrc timestamps and returns no lines for a track without lyrics.
- [a8] Vault export writes Markdown notes locally; MCP read tools work with a bearer token by default, write and playback tools require their toggles, and every call lands in the audit log. Verify: `npm test` Expected: MCP rejects missing tokens and disabled write/playback tools; token never appears in logs or the DOM; audit row is written for allowed and denied calls.
- [a9] Backup then restore round-trips the index; a corrupt backup leaves the index unchanged. Verify: `npm test` Expected: Round trip equal; bad checksum returns a plain error and keeps prior data.
- [a10] Screenshots at 1440 and 375 show the library grid, mini-player and player without overlap or sideways scroll. Verify: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.
End-to-end journey: the owner imports a folder with two files that share a title and one fake .flac that is really MP3; the library shows two tracks, the fake file is marked lossy with the reason, and a second import adds nothing. The owner plays an album in gapless mode and then with a 4 second crossfade, reloads and sees the same queue, opens provenance for an untagged track, exports to the vault folder, and a local agent lists albums through MCP with the bearer token; a write tool without its toggle is rejected and audited, and a corrupt backup leaves the SQLite library unchanged.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
