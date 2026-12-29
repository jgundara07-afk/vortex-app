# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Galaxy Library (explicit)
Domain pack: music-library — music-library pack, deterministic, no model lane
Shape: player (confidence: high)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
Galaxy Library: a local-first music library for people who own their audio files. It probes real file metadata, fingerprints every track for honest dedupe, tells the quality truth, plays gapless albums with sample-accurate scheduling and crossfades, and keeps every metadata claim traceable to its source. [answer.user]

Primary audience: The person who asked, as owner of a personal audio collection, plus anyone who shares this device. Secondary: Friends or household members who open the same library on this device, and local agents that read the library through the optional read-only MCP endpoint.

## 2. Core loop
1. Import files and see the measured report
2. Browse or search the library
3. Open a track and check its quality truth and provenance
4. Play now with queue, gapless or crossfade
5. Build playlists and export vault notes



## 3. Scope by timebox
Timebox: one day. Skill: Beginner.

In version one:
- Ten screens on one shell with a persistent mini-player
- Fingerprint dedupe: same title, different bytes stay separate; same bytes merge sources
- Measured quality truth: lossless, lossy or unknown with reason
- Web Audio playback with sample-accurate gapless scheduling and equal-power crossfade
- Per-field metadata provenance with alternatives kept
- Plain and .lrc synced lyrics, never invented
- Local IndexedDB library with backup and restore
- Optional off-by-default local vault export and read-only MCP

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
- write access through MCP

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
2. Agent lists albums and playlists read-only
3. Export a listening note to the vault folder
Failure: Without the token MCP returns 401; write requests return 405 and change nothing.

## 5. Screens
- **Library** (library): Browse every track, album and artist with a fast search box, sort menu and cover grid that stays readable with thousands of tracks. Primary action: Play a track or open an album.. States: empty, loading, error, success. Search filters as you type with a 120ms debounce; the list uses paging of 100 rows; no full-library render. [screen.library]
- **Import** (import): Add folders or files, show a live import report with added, deduped, skipped and failed counts. Primary action: Choose files and start the import.. States: empty, loading, error, success. Import runs in batches of 25 files. A duplicate file merges into the existing track and adds its source; a duplicate title with a different fingerprint stays a separate track. [screen.import]
- **Track detail** (track): Show one track with every metadata field, its quality truth badge, its provenance list and every file that maps to it. Primary action: Play the track, edit tags or open the source file location.. States: empty, loading, error, success. Quality badge says lossless, lossy or unknown with the measured reason. Unknown is never shown as lossless. [screen.track]
- **Now playing** (player): Mini-player and full player with cover, title, artist, scrub bar, queue preview, gapless indicator and crossfade control. Primary action: Play, pause, seek, skip or change volume.. States: empty, loading, error, success. The mini-player stays visible across every screen. Audio starts only after a user action. [screen.player]
- **Queue** (queue): Show what plays next, reorder items and toggle gapless album mode or crossfade seconds. Primary action: Reorder, remove or jump to an item.. States: empty, loading, error, success. Reordering is saved with the queue snapshot so a reload restores the same order. [screen.queue]
- **Playlists** (playlists): Create, rename and order playlists; add tracks from the library or the queue. Primary action: Create a playlist or add a track to one.. States: empty, loading, error, success. Playlist order is explicit; deleting a playlist never deletes tracks. [screen.playlists]
- **Provenance** (provenance): List where each metadata field and quality claim came from: embedded tag, file name, folder name, user edit or unknown. Primary action: Inspect one track or filter all tracks with missing or conflicting tags.. States: empty, loading, error, success. Conflicts between embedded tags and file names show both values and keep the embedded value as primary. [screen.provenance]
- **Lyrics** (lyrics): Show embedded plain lyrics or a sidecar .lrc file synced line by line when timestamps exist. Primary action: Toggle lyrics and follow the current line.. States: empty, loading, error, success. No invented lyrics. When no lyrics exist, show a plain "No lyrics in this file" state. [screen.lyrics]
- **Vault and MCP** (vault): Export listening notes as Markdown into the local vault folder and expose a read-only MCP endpoint for agents. Primary action: Enable the read-only MCP endpoint or export notes.. States: empty, loading, error, success. MCP is read-only, local-only and off by default. The token stays in local storage and is never printed to logs or the UI. [screen.vault]
- **Settings** (settings): Audio output, crossfade seconds, gapless mode, scan folders, backup and restore the library database. Primary action: Change a setting or back up the library index.. States: empty, loading, error, success. Backup writes one JSON index file; restore validates schemaVersion before replacing anything. [screen.settings]

