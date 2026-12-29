# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Galaxy Library

You are the builder of Galaxy Library: Galaxy Library: a local-first music library for people who own their audio files. It probes real file metadata, fingerprints every track for honest dedupe, tells the quality truth, plays gapless albums with sample-accurate scheduling and crossfades, and keeps every metadata claim traceable to its source.

Roles on this build: music library domain designer, frontend engineer, audio web engineer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a private galaxy music library for calm evenings
- Who is it for? Jatin and friends
- What are the main things it should do? Save albums, play tracks, search the library
- Look and feel: calm and warm
- Done means: Calm evenings with favourite music
- Never: No ads
- Skill: Beginner
- Time: one day
- What would you like the name to be? Galaxy Library (explicit name; title screen Galaxy Library logo; share title Galaxy Library; folder galaxy-library)
- Specifics transformed: 0 typed items; raw dump not echoed.

Inferred defaults, editable in readback:
1. Dedupe is by audio content fingerprint (SHA-256 of the first 1 MiB, last 1 MiB and byte length), never by title alone.
2. Quality claims come from measured header data: lossless only for measured lossless codec with bit depth 16 or more, lossy with measured codec and bitrate, otherwise unknown with a reason.
3. Gapless album playback schedules on one AudioContext timeline; crossfade uses an equal-power curve clamped to half the shorter track.
4. The library index lives locally in IndexedDB; audio bytes stay in the user folder; vault export and the read-only MCP endpoint are off by default.

Editable assumptions, labeled with provenance, never presented as user intent:

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: Music owners have folders of files, not a trustworthy library. Titles collide, tags lie, "lossless" is often a file extension instead of a fact, gapless albums get gaps, and no one can tell where a metadata value came from.

Users: Primary: The person who asked, as owner of a personal audio collection, plus anyone who shares this device. Secondary: Friends or household members who open the same library on this device, and local agents that read the library through the optional read-only MCP endpoint.

Goal: Add your files once, see a clean library where duplicates are judged by audio content, play albums without gaps, and trust every quality and metadata claim because its source is shown.

Success: Done means the measurable checks below pass: Importing a folder adds tracks with measured metadata and a per-field provenance record. Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track.

Anti-vision: fake lossless claims from file extensions; dedupe by title alone; invented lyrics or invented metadata; copied brand or visual identity from any music product; write access through MCP; ads

Journeys:
- first-import: Open Import -> Choose a folder of audio files -> See added, merged, skipped and failed counts -> Open Library and play the first track. Failure path: Unreadable files are listed with a plain reason and the rest of the batch still imports.
- repeat-import: Import the same folder again -> See added 0 and merged or skipped counts -> Library count stays the same. Failure path: A fingerprint collision with different file bytes is impossible by SHA-256; a partial batch resumes without duplicates.
- album-listen: Open an album -> Play track one with gapless mode on -> Queue shows the exact sample boundary -> Turn crossfade to 4 seconds and hear the equal-power ramp -> Reload and see the queue restored. Failure path: Mixed sample rates fall back to boundary mode with a visible note, never false gapless.
- vault-agent: Enable the local MCP endpoint -> Agent lists albums and playlists read-only -> Export a listening note to the vault folder. Failure path: Without the token MCP returns 401; write requests return 405 and change nothing.