## 6. Systems and responsibilities
- **Library store** (library-store): Own the canonical library index: tracks keyed by fingerprint, albums, playlists, queue snapshot and settings. Every write goes through one typed repository. Inputs: import batches, user edits. Outputs: library index, change events. [system.library-store]
- **Import and fingerprint dedupe** (import-dedupe): Probe each file, compute its content fingerprint, then add, merge or skip. Duplicate identity is the fingerprint, never the title alone. Inputs: File objects, existing fingerprints. Outputs: ImportReport, Track records. [system.import-dedupe]
- **Playback engine** (playback): Decode and play one track at a time through Web Audio, schedule the next track for gapless albums and apply crossfade ramps when crossfade is above zero. Inputs: queue, AudioContext, settings. Outputs: audio output, playback state events. [system.playback]
- **Metadata and provenance** (metadata-provenance): Record for every field where its value came from (embedded tag, file name, folder, user edit, unknown) and keep conflicting values so the user can choose. Inputs: probed tags, file path, user edits. Outputs: field provenance records. [system.metadata-provenance]
- **Quality truth** (quality-truth): Decode the container header and report the real codec, sample rate, bit depth and bitrate. Lossless is claimed only when the measured format is lossless; otherwise lossy or unknown. Inputs: decoded header fields. Outputs: QualityClaim with reason. [system.quality-truth]
- **Lyrics reader** (lyrics): Read embedded lyrics or a sidecar .lrc file, parse timestamps when present and expose plain or synced lines. Never generate or invent lyrics. Inputs: tags, sidecar .lrc. Outputs: LyricLine[]. [system.lyrics]
- **Vault and read-only MCP bridge** (vault-mcp): Write Markdown listening notes into a local vault folder and serve a local read-only MCP resource listing tracks, albums and playlists. Off by default, token-gated, no writes through MCP. Inputs: library index, vault path, MCP request. Outputs: Markdown notes, MCP read responses. [system.vault-mcp]
- **Backup and restore** (backup-restore): Export the index as one JSON file with schemaVersion and checksum; validate before replacing and keep a backup of the prior index. Inputs: library index, backup file. Outputs: backup file, validated index. [system.backup-restore]

## 7. Entities and fields
- **Track**: id: string (uuid, stable); fingerprint: string (unique, sha-256 of first 1 MiB, last 1 MiB and byte length); title: string (required after fallback to file name); artist: string (default "Unknown artist"); album: string; albumArtist: string; trackNumber: integer?; durationMs: integer (measured, not guessed); codec: string (measured: flac, alac, wav, aiff, mp3, aac, ogg, opus or unknown); sampleRateHz: integer? (measured); bitDepth: integer? (measured; null when unknown); bitrateKbps: integer? (measured for lossy); qualityClaim: "lossless"|"lossy"|"unknown" (set only by the quality-truth rule); qualityReason: string (why the claim was made); sources: SourceFile[] (one entry per file that maps to this fingerprint). Relationships: has many SourceFile; belongs to Album; has many FieldProvenance. 
- **SourceFile**: path: string (relative where possible); fileName: string; byteLength: integer (part of the fingerprint); fileLastModified: integer; addedAt: string (ISO date); missing: boolean (true when a rescan cannot find the file). Relationships: belongs to Track. 
- **FieldProvenance**: trackId: string; field: string (title, artist, album, trackNumber, cover, lyrics, quality); value: string; source: "embedded-tag"|"file-name"|"folder-name"|"user-edit"|"unknown"; alternatives: string[] (conflicting values kept for review). Relationships: belongs to Track. 
- **Album**: id: string; title: string; artist: string; year: integer?; trackIds: string[] (ordered by disc and track number); coverRef: string? (embedded picture hash or none). Relationships: has many Track. 
- **Playlist**: id: string; name: string (required, max 80 chars); itemIds: string[] (ordered Track ids); createdAt: string; updatedAt: string. Relationships: has many Track through itemIds. 
- **QueueSnapshot**: itemIds: string[] (ordered); currentIndex: integer (min 0); positionMs: integer (min 0); gaplessMode: boolean; crossfadeSeconds: number (0 to 12, step 0.5); savedAt: string. Relationships: references Track. 
- **ImportBatch**: id: string; startedAt: string; finishedAt: string?; added: integer; merged: integer; skipped: integer; failed: integer; errors: Array<{fileName, reason}>. Relationships: creates Track and SourceFile records. 
- **VaultNote**: trackId: string; vaultPath: string (relative Markdown path); exportedAt: string; contentHash: string. Relationships: belongs to Track. 
- **AppSettings**: schemaVersion: integer; volume: number (0 to 1); crossfadeSeconds: number (0 to 12); gaplessMode: boolean; vaultFolder: string?; mcpEnabled: boolean (off by default); mcpToken: string? (local only, never logged); reducedMotion: boolean; textScale: 100|125|150. Relationships: root settings record. 
- **MusicLibraryIndex**: schemaVersion: integer; tracks: Track[]; albums: Album[]; playlists: Playlist[]; queue: QueueSnapshot; imports: ImportBatch[]; settings: AppSettings. Relationships: single stored document, checksummed on backup. 

## 8. State machines
- **import**: states idle, probing, fingerprinting, saving, done, partial. Transitions: idle -> probing (files chosen); probing -> fingerprinting (header read); fingerprinting -> saving (fingerprint computed); saving -> done (batch finished); saving -> partial (some files failed).
- **player**: states idle, ready, playing, paused, crossfading, ended. Transitions: idle -> ready (queue has items); ready -> playing (user presses play); playing -> paused (pause); playing -> crossfading (entering crossfade window); crossfading -> playing (next track owns audio); playing -> ended (queue end).

## 9. Algorithms and formulas
- **track-fingerprint**: Identity is the content fingerprint, never the title. Hash the first 1 MiB, the last 1 MiB and the byte length with SHA-256 (Web Crypto subtle.digest). Two files with the same fingerprint are the same recording; the same title with a different fingerprint is a different recording and stays separate. Formula: `fingerprint = sha256(first 1 MiB || last 1 MiB || byteLength) where byteLength <= 2 MiB means hash the whole file once`. [algorithm.track-fingerprint]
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
Aesthetic: Apple Music web page. Composed from Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles real:met:cottier-stained-glass-window role base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits: Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks: accent [user-edit]; colour-ground: #101820 [user-edit]; colour-surface: #18242E [user-edit]; colour-ink: #F4EFE6 [user-edit]; colour-soft: #C8D3DC [user-edit]; colour-accent: #E0A23C [user-edit]; colour-line: #3B4A5C [user-edit]; color-template: "Evening Glass" [custom]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Closest canonical starting suggestion only: Stained Glass Glow. Not one canonical aesthetic.
Tokens: ground #101820, surface #18242E, ink #F4EFE6, soft #C8D3DC, accent #E0A23C, line #3B4A5C
Type: Display Space Grotesk; Label IBM Plex Mono, monospace; Body system-ui
Layout: Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail. single: structure: single; max-width: 640px; margin-inline: auto; vertical rhythm 32px; cost: low
Material and motion: Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow. Snappy spring: 292ms cubic-bezier(0.34, 1.4, 0.64, 1) on transform, opacity; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.. A low-stiffness spring settles a moved card with one small overshoot. duration: 292ms easing: cubic-bezier(0.34, 1.4, 0.64, 1) distance: 12px stagger: 28ms trigger: click, toggle, confirm interruption: retarget from current scale without replaying from zero reduced-motion: Instant state change with a 120ms opacity crossfade, no scale. property: transform, opacity
Effects: No decorative effect stack. One accent per screen. Focus ring visible on every control.
Sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Accessibility: Visible focus ring, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support.
Compiled library selections: Stained Glass Glow (aesthetics:museum-wall, locked); Snappy spring (motion:gentle-spring, locked); Single Task Column (layouts:single-task, locked); Paper Grain (materials:paper-grain, selected)
Locked axes: aesthetics=Stained Glass Glow (aesthetics:museum-wall; replace; replace:locked-aesthetics); motion=Snappy spring (motion:gentle-spring; replace; replace:locked-motion); layouts=Single Task Column (layouts:single-task; replace; replace:locked-layout)
Custom composition: origin=reference-led; influences=Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles=real:met:cottier-stained-glass-window=base (mood/texture/composition/brushwork/type feel/material feel), real:legacy:apple-music=base (layout/navigation/density/components); custom values=software-main=Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main], aesthetic-world=Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led], style-traits=Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement], specific-choices=Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit], motion=Snappy spring at 80%. Motion only. [user-edit], imagery=Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit], palette-provenance=Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom], palette-locks=accent [user-edit], colour-ground=#101820 [user-edit], colour-surface=#18242E [user-edit], colour-ink=#F4EFE6 [user-edit], colour-soft=#C8D3DC [user-edit], colour-accent=#E0A23C [user-edit], colour-line=#3B4A5C [user-edit], color-template="Evening Glass" [custom], copyVoice=Warm and plain, like a friend [custom], sound-ban=coin-arcade [user-edit], reject=Painted Trade Card [user-edit], layout=Single Task Column (layouts:single-task) [locked] [user-edit], material=Paper Grain (materials:paper-grain) [library]; rejected choices=Deezer web page, Painted Trade Card, Tactile press; closest starting point: Stained Glass Glow is a closest starting point only; style traits only, colours and other parts stay as chosen. (a suggestion only; not labelled as one canonical aesthetic).
[style.pack] [style.tokens] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Browser static site: Node 22 LTS for tooling, no backend
- **app shell and static build**: React 19 + TypeScript 5 strict + Vite 6. Why: Static build that runs on any static host and in a local folder with no backend. Licence: MIT. Rejected: Next.js server rendering, Electron-only desktop shell. Revisit: Revisit if multi-device sync is requested..
- **state store**: Zustand 5. Why: Small typed store with slices for library, player, import and UI; no boilerplate. Licence: MIT. Rejected: Redux Toolkit. Revisit: None for version one..
- **persistence**: IndexedDB through a typed wrapper (idb-keyval pattern). Why: Stores the large library index and settings offline; survives reloads and never blocks the UI thread. Licence: MIT. Rejected: localStorage as the main library store, remote database. Revisit: Revisit when a sync backend exists..
- **playback, gapless scheduling and crossfade**: Web Audio API (AudioContext, AudioBufferSourceNode, GainNode). Why: Sample-accurate scheduling is required for gapless albums and equal-power crossfades; one audio API only. Licence: W3C web standard. Rejected: HTMLAudioElement only, Howler.js, Tone.js. Revisit: Revisit only if streaming from a remote URL becomes a core requirement..
- **read tags, codec, sample rate, bit depth and embedded pictures**: music-metadata (MIT) for container and tag probing. Why: Pure TypeScript parser that reads FLAC, ALAC, WAV, AIFF, MP3, AAC, OGG and Opus headers in the browser; no server probe. Licence: MIT. Rejected: custom binary parsers per format, server-side ffprobe. Revisit: None for version one..
- **tests**: Vitest + Playwright. Why: Unit tests for fingerprint, dedupe, quality truth, gapless and crossfade math; browser tests for import, play and 1440/375 screenshots. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
- **styling**: CSS variables and plain CSS modules. Why: Tokens stay explicit and small; the look comes from the style pack, not a UI kit. Licence: MIT. Rejected: Tailwind default, component UI kit. Revisit: None for version one..
Rejected as defaults: No backend or server-side metadata probe in version one; No HTMLAudioElement-only player: gapless needs Web Audio scheduling; No Howler.js or Tone.js; No component UI kit for the visual identity
Scaling label: single-user — no accounts, shared access, realtime or uploads cue; default local single-user app
Scaling label: single-user. Reason: no accounts, shared access, realtime or uploads cue; default local single-user app.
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
index.html  # Static entry document.
package.json  # Pinned versions and scripts: dev, test, build, preview, test:e2e.
vite.config.ts  # Static build and React plugin.
src/main.tsx  # React root.
src/App.tsx  # One shell with persistent mini-player and screen switching.
src/styles/tokens.css  # Colour, type, spacing, radius and motion tokens from the style pack.
src/styles/app.css  # Shared layout, components and responsive rules.
src/store/libraryStore.ts  # Zustand store: library, player, import and UI slices.
src/lib/library.ts  # Library repository, schemaVersion migration, backup and restore.
src/lib/fingerprint.ts  # SHA-256 content fingerprint over first 1 MiB, last 1 MiB and byte length.
src/lib/probe.ts  # music-metadata probe wrapper; returns measured codec, rate, depth, tags and pictures.
src/lib/import.ts  # Batch import with merge/add/skip counts and error records.
src/lib/quality.ts  # Quality truth rule: lossless, lossy or unknown with reason.
src/lib/provenance.ts  # Per-field provenance records and conflict alternatives.
src/lib/player.ts  # Web Audio player: gapless scheduler and equal-power crossfade ramp.
src/lib/queue.ts  # Queue snapshot, reorder and restore.
src/lib/lyrics.ts  # Plain and .lrc timestamp parser.
src/lib/vault.ts  # Markdown note export into the local vault folder.
src/lib/mcp.ts  # Optional local read-only MCP resource server, off by default.
src/screens/Library.tsx  # Library screen.
src/screens/Import.tsx  # Import screen.
src/screens/Track.tsx  # Track detail screen.
src/screens/Player.tsx  # Now playing screen and shared mini-player.
src/screens/Queue.tsx  # Queue screen.
src/screens/Playlists.tsx  # Playlists screen.
src/screens/Provenance.tsx  # Provenance and quality screen.
src/screens/Lyrics.tsx  # Lyrics screen.
src/screens/Vault.tsx  # Vault and MCP screen.
src/screens/Settings.tsx  # Settings and backup screen.
tests/fingerprint.test.ts  # Fingerprint and dedupe tests, including same title different content.
tests/player.test.ts  # Gapless schedule timing and crossfade gain curve tests.
tests/quality.test.ts  # Quality truth tests for lossless, lossy, mislabeled and unknown.
tests/e2e/library.spec.ts  # Playwright import, play, dedupe, restore flow and 1440/375 screenshots.
```

## 14. Data storage, migration and privacy
The library index lives in IndexedDB through src/lib/library.ts, saved after every import batch, edit or playlist change. Backup exports one JSON file with schemaVersion, checksum and counts; restore verifies both before replacing anything and keeps the prior index under a backup key. Audio bytes stay in the user folder; the database stores paths and fingerprints, not copies of the audio. Vault notes are written only to a user-chosen local folder.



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

Reference role composition (section 16 composition inputs):
- colour: Daniel Cottier: Stained glass window: palette anchors #5D4221 / #22120C
- colour: Apple Music web page: palette anchors #FFFFFF / #5C5C5C / #7B2D8E / #242424
- type: Daniel Cottier: Stained glass window: object label uses a plain grotesque or serif; the artwork itself sets the tone
- type: Apple Music web page: -apple-system display at 34px with -apple-system body at 14px
- layout: Daniel Cottier: Stained glass window: single centred object or scene with quiet margins
- layout: Apple Music web page: Clean editorial music page with album cards and play button
- material: Daniel Cottier: Stained glass window: Leaded glass
- material: Apple Music web page: flat web surfaces, 8px corners, 36px buttons
- motion: Daniel Cottier: Stained glass window: none; real photograph, not filtered; none
- motion: Apple Music web page: none measured beyond the page styles; none
- mechanics: Daniel Cottier: Stained glass window: framed plate with caption below — single centred object or scene with quiet margins
- mechanics: Apple Music web page: Album cards, play button, charts, nav rail — Clean editorial music page with album cards and play button
- role weights: real:met:cottier-stained-glass-window=1, real:legacy:apple-music=1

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
11. **MCP token exposure**: The MCP token is never logged, never placed in a URL and never rendered; MCP is off by default and local-only. Test: Prompt, console log capture and DOM contain no token value.
12. **Corrupted backup file**: Restore validates schemaVersion and checksum before replacing the index and keeps the previous index as a backup. Test: Bad checksum shows a plain error and leaves the index unchanged.
13. **Single-user label**: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
14. **Local store limit**: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

## 19. Acceptance tests
- [a1] Importing a folder adds tracks with measured metadata and a per-field provenance record. Command: `npm test` Expected: tests/fingerprint.test.ts passes and every imported track has FieldProvenance for title, artist and quality.
- [a2] Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. Command: `npm test` Expected: Dedupe test: same title + different bytes = 2 tracks; same fingerprint twice = 1 track, 2 sources, 0 duplicates.
- [a3] A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Command: `npm test` Expected: tests/quality.test.ts passes for lossless, lossy, mislabeled and unknown fixtures.
- [a4] Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track. Command: `npm test` Expected: tests/player.test.ts asserts nextStartSample and cos/sin gain values within 1e-6.
- [a5] Play, pause, seek, next and volume change work with keyboard only; audio starts only after a user action. Command: `npm run test:e2e` Expected: Playwright keyboard script reaches playing state and no AudioContext is created before the first click or key.
- [a6] Queue order and unsaved position survive a reload. Command: `npm run test:e2e` Expected: Reload restores the same QueueSnapshot index and order.
- [a7] Lyrics show embedded or sidecar lines and never invent lyrics. Command: `npm test` Expected: lyrics-sync test parses .lrc timestamps and returns no lines for a track without lyrics.
- [a8] Vault export writes Markdown notes locally; MCP stays off by default, read-only and token-gated. Command: `npm test` Expected: MCP rejects writes and requests without the token; token never appears in logs or DOM.
- [a9] Backup then restore round-trips the index; a corrupt backup leaves the index unchanged. Command: `npm test` Expected: Round trip equal; bad checksum returns a plain error and keeps prior data.
- [a10] Screenshots at 1440 and 375 show the library grid, mini-player and player without overlap or sideways scroll. Command: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.

## 20. Build slices
- **Checkpoint 1, core library**: Import files, fingerprint dedupe, library list, track detail and provenance. Files: src/lib/fingerprint.ts, src/lib/probe.ts, src/lib/import.ts, src/lib/quality.ts, src/screens/Library.tsx, src/screens/Import.tsx, src/screens/Track.tsx. Detail: Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing. Verify: `npm test && npm run build`. Expected: Exit 0; fingerprint, dedupe and quality tests pass.
- **Checkpoint 2, playback engine**: Web Audio player with gapless scheduling, crossfade ramp, queue snapshot, mini-player and playlists. Files: src/lib/player.ts, src/lib/queue.ts, src/screens/Player.tsx, src/screens/Queue.tsx, src/screens/Playlists.tsx. Detail: Gapless and crossfade unit math passes; queue and position survive reload. Verify: `npm test && npm run test:e2e`. Expected: Exit 0; player math tests and Playwright play/pause flow pass.
- **Checkpoint 3, metadata truth and lyrics**: Provenance review screen, quality truth badges, plain and synced lyrics, search and paging at scale. Files: src/lib/provenance.ts, src/lib/lyrics.ts, src/screens/Provenance.tsx, src/screens/Lyrics.tsx. Detail: Mislabeled lossless file shows lossy; 10,000-track search stays under 50 ms. Verify: `npm test`. Expected: Exit 0; provenance, lyrics and search tests pass.
- **Checkpoint 4, vault and audit**: Local vault Markdown export, optional off-by-default read-only MCP, backup/restore, accessibility and 1440/375 screenshots. Files: src/lib/vault.ts, src/lib/mcp.ts, src/screens/Vault.tsx, src/screens/Settings.tsx, tests/e2e/library.spec.ts. Detail: MCP write requests rejected; token never logged; corrupt backup keeps data; report named checks. Verify: `npm test && npm run build && npm run test:e2e`. Expected: All pass; screenshots in test-results/shots/ reviewed.

## 21. Risks, open questions, editable assumptions
Risks:
- File System Access permissions differ across browsers; Import falls back to an input picker where the API is missing.
- Gapless is exact only when sample rates match; mismatched albums use boundary mode and say so.
- Vault export needs a user-chosen folder; without one the export button explains how to pick a folder.
- MCP is local and read-only; more capability needs a separate reviewed design.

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
Decision nodes: 59. Non-echo inference nodes: 57. Assumptions: 0. Bans: 1.
- intent.music-library [intent] (explicit, high): Music library intent
- ban.filler [ban] (explicit, high): No filler ban
- ban.ads [ban] (explicit, high): User ban: ads
- sound.theme [requirement] (explicit, high): Catchy original theme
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
- system.vault-mcp [system] (domain-pack, music-library:vault-mcp, high): Vault and read-only MCP bridge
- algorithm.mcp-boundary [algorithm] (domain-pack, music-library:vault-mcp, high): MCP access rule
- system.backup-restore [system] (domain-pack, music-library:backup, high): Backup and restore
- constraint.no-fake-lossless [constraint] (domain-pack, music-library:quality-truth, high): No fake lossless claims
- constraint.local-first [constraint] (domain-pack, music-library:local-first, high): Local-first library
- constraint.timebox-scope [constraint] (domain-pack, music-library:scope, high): Timebox scope (one day)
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