Requirements:
- Library (primary action: Play a track or open an album.)
- Import (primary action: Choose files and start the import.)
- Track detail (primary action: Play the track, edit tags or open the source file location.)
- Now playing (primary action: Play, pause, seek, skip or change volume.)
- Queue (primary action: Reorder, remove or jump to an item.)
- Playlists (primary action: Create a playlist or add a track to one.)
- Provenance (primary action: Inspect one track or filter all tracks with missing or conflicting tags.)
- Lyrics (primary action: Toggle lyrics and follow the current line.)
- Vault and MCP (primary action: Enable the read-only MCP endpoint or export notes.)
- Settings (primary action: Change a setting or back up the library index.)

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
- Never: write access through MCP

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Browser static site: Node 22 LTS for tooling, no backend
- app shell and static build: React 19 + TypeScript 5 strict + Vite 6. Why: Static build that runs on any static host and in a local folder with no backend. Licence: MIT. Rejected: Next.js server rendering, Electron-only desktop shell. Revisit trigger: Revisit if multi-device sync is requested.
- state store: Zustand 5. Why: Small typed store with slices for library, player, import and UI; no boilerplate. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- persistence: IndexedDB through a typed wrapper (idb-keyval pattern). Why: Stores the large library index and settings offline; survives reloads and never blocks the UI thread. Licence: MIT. Rejected: localStorage as the main library store, remote database. Revisit trigger: Revisit when a sync backend exists.
- playback, gapless scheduling and crossfade: Web Audio API (AudioContext, AudioBufferSourceNode, GainNode). Why: Sample-accurate scheduling is required for gapless albums and equal-power crossfades; one audio API only. Licence: W3C web standard. Rejected: HTMLAudioElement only, Howler.js, Tone.js. Revisit trigger: Revisit only if streaming from a remote URL becomes a core requirement.
- read tags, codec, sample rate, bit depth and embedded pictures: music-metadata (MIT) for container and tag probing. Why: Pure TypeScript parser that reads FLAC, ALAC, WAV, AIFF, MP3, AAC, OGG and Opus headers in the browser; no server probe. Licence: MIT. Rejected: custom binary parsers per format, server-side ffprobe. Revisit trigger: None for version one.
- tests: Vitest + Playwright. Why: Unit tests for fingerprint, dedupe, quality truth, gapless and crossfade math; browser tests for import, play and 1440/375 screenshots. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: Tokens stay explicit and small; the look comes from the style pack, not a UI kit. Licence: MIT. Rejected: Tailwind default, component UI kit. Revisit trigger: None for version one.
- Rejected as a default: No backend or server-side metadata probe in version one; No HTMLAudioElement-only player: gapless needs Web Audio scheduling; No Howler.js or Tone.js; No component UI kit for the visual identity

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
11. MCP token exposure: The MCP token is never logged, never placed in a URL and never rendered; MCP is off by default and local-only. Test: Prompt, console log capture and DOM contain no token value.
12. Corrupted backup file: Restore validates schemaVersion and checksum before replacing the index and keeps the previous index as a backup. Test: Bad checksum shows a plain error and leaves the index unchanged.
13. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
14. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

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
9. Vault and MCP: Export listening notes as Markdown into the local vault folder and expose a read-only MCP endpoint for agents. Primary action: Enable the read-only MCP endpoint or export notes. Behaviour: MCP is read-only, local-only and off by default. The token stays in local storage and is never printed to logs or the UI. States: empty, loading, error, success.
10. Settings: Audio output, crossfade seconds, gapless mode, scan folders, backup and restore the library database. Primary action: Change a setting or back up the library index. Behaviour: Backup writes one JSON index file; restore validates schemaVersion before replacing anything. States: empty, loading, error, success.
- Library store: Own the canonical library index: tracks keyed by fingerprint, albums, playlists, queue snapshot and settings. Every write goes through one typed repository.
- Import and fingerprint dedupe: Probe each file, compute its content fingerprint, then add, merge or skip. Duplicate identity is the fingerprint, never the title alone.
- Playback engine: Decode and play one track at a time through Web Audio, schedule the next track for gapless albums and apply crossfade ramps when crossfade is above zero.
- Metadata and provenance: Record for every field where its value came from (embedded tag, file name, folder, user edit, unknown) and keep conflicting values so the user can choose.
- Quality truth: Decode the container header and report the real codec, sample rate, bit depth and bitrate. Lossless is claimed only when the measured format is lossless; otherwise lossy or unknown.
- Lyrics reader: Read embedded lyrics or a sidecar .lrc file, parse timestamps when present and expose plain or synced lines. Never generate or invent lyrics.
- Vault and read-only MCP bridge: Write Markdown listening notes into a local vault folder and serve a local read-only MCP resource listing tracks, albums and playlists. Off by default, token-gated, no writes through MCP.
- Backup and restore: Export the index as one JSON file with schemaVersion and checksum; validate before replacing and keep a backup of the prior index.
- track-fingerprint: Identity is the content fingerprint, never the title. Hash the first 1 MiB, the last 1 MiB and the byte length with SHA-256 (Web Crypto subtle.digest). Two files with the same fingerprint are the same recording; the same title with a different fingerprint is a different recording and stays separate. Formula: fingerprint = sha256(first 1 MiB || last 1 MiB || byteLength) where byteLength <= 2 MiB means hash the whole file once
- import-dedupe: For each probed file: existing fingerprint match merges the new file as an extra SourceFile on that track (no duplicate row); no match adds a new track. Failed probe records an ImportBatch error and never blocks the rest of the batch. Re-running the same import adds nothing. Formula: if index.byFingerprint.has(fp) then mergeSource(track, file) else addTrack(probe(file)); idempotent because the fingerprint key is unique
- quality-truth: Claim lossless only when the measured codec is in {flac, alac, wav, aiff} and bit depth is at least 16 and the header probe succeeded. Claim lossy with the measured codec and bitrate for lossy codecs. If the header is missing, unreadable or contradicts the extension, claim unknown and show the reason. Never upgrade a claim from the file extension or a tag. Formula: lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16; lossy = probeOk && !lossless && codec in [mp3, aac, ogg, opus]; else unknown
- gapless-plan: Gapless album mode schedules the next track on the same AudioContext timeline at the exact sample offset of the current track end, including encoder delay and padding read from the header (or zero when absent). No silence is inserted and no timer-based start is used. Formula: nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding; schedule all sources at context time = nextStartSample / sampleRate
- crossfade-gain: When crossfade seconds C is above 0 and below the shorter track duration, start the next track C seconds before the current one ends and ramp equal-power gains: out = cos(t * pi / 2), in = sin(t * pi / 2) for t from 0 to 1. C = 0 means gapless boundary and no ramp. Clamp C to min(C, 0.5 * min(durationA, durationB)). Formula: C_eff = min(C, 0.5 * min(durA, durB)); t = (elapsed - (durA - C_eff)) / C_eff; outGain = cos(t * pi / 2); inGain = sin(t * pi / 2)
- search-rank: Case-insensitive diacritic-folded search over title, artist, album and playlist name. Exact prefix matches rank first, then word prefix, then substring; ties break by artist then album then track number then id. Formula: score = 3 if prefix(title) else 2 if wordPrefix else 1 if substring else 0; sort by score desc, artist asc, album asc, trackNumber asc, id asc
- lyrics-sync: Parse [mm:ss.xx] timestamps from sidecar .lrc files into sorted LyricLine entries; show the line whose start time is at or before the current position. Untimed lyrics show as plain text with no highlight. Formula: currentLine = last line where line.startMs <= positionMs, else -1
- 10 screens on one shell, 8 systems, 10 entities, 7 exact algorithms, local index only. Later: accounts, cloud sync, streaming, native apps.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Apple Music web page. Composed from Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles real:met:cottier-stained-glass-window role base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits: Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks: accent [user-edit]; colour-ground: #101820 [user-edit]; colour-surface: #18242E [user-edit]; colour-ink: #F4EFE6 [user-edit]; colour-soft: #C8D3DC [user-edit]; colour-accent: #E0A23C [user-edit]; colour-line: #3B4A5C [user-edit]; color-template: "Evening Glass" [custom]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Closest canonical starting suggestion only: Stained Glass Glow. Not one canonical aesthetic.
Style pack: default-clean style pack (labelled default; no explicit style pack matched, following your picks).
Palette tokens, exact hex: --ground: #101820 (ground (custom hex)), --surface: #18242E (surface (custom hex)), --ink: #F4EFE6 (ink (custom hex)), --soft: #C8D3DC (soft (custom hex)), --accent: #E0A23C (accent (custom hex)), --line: #3B4A5C (line (custom hex)).
Palette provenance (explicit or style-pack): ground #101820 [explicit; Evening Glass (Yours): ground #101820]; surface #18242E [explicit; Evening Glass (Yours): surface #18242E]; ink #F4EFE6 [explicit; Evening Glass (Yours): ink #F4EFE6]; soft #C8D3DC [explicit; Evening Glass (Yours): soft #C8D3DC]; accent #E0A23C [explicit; Evening Glass (Yours): accent #E0A23C]; line #3B4A5C [explicit; Evening Glass (Yours): line #3B4A5C].
Palette studio: Evening Glass (Yours) (mode custom; harmony none; limited off; locked roles accent stayed exact; Contrast already passes; no colour changed. Locked roles (accent) stayed exact.)
Contrast pairs, verified:
- ink on ground 15.62:1: Body text on the page ground; target 4.5:1 or better.
- ink on surface 13.78:1: Body text on panels; target 4.5:1 or better.
- soft on surface 10.38:1: Secondary text; target 4.5:1 or better.
- accent on ground 8.01:1: Accent labels and focus ring; large or icon weight below 4.5:1.
Typography, named fonts with licences:
- Display: Space Grotesk (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.
Layout:
- Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail.
- single: structure: single; max-width: 640px; margin-inline: auto; vertical rhythm 32px; cost: low
Rendering and material:
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Aesthetic selection: Stained Glass Glow (aesthetics:museum-wall) — Gallery white, thin captions and generous object space let the work speak first.
- Custom composition (section 16): origin reference-led via reference-led + hand-edited; weighted influences: Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles: real:met:cottier-stained-glass-window role base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values: software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits: Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks: accent [user-edit]; colour-ground: #101820 [user-edit]; colour-surface: #18242E [user-edit]; colour-ink: #F4EFE6 [user-edit]; colour-soft: #C8D3DC [user-edit]; colour-accent: #E0A23C [user-edit]; colour-line: #3B4A5C [user-edit]; color-template: "Evening Glass" [custom]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Rejected choices: Deezer web page, Painted Trade Card, Tactile press. Stained Glass Glow is a closest starting point only; style traits only, colours and other parts stay as chosen. Nearest canonical packs are suggestions only, not the project aesthetic.
- Custom material value: Paper Grain (materials:paper-grain) (not replaced by a preset).
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.
Effects:
- No decorative effect stack. One accent per screen. Focus ring visible on every control.
Motion:
- Snappy spring: 292ms cubic-bezier(0.34, 1.4, 0.64, 1) on transform, opacity; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.. A low-stiffness spring settles a moved card with one small overshoot.
- duration: 292ms
- easing: cubic-bezier(0.34, 1.4, 0.64, 1)
- distance: 12px
- stagger: 28ms
- trigger: click, toggle, confirm
- interruption: retarget from current scale without replaying from zero
- reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.
- property: transform, opacity
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No raster art required. Any icons use one family and one stroke weight.
References:
- No named references in the answers. No invented references.
Library selections (compiled, 4): Stained Glass Glow [aesthetics, locked; aesthetics:museum-wall]: Dark leading around saturated jewel panels; light one panel at a time.; Snappy spring [motion, locked; motion:gentle-spring]: Snappy spring at 80%: duration: 292ms; easing: cubic-bezier(0.34, 1.4, 0.64, 1); distance: 12px; stagger: 28ms; trigger: click, toggle, confirm; interruption: retarget from current scale without replaying from zero; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.; property: transform, opacity. Used for Card selection, toggle, save confirmation. Motion only: type, layout, material and colours stay as chosen. Banned: Never on scroll; never on more than one card at a time..; Single Task Column [layouts, locked; layouts:single-task]: One centred column holds a single task with one primary action and no side rail.; Paper Grain [materials, selected; materials:paper-grain]: Warm uncoated paper with fine random grain and soft deckled edge shading..
Reference selections (compiled, 2): Daniel Cottier: Stained glass window [role base; public-domain; exportable; real:met:cottier-stained-glass-window]; Apple Music web page [role base; commercial-screenshot; inspiration only; real:legacy:apple-music].
Reference composition fields (section 16):
- colour: Daniel Cottier: Stained glass window: palette anchors #5D4221 / #22120C | Apple Music web page: palette anchors #FFFFFF / #5C5C5C / #7B2D8E / #242424
- type: Daniel Cottier: Stained glass window: object label uses a plain grotesque or serif; the artwork itself sets the tone | Apple Music web page: -apple-system display at 34px with -apple-system body at 14px
- layout: Daniel Cottier: Stained glass window: single centred object or scene with quiet margins | Apple Music web page: Clean editorial music page with album cards and play button
- material: Daniel Cottier: Stained glass window: Leaded glass | Apple Music web page: flat web surfaces, 8px corners, 36px buttons
- motion: Daniel Cottier: Stained glass window: none; real photograph, not filtered; none | Apple Music web page: none measured beyond the page styles; none
- mechanics: Daniel Cottier: Stained glass window: framed plate with caption below — single centred object or scene with quiet margins | Apple Music web page: Album cards, play button, charts, nav rail — Clean editorial music page with album cards and play button
Reference role weights: real:met:cottier-stained-glass-window=1, real:legacy:apple-music=1; rejected: none.
Reference exact tokens: ink: #5D4221; line: #22120C; medium: Leaded glass; era: ca. 1877–80; tier: exportable; licence: CC0 1.0 (The Met Open Access, public domain); ground: #FFFFFF; soft: #5C5C5C; accent: #7B2D8E; line: #242424; medium: commercial web page screenshot; era: captured 2026-12-25; tier: inspiration only; licence: Screenshot of a public web page. Inspiration and trait picking only. Never exported..
Reference vision rule: Before coding, view every image in .vortex/references/ and state what you see in each. If vision is unavailable, stop and report vision unavailable; do not guess from names and use the token-only fallback in .vortex/REFERENCES.md.
Locked axes (3): aesthetics=Stained Glass Glow [aesthetics:museum-wall; replace; replace:locked-aesthetics]; motion=Snappy spring [motion:gentle-spring; replace; replace:locked-motion]; layouts=Single Task Column [layouts:single-task; replace; replace:locked-layout].
Custom composition (section 16): origin reference-led; weighted influences: Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles: real:met:cottier-stained-glass-window=base (mood/texture/composition/brushwork/type feel/material feel), real:legacy:apple-music=base (layout/navigation/density/components); custom values: software-main=Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main], aesthetic-world=Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led], style-traits=Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement], specific-choices=Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit], motion=Snappy spring at 80%. Motion only. [user-edit], imagery=Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit], palette-provenance=Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom], palette-locks=accent [user-edit], colour-ground=#101820 [user-edit], colour-surface=#18242E [user-edit], colour-ink=#F4EFE6 [user-edit], colour-soft=#C8D3DC [user-edit], colour-accent=#E0A23C [user-edit], colour-line=#3B4A5C [user-edit], color-template="Evening Glass" [custom], copyVoice=Warm and plain, like a friend [custom], sound-ban=coin-arcade [user-edit], reject=Painted Trade Card [user-edit], layout=Single Task Column (layouts:single-task) [locked] [user-edit], material=Paper Grain (materials:paper-grain) [library]; rejected choices: Deezer web page, Painted Trade Card, Tactile press; closest starting point is a suggestion only; not labelled as one canonical aesthetic; provenance: design-flow, path:recommended, software-main:apple-music:base, artistic-supplement:world:stained-glass-glow:base, reference:real:met:cottier-stained-glass-window:base, reference:real:legacy:apple-music:base, motion:snappy-spring:full, palette:template, template:Evening Glass.
Design bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards with no job. The default style is labelled as a default, never presented as the user say-so look.
Screenshot checks: Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable body text. Palette hex values in the screenshot match the tokens above.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- Track { id: string (uuid, stable), fingerprint: string (unique, sha-256 of first 1 MiB, last 1 MiB and byte length), title: string (required after fallback to file name), artist: string (default "Unknown artist"), album: string, albumArtist: string, trackNumber: integer?, durationMs: integer (measured, not guessed), codec: string (measured: flac, alac, wav, aiff, mp3, aac, ogg, opus or unknown), sampleRateHz: integer? (measured), bitDepth: integer? (measured; null when unknown), bitrateKbps: integer? (measured for lossy), qualityClaim: "lossless"|"lossy"|"unknown" (set only by the quality-truth rule), qualityReason: string (why the claim was made), sources: SourceFile[] (one entry per file that maps to this fingerprint) }. Relationships: has many SourceFile; belongs to Album; has many FieldProvenance.
- SourceFile { path: string (relative where possible), fileName: string, byteLength: integer (part of the fingerprint), fileLastModified: integer, addedAt: string (ISO date), missing: boolean (true when a rescan cannot find the file) }. Relationships: belongs to Track.
- FieldProvenance { trackId: string, field: string (title, artist, album, trackNumber, cover, lyrics, quality), value: string, source: "embedded-tag"|"file-name"|"folder-name"|"user-edit"|"unknown", alternatives: string[] (conflicting values kept for review) }. Relationships: belongs to Track.
- Album { id: string, title: string, artist: string, year: integer?, trackIds: string[] (ordered by disc and track number), coverRef: string? (embedded picture hash or none) }. Relationships: has many Track.
- Playlist { id: string, name: string (required, max 80 chars), itemIds: string[] (ordered Track ids), createdAt: string, updatedAt: string }. Relationships: has many Track through itemIds.
- QueueSnapshot { itemIds: string[] (ordered), currentIndex: integer (min 0), positionMs: integer (min 0), gaplessMode: boolean, crossfadeSeconds: number (0 to 12, step 0.5), savedAt: string }. Relationships: references Track.
- ImportBatch { id: string, startedAt: string, finishedAt: string?, added: integer, merged: integer, skipped: integer, failed: integer, errors: Array<{fileName, reason}> }. Relationships: creates Track and SourceFile records.
- VaultNote { trackId: string, vaultPath: string (relative Markdown path), exportedAt: string, contentHash: string }. Relationships: belongs to Track.
- AppSettings { schemaVersion: integer, volume: number (0 to 1), crossfadeSeconds: number (0 to 12), gaplessMode: boolean, vaultFolder: string?, mcpEnabled: boolean (off by default), mcpToken: string? (local only, never logged), reducedMotion: boolean, textScale: 100|125|150 }. Relationships: root settings record.
- MusicLibraryIndex { schemaVersion: integer, tracks: Track[], albums: Album[], playlists: Playlist[], queue: QueueSnapshot, imports: ImportBatch[], settings: AppSettings }. Relationships: single stored document, checksummed on backup.
State machines:
- import: states idle, probing, fingerprinting, saving, done, partial. Transitions: idle -> probing (files chosen); probing -> fingerprinting (header read); fingerprinting -> saving (fingerprint computed); saving -> done (batch finished); saving -> partial (some files failed).
- player: states idle, ready, playing, paused, crossfading, ended. Transitions: idle -> ready (queue has items); ready -> playing (user presses play); playing -> paused (pause); playing -> crossfading (entering crossfade window); crossfading -> playing (next track owns audio); playing -> ended (queue end).
Storage: The library index lives in IndexedDB through src/lib/library.ts, saved after every import batch, edit or playlist change. Backup exports one JSON file with schemaVersion, checksum and counts; restore verifies both before replacing anything and keeps the prior index under a backup key. Audio bytes stay in the user folder; the database stores paths and fingerprints, not copies of the audio. Vault notes are written only to a user-chosen local folder.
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
Commands, exact, with expected results:
- `npm install`: Installs pinned dependencies, exit 0.
- `npm run dev`: Serves the app locally with hot reload.
- `npm test`: Vitest passes fingerprint, dedupe, quality truth, gapless/crossfade math, lyrics parse, queue restore and backup round trip.
- `npm run build`: Produces dist/ static output, exit 0, bundle printed.
- `npm run preview`: Serves the production build for manual play with real audio files.
- `npm run test:e2e`: Playwright imports files, plays and pauses, dedupes a repeat import and writes 1440 and 375 screenshots.
Performance budget: First screen under 2 seconds on a mid-tier phone connection, library list renders 100 rows per page, search on 10,000 tracks under 50 ms, no layout shift when the mini-player appears, bundle under 400 KB gzipped.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- One focal point per screen; real file data only; no placeholder tracks, invented albums, fake track counts or fake audio stats.
- Quality badges must state the measured reason; no extension-based lossless badge.
- No copied logo, brand, palette or layout from any music product; the look comes from the style pack.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the library reads clearly in two seconds.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
- Hard ban ban.ads: Never include: ads.
Domain bans from the style pack:
- No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- No generic SaaS filler blocks, fake metrics or cards with no job.
- The default style is labelled as a default, never presented as the user say-so look.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, core library. Goal: Import files, fingerprint dedupe, library list, track detail and provenance. Files: src/lib/fingerprint.ts, src/lib/probe.ts, src/lib/import.ts, src/lib/quality.ts, src/screens/Library.tsx, src/screens/Import.tsx, src/screens/Track.tsx. Detail: Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing. Verify: `npm test && npm run build` Expected: Exit 0; fingerprint, dedupe and quality tests pass.
- Checkpoint 2, playback engine. Goal: Web Audio player with gapless scheduling, crossfade ramp, queue snapshot, mini-player and playlists. Files: src/lib/player.ts, src/lib/queue.ts, src/screens/Player.tsx, src/screens/Queue.tsx, src/screens/Playlists.tsx. Detail: Gapless and crossfade unit math passes; queue and position survive reload. Verify: `npm test && npm run test:e2e` Expected: Exit 0; player math tests and Playwright play/pause flow pass.
- Checkpoint 3, metadata truth and lyrics. Goal: Provenance review screen, quality truth badges, plain and synced lyrics, search and paging at scale. Files: src/lib/provenance.ts, src/lib/lyrics.ts, src/screens/Provenance.tsx, src/screens/Lyrics.tsx. Detail: Mislabeled lossless file shows lossy; 10,000-track search stays under 50 ms. Verify: `npm test` Expected: Exit 0; provenance, lyrics and search tests pass.
- Checkpoint 4, vault and audit. Goal: Local vault Markdown export, optional off-by-default read-only MCP, backup/restore, accessibility and 1440/375 screenshots. Files: src/lib/vault.ts, src/lib/mcp.ts, src/screens/Vault.tsx, src/screens/Settings.tsx, tests/e2e/library.spec.ts. Detail: MCP write requests rejected; token never logged; corrupt backup keeps data; report named checks. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass; screenshots in test-results/shots/ reviewed.

# 8. SCALING AND CONCURRENCY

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

# ACCEPTANCE TEST AND REPORT

- [a1] Importing a folder adds tracks with measured metadata and a per-field provenance record. Verify: `npm test` Expected: tests/fingerprint.test.ts passes and every imported track has FieldProvenance for title, artist and quality.
- [a2] Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources. Verify: `npm test` Expected: Dedupe test: same title + different bytes = 2 tracks; same fingerprint twice = 1 track, 2 sources, 0 duplicates.
- [a3] A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason. Verify: `npm test` Expected: tests/quality.test.ts passes for lossless, lossy, mislabeled and unknown fixtures.
- [a4] Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track. Verify: `npm test` Expected: tests/player.test.ts asserts nextStartSample and cos/sin gain values within 1e-6.
- [a5] Play, pause, seek, next and volume change work with keyboard only; audio starts only after a user action. Verify: `npm run test:e2e` Expected: Playwright keyboard script reaches playing state and no AudioContext is created before the first click or key.
- [a6] Queue order and unsaved position survive a reload. Verify: `npm run test:e2e` Expected: Reload restores the same QueueSnapshot index and order.
- [a7] Lyrics show embedded or sidecar lines and never invent lyrics. Verify: `npm test` Expected: lyrics-sync test parses .lrc timestamps and returns no lines for a track without lyrics.
- [a8] Vault export writes Markdown notes locally; MCP stays off by default, read-only and token-gated. Verify: `npm test` Expected: MCP rejects writes and requests without the token; token never appears in logs or DOM.
- [a9] Backup then restore round-trips the index; a corrupt backup leaves the index unchanged. Verify: `npm test` Expected: Round trip equal; bad checksum returns a plain error and keeps prior data.
- [a10] Screenshots at 1440 and 375 show the library grid, mini-player and player without overlap or sideways scroll. Verify: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.
End-to-end journey: the owner imports a folder with two files that share a title and one fake .flac that is really MP3; the library shows two tracks, the fake file is marked lossy with the reason, and a second import adds nothing. The owner plays an album in gapless mode and then with a 4 second crossfade, reloads and sees the same queue, opens provenance for an untagged track, exports to the vault folder, and a local agent lists albums read-only through MCP while write requests are rejected. A corrupt backup leaves the library index unchanged.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
