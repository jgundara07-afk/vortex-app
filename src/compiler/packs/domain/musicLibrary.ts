// music-library domain pack, version 1. Galaxy's shape, built from domain knowledge only:
// no Galaxy palette, brand, logo or visual identity is included here.
// Covers library identity, import and dedupe by fingerprint, playback and gapless/crossfade
// math, metadata provenance, quality truth, lyrics, vault and read-only MCP bridge.
import type {
  AcceptanceSpec,
  ArchitectureGraph,
  CheckpointSpec,
  CommandSpec,
  DecisionNode,
  EdgeCaseSpec,
  EntitySpec,
  FileSpec,
  JourneySpec,
  ScreenSpec,
  StackChoice,
  SystemSpec,
} from '../../types.ts';
import { evidenceFor, node, titleCase, type NodeDraft, type PackContext } from './common.ts';

export const PACK_ID = 'music-library';
export const PACK_VERSION = 1;

const STATES = ['empty', 'loading', 'error', 'success'];

export function musicScreens(): ScreenSpec[] {
  return [
    { id: 'library', name: 'Library', purpose: 'Browse every track, album and artist with a fast search box, sort menu and cover grid that stays readable with thousands of tracks.', primaryAction: 'Play a track or open an album.', states: STATES, behavior: 'Search filters as you type with a 120ms debounce; the list uses paging of 100 rows; no full-library render.' },
    { id: 'import', name: 'Import', purpose: 'Add folders or files, show a live import report with added, deduped, skipped and failed counts.', primaryAction: 'Choose files and start the import.', states: STATES, behavior: 'Import runs in batches of 25 files. A duplicate file merges into the existing track and adds its source; a duplicate title with a different fingerprint stays a separate track.' },
    { id: 'track', name: 'Track detail', purpose: 'Show one track with every metadata field, its quality truth badge, its provenance list and every file that maps to it.', primaryAction: 'Play the track, edit tags or open the source file location.', states: STATES, behavior: 'Quality badge says lossless, lossy or unknown with the measured reason. Unknown is never shown as lossless.' },
    { id: 'player', name: 'Now playing', purpose: 'Mini-player and full player with cover, title, artist, scrub bar, queue preview, gapless indicator and crossfade control.', primaryAction: 'Play, pause, seek, skip or change volume.', states: STATES, behavior: 'The mini-player stays visible across every screen. Audio starts only after a user action.' },
    { id: 'queue', name: 'Queue', purpose: 'Show what plays next, reorder items and toggle gapless album mode or crossfade seconds.', primaryAction: 'Reorder, remove or jump to an item.', states: STATES, behavior: 'Reordering is saved with the queue snapshot so a reload restores the same order.' },
    { id: 'playlists', name: 'Playlists', purpose: 'Create, rename and order playlists; add tracks from the library or the queue.', primaryAction: 'Create a playlist or add a track to one.', states: STATES, behavior: 'Playlist order is explicit; deleting a playlist never deletes tracks.' },
    { id: 'provenance', name: 'Provenance', purpose: 'List where each metadata field and quality claim came from: embedded tag, file name, folder name, user edit or unknown.', primaryAction: 'Inspect one track or filter all tracks with missing or conflicting tags.', states: STATES, behavior: 'Conflicts between embedded tags and file names show both values and keep the embedded value as primary.' },
    { id: 'lyrics', name: 'Lyrics', purpose: 'Show embedded plain lyrics or a sidecar .lrc file synced line by line when timestamps exist.', primaryAction: 'Toggle lyrics and follow the current line.', states: STATES, behavior: 'No invented lyrics. When no lyrics exist, show a plain "No lyrics in this file" state.' },
    { id: 'vault', name: 'Vault and MCP', purpose: 'Export listening notes as Markdown into the local vault folder and expose a read-only MCP endpoint for agents.', primaryAction: 'Enable the read-only MCP endpoint or export notes.', states: STATES, behavior: 'MCP is read-only, local-only and off by default. The token stays in local storage and is never printed to logs or the UI.' },
    { id: 'settings', name: 'Settings', purpose: 'Audio output, crossfade seconds, gapless mode, scan folders, backup and restore the library database.', primaryAction: 'Change a setting or back up the library index.', states: STATES, behavior: 'Backup writes one JSON index file; restore validates schemaVersion before replacing anything.' },
  ];
}

export function musicSystems(): SystemSpec[] {
  return [
    { id: 'library-store', name: 'Library store', responsibility: 'Own the canonical library index: tracks keyed by fingerprint, albums, playlists, queue snapshot and settings. Every write goes through one typed repository.', inputs: ['import batches', 'user edits'], outputs: ['library index', 'change events'] },
    { id: 'import-dedupe', name: 'Import and fingerprint dedupe', responsibility: 'Probe each file, compute its content fingerprint, then add, merge or skip. Duplicate identity is the fingerprint, never the title alone.', inputs: ['File objects', 'existing fingerprints'], outputs: ['ImportReport', 'Track records'] },
    { id: 'playback', name: 'Playback engine', responsibility: 'Decode and play one track at a time through Web Audio, schedule the next track for gapless albums and apply crossfade ramps when crossfade is above zero.', inputs: ['queue', 'AudioContext', 'settings'], outputs: ['audio output', 'playback state events'] },
    { id: 'metadata-provenance', name: 'Metadata and provenance', responsibility: 'Record for every field where its value came from (embedded tag, file name, folder, user edit, unknown) and keep conflicting values so the user can choose.', inputs: ['probed tags', 'file path', 'user edits'], outputs: ['field provenance records'] },
    { id: 'quality-truth', name: 'Quality truth', responsibility: 'Decode the container header and report the real codec, sample rate, bit depth and bitrate. Lossless is claimed only when the measured format is lossless; otherwise lossy or unknown.', inputs: ['decoded header fields'], outputs: ['QualityClaim with reason'] },
    { id: 'lyrics', name: 'Lyrics reader', responsibility: 'Read embedded lyrics or a sidecar .lrc file, parse timestamps when present and expose plain or synced lines. Never generate or invent lyrics.', inputs: ['tags', 'sidecar .lrc'], outputs: ['LyricLine[]'] },
    { id: 'vault-mcp', name: 'Vault and read-only MCP bridge', responsibility: 'Write Markdown listening notes into a local vault folder and serve a local read-only MCP resource listing tracks, albums and playlists. Off by default, token-gated, no writes through MCP.', inputs: ['library index', 'vault path', 'MCP request'], outputs: ['Markdown notes', 'MCP read responses'] },
    { id: 'backup-restore', name: 'Backup and restore', responsibility: 'Export the index as one JSON file with schemaVersion and checksum; validate before replacing and keep a backup of the prior index.', inputs: ['library index', 'backup file'], outputs: ['backup file', 'validated index'] },
  ];
}

export function musicEntities(): EntitySpec[] {
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  return [
    { name: 'Track', fields: [f('id', 'string', 'uuid, stable'), f('fingerprint', 'string', 'unique, sha-256 of first 1 MiB, last 1 MiB and byte length'), f('title', 'string', 'required after fallback to file name'), f('artist', 'string', 'default "Unknown artist"'), f('album', 'string'), f('albumArtist', 'string'), f('trackNumber', 'integer?'), f('durationMs', 'integer', 'measured, not guessed'), f('codec', 'string', 'measured: flac, alac, wav, aiff, mp3, aac, ogg, opus or unknown'), f('sampleRateHz', 'integer?', 'measured'), f('bitDepth', 'integer?', 'measured; null when unknown'), f('bitrateKbps', 'integer?', 'measured for lossy'), f('qualityClaim', '"lossless"|"lossy"|"unknown"', 'set only by the quality-truth rule'), f('qualityReason', 'string', 'why the claim was made'), f('sources', 'SourceFile[]', 'one entry per file that maps to this fingerprint')], relationships: ['has many SourceFile', 'belongs to Album', 'has many FieldProvenance'] },
    { name: 'SourceFile', fields: [f('path', 'string', 'relative where possible'), f('fileName', 'string'), f('byteLength', 'integer', 'part of the fingerprint'), f('fileLastModified', 'integer'), f('addedAt', 'string', 'ISO date'), f('missing', 'boolean', 'true when a rescan cannot find the file')], relationships: ['belongs to Track'] },
    { name: 'FieldProvenance', fields: [f('trackId', 'string'), f('field', 'string', 'title, artist, album, trackNumber, cover, lyrics, quality'), f('value', 'string'), f('source', '"embedded-tag"|"file-name"|"folder-name"|"user-edit"|"unknown"'), f('alternatives', 'string[]', 'conflicting values kept for review')], relationships: ['belongs to Track'] },
    { name: 'Album', fields: [f('id', 'string'), f('title', 'string'), f('artist', 'string'), f('year', 'integer?'), f('trackIds', 'string[]', 'ordered by disc and track number'), f('coverRef', 'string?', 'embedded picture hash or none')], relationships: ['has many Track'] },
    { name: 'Playlist', fields: [f('id', 'string'), f('name', 'string', 'required, max 80 chars'), f('itemIds', 'string[]', 'ordered Track ids'), f('createdAt', 'string'), f('updatedAt', 'string')], relationships: ['has many Track through itemIds'] },
    { name: 'QueueSnapshot', fields: [f('itemIds', 'string[]', 'ordered'), f('currentIndex', 'integer', 'min 0'), f('positionMs', 'integer', 'min 0'), f('gaplessMode', 'boolean'), f('crossfadeSeconds', 'number', '0 to 12, step 0.5'), f('savedAt', 'string')], relationships: ['references Track'] },
    { name: 'ImportBatch', fields: [f('id', 'string'), f('startedAt', 'string'), f('finishedAt', 'string?'), f('added', 'integer'), f('merged', 'integer'), f('skipped', 'integer'), f('failed', 'integer'), f('errors', 'Array<{fileName, reason}>')], relationships: ['creates Track and SourceFile records'] },
    { name: 'VaultNote', fields: [f('trackId', 'string'), f('vaultPath', 'string', 'relative Markdown path'), f('exportedAt', 'string'), f('contentHash', 'string')], relationships: ['belongs to Track'] },
    { name: 'AppSettings', fields: [f('schemaVersion', 'integer'), f('volume', 'number', '0 to 1'), f('crossfadeSeconds', 'number', '0 to 12'), f('gaplessMode', 'boolean'), f('vaultFolder', 'string?'), f('mcpEnabled', 'boolean', 'off by default'), f('mcpToken', 'string?', 'local only, never logged'), f('reducedMotion', 'boolean'), f('textScale', '100|125|150')], relationships: ['root settings record'] },
    { name: 'MusicLibraryIndex', fields: [f('schemaVersion', 'integer'), f('tracks', 'Track[]'), f('albums', 'Album[]'), f('playlists', 'Playlist[]'), f('queue', 'QueueSnapshot'), f('imports', 'ImportBatch[]'), f('settings', 'AppSettings')], relationships: ['single stored document, checksummed on backup'] },
  ];
}

export function musicAlgorithms(): ArchitectureGraph['algorithms'] {
  return [
    { id: 'track-fingerprint', rule: 'Identity is the content fingerprint, never the title. Hash the first 1 MiB, the last 1 MiB and the byte length with SHA-256 (Web Crypto subtle.digest). Two files with the same fingerprint are the same recording; the same title with a different fingerprint is a different recording and stays separate.', formula: 'fingerprint = sha256(first 1 MiB || last 1 MiB || byteLength) where byteLength <= 2 MiB means hash the whole file once' },
    { id: 'import-dedupe', rule: 'For each probed file: existing fingerprint match merges the new file as an extra SourceFile on that track (no duplicate row); no match adds a new track. Failed probe records an ImportBatch error and never blocks the rest of the batch. Re-running the same import adds nothing.', formula: 'if index.byFingerprint.has(fp) then mergeSource(track, file) else addTrack(probe(file)); idempotent because the fingerprint key is unique' },
    { id: 'quality-truth', rule: 'Claim lossless only when the measured codec is in {flac, alac, wav, aiff} and bit depth is at least 16 and the header probe succeeded. Claim lossy with the measured codec and bitrate for lossy codecs. If the header is missing, unreadable or contradicts the extension, claim unknown and show the reason. Never upgrade a claim from the file extension or a tag.', formula: 'lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16; lossy = probeOk && !lossless && codec in [mp3, aac, ogg, opus]; else unknown' },
    { id: 'gapless-plan', rule: 'Gapless album mode schedules the next track on the same AudioContext timeline at the exact sample offset of the current track end, including encoder delay and padding read from the header (or zero when absent). No silence is inserted and no timer-based start is used.', formula: 'nextStartSample = currentStartSample + trackSamples - encoderDelay - encoderPadding; schedule all sources at context time = nextStartSample / sampleRate' },
    { id: 'crossfade-gain', rule: 'When crossfade seconds C is above 0 and below the shorter track duration, start the next track C seconds before the current one ends and ramp equal-power gains: out = cos(t * pi / 2), in = sin(t * pi / 2) for t from 0 to 1. C = 0 means gapless boundary and no ramp. Clamp C to min(C, 0.5 * min(durationA, durationB)).', formula: 'C_eff = min(C, 0.5 * min(durA, durB)); t = (elapsed - (durA - C_eff)) / C_eff; outGain = cos(t * pi / 2); inGain = sin(t * pi / 2)' },
    { id: 'search-rank', rule: 'Case-insensitive diacritic-folded search over title, artist, album and playlist name. Exact prefix matches rank first, then word prefix, then substring; ties break by artist then album then track number then id.', formula: 'score = 3 if prefix(title) else 2 if wordPrefix else 1 if substring else 0; sort by score desc, artist asc, album asc, trackNumber asc, id asc' },
    { id: 'lyrics-sync', rule: 'Parse [mm:ss.xx] timestamps from sidecar .lrc files into sorted LyricLine entries; show the line whose start time is at or before the current position. Untimed lyrics show as plain text with no highlight.', formula: 'currentLine = last line where line.startMs <= positionMs, else -1' },
  ];
}

export function musicScreensAndScope(ctx: PackContext, idea: string): { architecture: ArchitectureGraph; draftNodes: DecisionNode[] } {
  const text = `${idea} ${ctx.answers.map((a) => a.text).join(' ')}`.toLowerCase();
  const vaultOrMcp = /\b(vault|obsidian|notes|mcp|agent|claude|codex)\b/.test(text);
  // Desktop/local-backend branch: only when the brief itself names a desktop shell and a
  // local server or SQLite store. The default browser path below stays untouched for the
  // existing fixtures. This keeps an explicit platform want above the pack default.
  const explicitDesktop = /\b(tauri|electron|desktop shell|windows desktop|windows app)\b/i.test(text) && /\b(sqlite|node(?:\.js)?\s*(?:24|server|backend|runtime)|local (?:api|backend|server)|bundled node|node:sqlite)\b/i.test(text);
  const baseScreens = musicScreens();
  const screens: ScreenSpec[] = explicitDesktop
    ? baseScreens.map((screen) => {
        if (screen.id === 'vault') return { ...screen, purpose: 'Export listening notes as Markdown into the local vault folder and run the local MCP server over stdio and 127.0.0.1 HTTP with a bearer token.', primaryAction: 'Enable the local MCP endpoint, toggle write or playback tools, or export notes.', behavior: 'MCP read tools work with the token by default; write tools need Allow write tools and playback tools need Allow playback control. Every call is audited. The token is masked, rotated from Settings and never logged or rendered.' };
        if (screen.id === 'settings') return { ...screen, purpose: 'Audio output and 10-band EQ, crossfade seconds, ReplayGain, library folders, AI and MCP panel, backup export and library move.', primaryAction: 'Change a setting, rotate the MCP token or export the JSON catalog.' };
        return screen;
      })
    : baseScreens;
  const baseSystems = musicSystems();
  const systems: SystemSpec[] = explicitDesktop
    ? baseSystems.map((sys) => {
        if (sys.id === 'playback') return { ...sys, responsibility: 'Play through Web Audio with a 10-band equalizer, presets, equal-power crossfade, ReplayGain and gapless scheduling; OS media keys go through the Media Session API. Session and settings live in SQLite.' };
        if (sys.id === 'vault-mcp') return { ...sys, name: 'Vault and local MCP bridge', responsibility: 'Generate Markdown notes from SQLite into a local vault folder with guarded two-way sync. Run a local MCP server over stdio and 127.0.0.1 HTTP with a bearer token: read tools by default, separate write and playback toggles, audit log for every call, token masked by default.' };
        if (sys.id === 'lyrics') return { ...sys, responsibility: 'Read embedded lyrics, a sidecar .lrc file or LRCLIB synced lyrics when online; parse timestamps and expose plain or synced lines. Never generate or invent lyrics.' };
        if (sys.id === 'metadata-provenance') return { ...sys, responsibility: 'Record for every field where its value came from (embedded tag, filename, MusicBrainz, Cover Art Archive, LRCLIB, user edit or unknown) and keep conflicting values so the user can review them.' };
        return sys;
      })
    : baseSystems;
  const f = (name: string, type: string, ...rules: string[]) => ({ name, type, rules });
  const desktopEntities: EntitySpec[] = [
    { name: 'Track', fields: [f('id', 'string', 'primary key in tracks'), f('file_path', 'string'), f('file_hash', 'string', 'full-file SHA-256 content hash'), f('source_hash', 'string', 'indexed, duplicate key'), f('format', 'string'), f('bitrate', 'integer'), f('sample_rate', 'integer'), f('duration_ms', 'integer'), f('title', 'string'), f('artist_id', 'string'), f('album_id', 'string'), f('liked', 'boolean'), f('replaygain_source', 'string?'), f('lyrics_offset_ms', 'integer', 'default 0'), f('chromaprint_fingerprint', 'string?'), f('enrichment_status', 'string')], relationships: ['stored in tracks; belongs to Artist and Album; has many Play, MetadataProvenance and QualityAudit rows'] },
    { name: 'Artist', fields: [f('id', 'string', 'primary key in artists'), f('name', 'string'), f('sort_name', 'string?')], relationships: ['stored in artists; has many Track'] },
    { name: 'Album', fields: [f('id', 'string', 'primary key in albums'), f('title', 'string'), f('artist_id', 'string'), f('year', 'integer?'), f('cover_path', 'string?')], relationships: ['stored in albums; has many Track'] },
    { name: 'Playlist', fields: [f('id', 'string', 'primary key in playlists'), f('name', 'string'), f('created_at', 'string'), f('updated_at', 'string')], relationships: ['stored in playlists; has many Track through PlaylistTrack'] },
    { name: 'PlaylistTrack', fields: [f('id', 'string', 'primary key in playlist_tracks'), f('playlist_id', 'string'), f('track_id', 'string'), f('position', 'integer', 'unique per playlist')], relationships: ['stored in playlist_tracks; belongs to Playlist and Track'] },
    { name: 'Play', fields: [f('id', 'string', 'primary key in plays'), f('track_id', 'string'), f('started_at', 'string'), f('counted', 'boolean', 'only counted plays reach stats')], relationships: ['stored in plays; belongs to Track'] },
    { name: 'Import', fields: [f('id', 'string', 'primary key in imports'), f('source_path', 'string'), f('started_at', 'string'), f('finished_at', 'string?'), f('status', 'string', 'interrupted after crash'), f('added', 'integer'), f('merged', 'integer'), f('skipped', 'integer'), f('failed', 'integer')], relationships: ['stored in imports; creates Track rows'] },
    { name: 'MetadataProvenance', fields: [f('track_id', 'string', 'indexed with field'), f('field', 'string'), f('value', 'string'), f('source', 'string'), f('model', 'string?'), f('fixture', 'boolean', 'default 0')], relationships: ['stored in metadata_provenance; belongs to Track; every edit is traceable'] },
    { name: 'MetadataReview', fields: [f('id', 'string', 'primary key in metadata_reviews'), f('status', 'string'), f('track_id', 'string'), f('proposed_value', 'string?')], relationships: ['stored in metadata_reviews; resolves to Track'] },
    { name: 'MetadataUndo', fields: [f('id', 'string', 'primary key in metadata_undo'), f('batch_id', 'string'), f('track_id', 'string'), f('prior_value', 'string')], relationships: ['stored in metadata_undo; undo restores prior metadata'] },
    { name: 'EnrichmentJob', fields: [f('id', 'string', 'primary key in enrichment_jobs'), f('track_id', 'string'), f('status', 'string'), f('created_at', 'string')], relationships: ['stored in enrichment_jobs; belongs to Track'] },
    { name: 'ResearchSource', fields: [f('id', 'string', 'primary key in research_sources'), f('track_id', 'string'), f('url', 'string'), f('retrieved_at', 'string')], relationships: ['stored in research_sources; keeps retrieval time'] },
    { name: 'McpAudit', fields: [f('id', 'integer', 'primary key in mcp_audit'), f('at', 'string'), f('tool', 'string?'), f('allowed', 'boolean?')], relationships: ['stored in mcp_audit; written for allowed and denied MCP calls'] },
    { name: 'PlayerSession', fields: [f('id', 'string', 'primary key in player_session'), f('queue', 'string', 'JSON queue'), f('position', 'integer', 'min 0')], relationships: ['stored in player_session; one current session'] },
    { name: 'Settings', fields: [f('key', 'string', 'primary key in settings'), f('value', 'string', 'JSON value')], relationships: ['stored in settings; single local row set'] },
    { name: 'EqPreset', fields: [f('id', 'string', 'primary key in eq_presets'), f('name', 'string'), f('bands', 'string', 'JSON 10-band gain array')], relationships: ['stored in eq_presets'] },
    { name: 'QualityAudit', fields: [f('id', 'string', 'primary key in quality_audit'), f('track_id', 'string'), f('verdict', 'string'), f('created_at', 'string')], relationships: ['stored in quality_audit; belongs to Track'] },
    { name: 'VaultSyncHash', fields: [f('id', 'string', 'primary key in vault_sync_hashes'), f('vault_path', 'string'), f('exported_hash', 'string')], relationships: ['stored in vault_sync_hashes; detects external edits'] },
  ];
  const baseEntities = musicEntities();
  const entities: EntitySpec[] = explicitDesktop ? desktopEntities : baseEntities;
  const baseAlgorithms = musicAlgorithms();
  const algorithms = explicitDesktop
    ? baseAlgorithms.map((algorithm) => algorithm.id === 'track-fingerprint'
      ? { ...algorithm, rule: 'Identity is the content fingerprint, never the title. Hash the whole file with SHA-256 (node:crypto createHash) and compare file_hash / source_hash. Two files with the same hash merge as sources of one track; the same title with a different hash stays a separate track.', formula: 'file_hash = sha256(entire file bytes); source_hash indexes the source path and content hash' }
      : algorithm)
    : baseAlgorithms;
  const short = Boolean(ctx.shortTimebox);
  const displayName = ctx.workingTitle || titleCase(idea.split(/\s+/).slice(0, 4).join(' '));

  const desktopStackChoices: StackChoice[] = [
    { name: 'React 19 + TypeScript 5 + Vite 7', job: 'UI shell and static build', why: 'The repo UI is React 19 and TypeScript strict built with Vite; dist/ is served by the local Node API and bundled into the desktop app.', licence: 'MIT', rejected: ['Next.js server rendering'], revisit: 'Revisit only if a hosted web build becomes a goal.' },
    { name: 'Tauri 2 shell (Rust)', job: 'Windows desktop window and installer', why: 'The real repo uses a Tauri 2 shell, not Electron: it starts the bundled Node runtime, opens the app at 127.0.0.1 and builds a per-user NSIS installer.', licence: 'MIT / Apache-2.0', rejected: ['Electron shell (the real repo uses Tauri 2)'], revisit: 'Revisit only if a Tauri capability blocks a core feature.' },
    { name: 'Node.js 24 local API + built-in node:sqlite', job: 'local HTTP API, SQLite store and static UI host', why: 'The repo runs a local Node 24 server (server/index.mjs) and keeps the library in SQLite through server/db.mjs with versioned migrations up to schema v9.', licence: 'MIT', rejected: ['IndexedDB as the primary library store', 'remote database'], revisit: 'None for the local single-user app.' },
    { name: 'Zustand 5 + TanStack React Query 5', job: 'UI state and server-state cache', why: 'The repo already uses Zustand for player and UI state and React Query for API data; localStorage is only a rebuildable cache.', licence: 'MIT', rejected: ['Redux Toolkit'], revisit: 'None for version one.' },
    { name: 'Web Audio API 10-band EQ + Media Session API', job: 'playback, EQ, crossfade, ReplayGain, gapless and OS media keys', why: 'The player uses Web Audio (src/lib/audioEngine.ts, src/lib/crossfade.ts) for the 10-band EQ, equal-power crossfade, ReplayGain and gapless scheduling, and Media Session for OS media keys.', licence: 'W3C web standard', rejected: ['HTMLAudioElement only', 'Howler.js', 'Tone.js'], revisit: 'Revisit only if a native audio engine is required.' },
    { name: 'MusicBrainz + LRCLIB + local ffmpeg/ffprobe/yt-dlp tools', job: 'metadata enrichment, lyrics and permitted link import', why: 'The repo enriches metadata from MusicBrainz and Cover Art Archive and synced lyrics from LRCLIB; bundled ffmpeg, ffprobe and yt-dlp handle permitted YouTube links with a permanent lossy source ceiling.', licence: 'MIT / service terms', rejected: ['general web scraping', 'unlicensed audio downloads'], revisit: 'Revisit only when a new official source is approved.' },
    { name: 'node:test + Vitest + Playwright', job: 'tests', why: 'The repo runs backend node:test suites, Vitest unit tests and a Playwright headless end-to-end script.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
  ];
  const desktopCommands: CommandSpec[] = [
    { command: 'npm ci', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm test', expected: 'Backend node:test suites and Vitest unit tests pass.' },
    { command: 'npm run build', expected: 'tsc -b && vite build writes dist/, exit 0.' },
    { command: 'npm run prepare:runtime', expected: 'Assembles runtime/ with Node, server, dist/ and local tools.' },
    { command: 'npm run tauri:build', expected: 'Builds the Tauri 2 shell and per-user NSIS installer; unsigned, so SmartScreen warns.' },
    { command: 'node server/doctor.mjs', expected: 'Prints environment and library checks with plain fixes.' },
  ];
  const desktopFiles: FileSpec[] = [
    { path: 'index.html', responsibility: 'Vite entry document.' },
    { path: 'package.json', responsibility: 'Pinned versions and scripts: dev, test, build, preview, test:e2e, prepare:runtime, tauri:build.' },
    { path: 'vite.config.ts', responsibility: 'Vite React and Tailwind build.' },
    { path: 'src/main.tsx', responsibility: 'React root.' },
    { path: 'src/App.tsx', responsibility: 'Router and app shell with persistent player bar.' },
    { path: 'src/pages/LibraryPage.tsx', responsibility: 'Library screen with filter chips, sort and virtualized rows.' },
    { path: 'src/pages/AddMusicPage.tsx', responsibility: 'Local import and permitted YouTube link import screen.' },
    { path: 'src/pages/ReviewPage.tsx', responsibility: 'Metadata review queue and batch editor.' },
    { path: 'src/pages/NowPlayingPage.tsx', responsibility: 'Full Now Playing screen with seek, shuffle, repeat and queue.' },
    { path: 'src/pages/SettingsPage.tsx', responsibility: 'Library locations, favorites, AI and MCP panel, backup export.' },
    { path: 'src/components/PlayerBar.tsx', responsibility: 'Pinned mini-player and playback controls.' },
    { path: 'src/components/EqPanel.tsx', responsibility: '10-band equalizer presets and live curve.' },
    { path: 'src/lib/playerStore.ts', responsibility: 'Zustand player store: queue, crossfade, equalizer, ReplayGain and Media Session.' },
    { path: 'src/lib/audioEngine.ts', responsibility: 'Web Audio graph: slot gain, preamp, 10 EQ bands and limiter.' },
    { path: 'src/lib/crossfade.ts', responsibility: 'Equal-power crossfade gain math and clamp.' },
    { path: 'src/lib/pwa.ts', responsibility: 'Rebuildable cached library preview for the mobile PWA; no streaming or sync.' },
    { path: 'server/index.mjs', responsibility: 'Local Node HTTP API and static UI host.' },
    { path: 'server/db.mjs', responsibility: 'SQLite store with versioned migrations through v9 and WAL mode.' },
    { path: 'server/importer.mjs', responsibility: 'Managed-folder import, SHA-256 dedupe and staging pipeline.' },
    { path: 'server/metadata.mjs', responsibility: 'Tag probe, metadata editing and confidence score.' },
    { path: 'server/musicbrainz.mjs', responsibility: 'MusicBrainz lookup with offline switch and rate limit.' },
    { path: 'server/lyrics.mjs', responsibility: 'Embedded, sidecar .lrc and LRCLIB lyrics lookup.' },
    { path: 'server/mcp.mjs', responsibility: 'Local MCP server with bearer token, permission toggles and audit log.' },
    { path: 'server/mcp-stdio.mjs', responsibility: 'Stdio MCP entry for local clients.' },
    { path: 'src-tauri/src/main.rs', responsibility: 'Tauri 2 shell: starts bundled Node runtime, opens window, stops child tree on exit.' },
    { path: 'src-tauri/tauri.conf.json', responsibility: 'Tauri 2 app config and NSIS bundle settings.' },
    { path: 'tests/import.test.mjs', responsibility: 'Import pipeline and dedupe tests.' },
    { path: 'tests/player.test.mjs', responsibility: 'Playback, EQ and session tests.' },
    { path: 'tests/mcp-research-tools.test.mjs', responsibility: 'MCP schema, dry-run, audit and permission tests.' },
    { path: 'src/lib/crossfade.test.ts', responsibility: 'Equal-power crossfade unit tests.' },
  ];

  const browserStackChoices: StackChoice[] = [
    { name: 'React 19 + TypeScript 5 strict + Vite 6', job: 'app shell and static build', why: 'Static build that runs on any static host and in a local folder with no backend.', licence: 'MIT', rejected: ['Next.js server rendering', 'Electron-only desktop shell'], revisit: 'Revisit if multi-device sync is requested.' },
    { name: 'Zustand 5', job: 'state store', why: 'Small typed store with slices for library, player, import and UI; no boilerplate.', licence: 'MIT', rejected: ['Redux Toolkit'], revisit: 'None for version one.' },
    { name: 'IndexedDB through a typed wrapper (idb-keyval pattern)', job: 'persistence', why: 'Stores the large library index and settings offline; survives reloads and never blocks the UI thread.', licence: 'MIT', rejected: ['localStorage as the main library store', 'remote database'], revisit: 'Revisit when a sync backend exists.' },
    { name: 'Web Audio API (AudioContext, AudioBufferSourceNode, GainNode)', job: 'playback, gapless scheduling and crossfade', why: 'Sample-accurate scheduling is required for gapless albums and equal-power crossfades; one audio API only.', licence: 'W3C web standard', rejected: ['HTMLAudioElement only', 'Howler.js', 'Tone.js'], revisit: 'Revisit only if streaming from a remote URL becomes a core requirement.' },
    { name: 'music-metadata (MIT) for container and tag probing', job: 'read tags, codec, sample rate, bit depth and embedded pictures', why: 'Pure TypeScript parser that reads FLAC, ALAC, WAV, AIFF, MP3, AAC, OGG and Opus headers in the browser; no server probe.', licence: 'MIT', rejected: ['custom binary parsers per format', 'server-side ffprobe'], revisit: 'None for version one.' },
    { name: 'Vitest + Playwright', job: 'tests', why: 'Unit tests for fingerprint, dedupe, quality truth, gapless and crossfade math; browser tests for import, play and 1440/375 screenshots.', licence: 'MIT', rejected: ['Jest', 'Cypress'], revisit: 'None for version one.' },
    { name: 'CSS variables and plain CSS modules', job: 'styling', why: 'Tokens stay explicit and small; the look comes from the style pack, not a UI kit.', licence: 'MIT', rejected: ['Tailwind default', 'component UI kit'], revisit: 'None for version one.' },
  ];

  const stackChoices = explicitDesktop ? desktopStackChoices : browserStackChoices;
  const browserCommands = [
    { command: 'npm install', expected: 'Installs pinned dependencies, exit 0.' },
    { command: 'npm run dev', expected: 'Serves the app locally with hot reload.' },
    { command: 'npm test', expected: 'Vitest passes fingerprint, dedupe, quality truth, gapless/crossfade math, lyrics parse, queue restore and backup round trip.' },
    { command: 'npm run build', expected: 'Produces dist/ static output, exit 0, bundle printed.' },
    { command: 'npm run preview', expected: 'Serves the production build for manual play with real audio files.' },
    { command: 'npm run test:e2e', expected: 'Playwright imports files, plays and pauses, dedupes a repeat import and writes 1440 and 375 screenshots.' },
  ];

  const commands = explicitDesktop ? desktopCommands : browserCommands;
  const browserFiles: FileSpec[] = [
    { path: 'index.html', responsibility: 'Static entry document.' },
    { path: 'package.json', responsibility: 'Pinned versions and scripts: dev, test, build, preview, test:e2e.' },
    { path: 'vite.config.ts', responsibility: 'Static build and React plugin.' },
    { path: 'src/main.tsx', responsibility: 'React root.' },
    { path: 'src/App.tsx', responsibility: 'One shell with persistent mini-player and screen switching.' },
    { path: 'src/styles/tokens.css', responsibility: 'Colour, type, spacing, radius and motion tokens from the style pack.' },
    { path: 'src/styles/app.css', responsibility: 'Shared layout, components and responsive rules.' },
    { path: 'src/store/libraryStore.ts', responsibility: 'Zustand store: library, player, import and UI slices.' },
    { path: 'src/lib/library.ts', responsibility: 'Library repository, schemaVersion migration, backup and restore.' },
    { path: 'src/lib/fingerprint.ts', responsibility: 'SHA-256 content fingerprint over first 1 MiB, last 1 MiB and byte length.' },
    { path: 'src/lib/probe.ts', responsibility: 'music-metadata probe wrapper; returns measured codec, rate, depth, tags and pictures.' },
    { path: 'src/lib/import.ts', responsibility: 'Batch import with merge/add/skip counts and error records.' },
    { path: 'src/lib/quality.ts', responsibility: 'Quality truth rule: lossless, lossy or unknown with reason.' },
    { path: 'src/lib/provenance.ts', responsibility: 'Per-field provenance records and conflict alternatives.' },
    { path: 'src/lib/player.ts', responsibility: 'Web Audio player: gapless scheduler and equal-power crossfade ramp.' },
    { path: 'src/lib/queue.ts', responsibility: 'Queue snapshot, reorder and restore.' },
    { path: 'src/lib/lyrics.ts', responsibility: 'Plain and .lrc timestamp parser.' },
    { path: 'src/lib/vault.ts', responsibility: 'Markdown note export into the local vault folder.' },
    { path: 'src/lib/mcp.ts', responsibility: 'Optional local read-only MCP resource server, off by default.' },
    { path: 'src/screens/Library.tsx', responsibility: 'Library screen.' },
    { path: 'src/screens/Import.tsx', responsibility: 'Import screen.' },
    { path: 'src/screens/Track.tsx', responsibility: 'Track detail screen.' },
    { path: 'src/screens/Player.tsx', responsibility: 'Now playing screen and shared mini-player.' },
    { path: 'src/screens/Queue.tsx', responsibility: 'Queue screen.' },
    { path: 'src/screens/Playlists.tsx', responsibility: 'Playlists screen.' },
    { path: 'src/screens/Provenance.tsx', responsibility: 'Provenance and quality screen.' },
    { path: 'src/screens/Lyrics.tsx', responsibility: 'Lyrics screen.' },
    { path: 'src/screens/Vault.tsx', responsibility: 'Vault and MCP screen.' },
    { path: 'src/screens/Settings.tsx', responsibility: 'Settings and backup screen.' },
    { path: 'tests/fingerprint.test.ts', responsibility: 'Fingerprint and dedupe tests, including same title different content.' },
    { path: 'tests/player.test.ts', responsibility: 'Gapless schedule timing and crossfade gain curve tests.' },
    { path: 'tests/quality.test.ts', responsibility: 'Quality truth tests for lossless, lossy, mislabeled and unknown.' },
    { path: 'tests/e2e/library.spec.ts', responsibility: 'Playwright import, play, dedupe, restore flow and 1440/375 screenshots.' },
  ];

  const files: FileSpec[] = explicitDesktop ? desktopFiles : browserFiles;
  const baseEdgeCases: EdgeCaseSpec[] = [
    { id: 'same-title-different-audio', title: 'Same title, different recording', detail: 'Two files called "Intro" with different audio have different fingerprints, so both stay as separate tracks. Title alone never dedupes.', test: 'Two files with equal title and different bytes produce two Track records.' },
    { id: 'same-audio-two-paths', title: 'Same audio in two folders', detail: 'Equal fingerprints merge into one Track with two SourceFile entries; the library count stays one and both paths are listed.', test: 'Importing the same bytes from two paths gives added 1 then merged 1, tracks length 1.' },
    { id: 'mislabeled-lossless', title: 'Lossless extension, lossy content', detail: 'A .flac file whose header is MP3 is reported as lossy with codec mp3 and bitrate, never as lossless. Unknown headers report unknown, never a guess.', test: 'qualityTruth returns lossy for a fake .flac with MP3 header.' },
    { id: 'unknown-header', title: 'Unreadable header', detail: 'Probe failure records a plain per-file error, skips the file and keeps importing the batch.', test: 'Zero-byte file lands in failed count with reason and does not stop the batch.' },
    { id: 'missing-tags', title: 'Missing metadata', detail: 'Title falls back to file name, artist to "Unknown artist"; provenance marks both as file-name or unknown, never invented.', test: 'Untagged file gets file-name provenance for title and unknown for artist.' },
    { id: 'missing-file-rescan', title: 'File moved or deleted', detail: 'A rescan marks a SourceFile missing but never deletes the Track or its provenance; the user can relink or remove it.', test: 'Rescan after deleting one of two sources keeps the Track and flags one source missing.' },
    { id: 'crossfade-longer-than-track', title: 'Crossfade longer than half the shorter track', detail: 'Crossfade clamps to half the shorter track duration so tracks never both end in silence or overlap past the boundary.', test: 'crossfadeSeconds 12 on two 6 second tracks clamps to 3 seconds.' },
    { id: 'gapless-mismatched-rates', title: 'Gapless tracks with different sample rates', detail: 'Different sample rates cannot share one exact sample timeline; the player adds a 0 ms resample boundary instead of false gapless and marks the boundary in the queue.', test: 'Mixed 44.1 kHz and 48 kHz album uses boundary mode and shows the boundary note.' },
    { id: 'interrupted-import', title: 'Import interrupted mid-batch', detail: 'Committed batches stay saved; the interrupted batch shows its partial counts and can be resumed without duplicating (fingerprint idempotence).', test: 'Stopping after 25 of 50 files then resuming adds exactly the remaining 25.' },
    { id: 'huge-library', title: 'Very large library', detail: 'Library list renders 100 rows per page and search runs against an index; 10,000 tracks stay usable with no full re-render.', test: 'Search on 10,000 synthetic records returns under 50 ms in the unit test.' },
    { id: 'mcp-token-leak', title: 'MCP token exposure', detail: 'The MCP token is never logged, never placed in a URL and never rendered; MCP is off by default and local-only.', test: 'Prompt, console log capture and DOM contain no token value.' },
    { id: 'corrupt-backup', title: 'Corrupted backup file', detail: 'Restore validates schemaVersion and checksum before replacing the index and keeps the previous index as a backup.', test: 'Bad checksum shows a plain error and leaves the index unchanged.' },
  ];
  const desktopEdgeCases: EdgeCaseSpec[] = [
    { id: 'desktop-missing-runtime', title: 'Desktop shell cannot find its bundled runtime', detail: 'The Tauri shell starts runtime/node/node.exe and waits for GALAXY_READY <port>; if runtime/ is missing or Node exits, the shell shows a plain error and stops.', test: 'Missing runtime folder shows a clear startup error and leaves the library untouched.' },
    { id: 'mcp-permission-toggle', title: 'MCP write or playback tool without its toggle', detail: 'Read tools work by default; write tools need Allow write tools and playback tools need Allow playback control. A denied call writes nothing, returns a plain error, and lands in the audit log.', test: 'Calling enrich_track with writes off is rejected; audit row exists; no database row changes.' },
    { id: 'sqlite-lock', title: 'SQLite database locked by a second process', detail: 'The server sets a 5000 ms busy timeout; if the lock does not clear it shows a plain recoverable error and never corrupts or half-writes the database.', test: 'A second writer holding a write transaction gets a clear retry message after the timeout.' },
  ];
  const edgeCases: EdgeCaseSpec[] = (explicitDesktop ? [...baseEdgeCases, ...desktopEdgeCases] : baseEdgeCases).map((edge) => explicitDesktop && edge.id === 'mcp-token-leak'
    ? { ...edge, detail: 'The MCP bearer token is masked by default, never logged, never placed in a URL and never rendered. Write and playback tools need their explicit toggles; the server binds localhost only.', test: 'Prompt, console log capture and DOM contain no token value; a write tool call with writes disabled is rejected and audited.' }
    : edge);

  const baseAcceptance: AcceptanceSpec[] = [
    { id: 'a1', check: 'Importing a folder adds tracks with measured metadata and a per-field provenance record.', command: 'npm test', expected: 'tests/fingerprint.test.ts passes and every imported track has FieldProvenance for title, artist and quality.', automated: true, nodes: ['system.import-dedupe', 'system.metadata-provenance'] },
    { id: 'a2', check: 'Two files with the same title but different bytes stay two tracks; the same bytes imported twice merge into one track with two sources.', command: 'npm test', expected: 'Dedupe test: same title + different bytes = 2 tracks; same fingerprint twice = 1 track, 2 sources, 0 duplicates.', automated: true, nodes: ['algorithm.track-fingerprint', 'algorithm.import-dedupe'] },
    { id: 'a3', check: 'A lossless extension with lossy content is never shown as lossless; unreadable headers show unknown with a reason.', command: 'npm test', expected: 'tests/quality.test.ts passes for lossless, lossy, mislabeled and unknown fixtures.', automated: true, nodes: ['algorithm.quality-truth', 'system.quality-truth'] },
    { id: 'a4', check: 'Gapless album mode schedules the next track at the exact sample boundary, and crossfade uses an equal-power curve clamped to half the shorter track.', command: 'npm test', expected: 'tests/player.test.ts asserts nextStartSample and cos/sin gain values within 1e-6.', automated: true, nodes: ['algorithm.gapless-plan', 'algorithm.crossfade-gain', 'system.playback'] },
    { id: 'a5', check: 'Play, pause, seek, next and volume change work with keyboard only; audio starts only after a user action.', command: 'npm run test:e2e', expected: 'Playwright keyboard script reaches playing state and no AudioContext is created before the first click or key.', automated: true, nodes: ['screen.player'] },
    { id: 'a6', check: 'Queue order and unsaved position survive a reload.', command: 'npm run test:e2e', expected: 'Reload restores the same QueueSnapshot index and order.', automated: true, nodes: ['system.library-store', 'entity.queue-snapshot'] },
    { id: 'a7', check: 'Lyrics show embedded or sidecar lines and never invent lyrics.', command: 'npm test', expected: 'lyrics-sync test parses .lrc timestamps and returns no lines for a track without lyrics.', automated: true, nodes: ['algorithm.lyrics-sync', 'system.lyrics'] },
    { id: 'a8', check: 'Vault export writes Markdown notes locally; MCP stays off by default, read-only and token-gated.', command: 'npm test', expected: 'MCP rejects writes and requests without the token; token never appears in logs or DOM.', automated: true, nodes: ['system.vault-mcp', 'edge.mcp-token-leak'] },
    { id: 'a9', check: 'Backup then restore round-trips the index; a corrupt backup leaves the index unchanged.', command: 'npm test', expected: 'Round trip equal; bad checksum returns a plain error and keeps prior data.', automated: true, nodes: ['system.backup-restore'] },
    { id: 'a10', check: 'Screenshots at 1440 and 375 show the library grid, mini-player and player without overlap or sideways scroll.', command: 'npm run test:e2e', expected: 'Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.', automated: true, nodes: ['design.layout'] },
  ];

  const acceptance: AcceptanceSpec[] = explicitDesktop
    ? baseAcceptance.map((item) => item.id === 'a8'
      ? { ...item, check: 'Vault export writes Markdown notes locally; MCP read tools work with a bearer token by default, write and playback tools require their toggles, and every call lands in the audit log.', expected: 'MCP rejects missing tokens and disabled write/playback tools; token never appears in logs or the DOM; audit row is written for allowed and denied calls.', nodes: ['system.vault-mcp', 'edge.mcp-token-leak', 'edge.mcp-permission-toggle'] }
      : item)
    : baseAcceptance;

  const browserCheckpoints: CheckpointSpec[] = short
    ? [
        { id: 'cp1', name: 'Checkpoint 1, core library', goal: 'Import files, fingerprint dedupe, library list and track detail with provenance and quality truth.', files: ['src/lib/fingerprint.ts', 'src/lib/probe.ts', 'src/lib/import.ts', 'src/lib/quality.ts', 'src/screens/Library.tsx', 'src/screens/Track.tsx'], detail: 'One batch import works; two files with equal titles stay separate; repeat import adds nothing.', verify: 'npm test && npm run build', expected: 'Exit 0; fingerprint, dedupe and quality tests pass.' },
        { id: 'cp2', name: 'Checkpoint 2, player and queue', goal: 'Web Audio playback, gapless scheduling, crossfade math, mini-player, queue restore and playlists.', files: ['src/lib/player.ts', 'src/lib/queue.ts', 'src/screens/Player.tsx', 'src/screens/Queue.tsx', 'src/screens/Playlists.tsx'], detail: 'Gapless and crossfade unit math passes; queue survives reload.', verify: 'npm test && npm run test:e2e', expected: 'Exit 0; player math tests and Playwright play/pause flow pass.' },
        { id: 'cp3', name: 'Checkpoint 3, vault, lyrics and audit', goal: 'Lyrics, optional vault export, off-by-default read-only MCP, backup/restore, 1440 and 375 screenshots.', files: ['src/lib/lyrics.ts', 'src/lib/vault.ts', 'src/lib/mcp.ts', 'src/screens/Settings.tsx'], detail: 'MCP write requests rejected; token never logged; corrupt backup keeps data.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass; screenshots reviewed.' },
      ]
    : [
        { id: 'cp1', name: 'Checkpoint 1, core library', goal: 'Import files, fingerprint dedupe, library list, track detail and provenance.', files: ['src/lib/fingerprint.ts', 'src/lib/probe.ts', 'src/lib/import.ts', 'src/lib/quality.ts', 'src/screens/Library.tsx', 'src/screens/Import.tsx', 'src/screens/Track.tsx'], detail: 'Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing.', verify: 'npm test && npm run build', expected: 'Exit 0; fingerprint, dedupe and quality tests pass.' },
        { id: 'cp2', name: 'Checkpoint 2, playback engine', goal: 'Web Audio player with gapless scheduling, crossfade ramp, queue snapshot, mini-player and playlists.', files: ['src/lib/player.ts', 'src/lib/queue.ts', 'src/screens/Player.tsx', 'src/screens/Queue.tsx', 'src/screens/Playlists.tsx'], detail: 'Gapless and crossfade unit math passes; queue and position survive reload.', verify: 'npm test && npm run test:e2e', expected: 'Exit 0; player math tests and Playwright play/pause flow pass.' },
        { id: 'cp3', name: 'Checkpoint 3, metadata truth and lyrics', goal: 'Provenance review screen, quality truth badges, plain and synced lyrics, search and paging at scale.', files: ['src/lib/provenance.ts', 'src/lib/lyrics.ts', 'src/screens/Provenance.tsx', 'src/screens/Lyrics.tsx'], detail: 'Mislabeled lossless file shows lossy; 10,000-track search stays under 50 ms.', verify: 'npm test', expected: 'Exit 0; provenance, lyrics and search tests pass.' },
        { id: 'cp4', name: 'Checkpoint 4, vault and audit', goal: 'Local vault Markdown export, optional off-by-default read-only MCP, backup/restore, accessibility and 1440/375 screenshots.', files: ['src/lib/vault.ts', 'src/lib/mcp.ts', 'src/screens/Vault.tsx', 'src/screens/Settings.tsx', 'tests/e2e/library.spec.ts'], detail: 'MCP write requests rejected; token never logged; corrupt backup keeps data; report named checks.', verify: 'npm test && npm run build && npm run test:e2e', expected: 'All pass; screenshots in test-results/shots/ reviewed.' },
      ];
  const desktopCheckpoints: CheckpointSpec[] = [
    { id: 'cp1', name: 'Checkpoint 1, local desktop library', goal: 'Import files into the managed folder with SHA-256 dedupe and a SQLite schema v9 store; Library shows the rows.', files: ['server/index.mjs', 'server/db.mjs', 'server/importer.mjs', 'src/pages/LibraryPage.tsx'], detail: 'Import a mixed folder; same-title different bytes stay separate; repeat import adds nothing; interrupted import is marked interrupted on restart.', verify: 'npm test && npm run build', expected: 'Exit 0; import and SQLite tests pass; dist/ builds.' },
    { id: 'cp2', name: 'Checkpoint 2, Player V2 and MCP boundary', goal: 'Web Audio 10-band EQ, equal-power crossfade, ReplayGain, gapless and Media Session; local MCP read tools, toggles and audit.', files: ['src/lib/playerStore.ts', 'src/lib/audioEngine.ts', 'src/lib/crossfade.ts', 'src/components/EqPanel.tsx', 'server/mcp.mjs'], detail: 'Crossfade math passes; write tool without toggle is rejected and audited; token is masked.', verify: 'npm test', expected: 'Exit 0; player, crossfade and MCP permission tests pass.' },
    { id: 'cp3', name: 'Checkpoint 3, metadata, lyrics and Windows shell', goal: 'MusicBrainz and LRCLIB provenance, synced lyrics, Tauri 2 shell runtime start and doctor output.', files: ['server/metadata.mjs', 'server/musicbrainz.mjs', 'server/lyrics.mjs', 'src-tauri/src/main.rs', 'src-tauri/tauri.conf.json'], detail: 'Metadata provenance is recorded; offline switch disables MusicBrainz; shell runtime handshake works where compiled.', verify: 'npm test && npm run prepare:runtime && npm run tauri:build', expected: 'Tests pass; runtime/ assembles; Windows compile and installer proof stays pending until run on Windows.' },
  ];
  const checkpoints: CheckpointSpec[] = explicitDesktop ? desktopCheckpoints : browserCheckpoints;

  const baseJourneys: JourneySpec[] = [
    { id: 'first-import', steps: ['Open Import', 'Choose a folder of audio files', 'See added, merged, skipped and failed counts', 'Open Library and play the first track'], failure: 'Unreadable files are listed with a plain reason and the rest of the batch still imports.' },
    { id: 'repeat-import', steps: ['Import the same folder again', 'See added 0 and merged or skipped counts', 'Library count stays the same'], failure: 'A fingerprint collision with different file bytes is impossible by SHA-256; a partial batch resumes without duplicates.' },
    { id: 'album-listen', steps: ['Open an album', 'Play track one with gapless mode on', 'Queue shows the exact sample boundary', 'Turn crossfade to 4 seconds and hear the equal-power ramp', 'Reload and see the queue restored'], failure: 'Mixed sample rates fall back to boundary mode with a visible note, never false gapless.' },
    { id: 'vault-agent', steps: ['Enable the local MCP endpoint', 'Agent lists albums and playlists read-only', 'Export a listening note to the vault folder'], failure: 'Without the token MCP returns 401; write requests return 405 and change nothing.' },
  ];
  const journeys: JourneySpec[] = explicitDesktop
    ? baseJourneys.map((journey) => journey.id === 'vault-agent'
      ? { ...journey, steps: ['Enable the local MCP endpoint', 'Read tools list albums and playlists with the bearer token', 'Enable Allow write tools, call enrich_track, and see the audit row and metadata undo journal', 'Export a listening note to the vault folder'], failure: 'Without the token MCP rejects the call; a write or playback tool without its toggle changes nothing and lands in the audit log.' }
      : journey)
    : baseJourneys;

  const authorizationAsked = vaultOrMcp;
  const runtimeLine = explicitDesktop
    ? 'Windows desktop app: Tauri 2 shell (Rust) with a bundled Node 24 local API and SQLite; React 19 + TypeScript UI'
    : 'Browser static site: Node 22 LTS for tooling, no backend';
  const dataStorageLine = explicitDesktop
    ? 'The library lives in a local SQLite database through server/db.mjs with WAL mode, foreign keys and versioned migrations up to schema v9 (v9-research-provenance). localStorage is only a rebuildable cache for the queue and settings. Audio files stay in the managed library folder; state, playlists, history, provenance and the MCP audit log live in SQLite. Backup exports one JSON catalog file without audio. Vault notes are generated into a user-chosen local folder.'
    : 'The library index lives in IndexedDB through src/lib/library.ts, saved after every import batch, edit or playlist change. Backup exports one JSON file with schemaVersion, checksum and counts; restore verifies both before replacing anything and keeps the prior index under a backup key. Audio bytes stay in the user folder; the database stores paths and fingerprints, not copies of the audio. Vault notes are written only to a user-chosen local folder.';
  const scopeV1 = explicitDesktop
    ? ['Windows desktop app: Tauri 2 shell, bundled Node 24 runtime, React 19 UI and local SQLite store', 'SHA-256 content dedupe with a managed library folder and interrupted-import recovery', 'Playback V2: 10-band Web Audio equalizer, equal-power crossfade, ReplayGain, gapless and OS media keys through Media Session', 'Measured quality truth: lossless, lossy or unknown with reason; no auto-delete or auto-replace', 'Per-field metadata provenance, MusicBrainz and Cover Art Archive enrichment, and LRCLIB synced lyrics', 'Local MCP over stdio and 127.0.0.1 HTTP: read tools by default, write and playback toggles, audit log and masked token', 'Permission-gated YouTube link import with a permanent lossy source ceiling', 'Mobile PWA is a cached library preview only; no streaming or sync']
    : ['Ten screens on one shell with a persistent mini-player', 'Fingerprint dedupe: same title, different bytes stay separate; same bytes merge sources', 'Measured quality truth: lossless, lossy or unknown with reason', 'Web Audio playback with sample-accurate gapless scheduling and equal-power crossfade', 'Per-field metadata provenance with alternatives kept', 'Plain and .lrc synced lyrics, never invented', 'Local IndexedDB library with backup and restore', 'Optional off-by-default local vault export and read-only MCP'];
  const neverList = explicitDesktop
    ? ['fake lossless claims from file extensions', 'dedupe by title alone', 'invented lyrics or invented metadata', 'copied brand or visual identity from any music product', 'MCP write or playback tools without their explicit toggles', 'automatic delete or replace without user action']
    : ['fake lossless claims from file extensions', 'dedupe by title alone', 'invented lyrics or invented metadata', 'copied brand or visual identity from any music product', 'write access through MCP'];
  const risksList = explicitDesktop
    ? ['Tauri 2 shell and NSIS installer are written but not compiled or run on Windows in this environment; Windows install proof is pending.', 'Real speakers, EQ, crossfade, ReplayGain and OS media keys are not proven on Windows hardware yet.', 'Live MusicBrainz and LRCLIB calls depend on network and rate limits; MusicBrainz lookups are off when GALAXY_OFFLINE=1.', 'MCP is local and token-gated; write and playback need their explicit toggles and every call is audited.', 'The mobile PWA is a cached library preview only; it is not streaming or sync.']
    : ['File System Access permissions differ across browsers; Import falls back to an input picker where the API is missing.', 'Gapless is exact only when sample rates match; mismatched albums use boundary mode and say so.', 'Vault export needs a user-chosen folder; without one the export button explains how to pick a folder.', 'MCP is local and read-only; more capability needs a separate reviewed design.'];
  const architecture: ArchitectureGraph = {
    productName: displayName,
    titleProvenance: 'working-title',
    titleSlug: ctx.workingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    thesis: `${displayName}: a local-first music library for people who own their audio files. It probes real file metadata, fingerprints every track for honest dedupe, tells the quality truth, plays gapless albums with sample-accurate scheduling and crossfades, and keeps every metadata claim traceable to its source.`,
    problem: 'Music owners have folders of files, not a trustworthy library. Titles collide, tags lie, "lossless" is often a file extension instead of a fact, gapless albums get gaps, and no one can tell where a metadata value came from.',
    usersPrimary: 'The person who asked, as owner of a personal audio collection, plus anyone who shares this device.',
    usersSecondary: explicitDesktop ? 'Local agents that use the token-gated MCP server over stdio or 127.0.0.1 HTTP; write and playback tools need explicit toggles and every call is audited. No shared accounts.' : 'Friends or household members who open the same library on this device, and local agents that read the library through the optional read-only MCP endpoint.',
    corePromise: 'Add your files once, see a clean library where duplicates are judged by audio content, play albums without gaps, and trust every quality and metadata claim because its source is shown.',
    coreLoop: ['Import files and see the measured report', 'Browse or search the library', 'Open a track and check its quality truth and provenance', 'Play now with queue, gapless or crossfade', 'Build playlists and export vault notes'],
    scope: {
      v1: scopeV1,
      later: ['accounts', 'cloud sync', 'streaming services', 'mobile native apps', 'audio fingerprint matching against online databases', 'multi-room output'],
      never: neverList,
    },
    journeys,
    screens: short ? screens.slice(0, 7) : screens,
    systems,
    entities,
    stateMachines: [
      { id: 'import', states: ['idle', 'probing', 'fingerprinting', 'saving', 'done', 'partial'], transitions: ['idle -> probing (files chosen)', 'probing -> fingerprinting (header read)', 'fingerprinting -> saving (fingerprint computed)', 'saving -> done (batch finished)', 'saving -> partial (some files failed)'] },
      { id: 'player', states: ['idle', 'ready', 'playing', 'paused', 'crossfading', 'ended'], transitions: ['idle -> ready (queue has items)', 'ready -> playing (user presses play)', 'playing -> paused (pause)', 'playing -> crossfading (entering crossfade window)', 'crossfading -> playing (next track owns audio)', 'playing -> ended (queue end)'] },
    ],
    algorithms,
    content: {
      model: 'A local library index document: tracks keyed by fingerprint, source files, field provenance, albums, playlists, queue snapshot, import batches and settings. No server content.',
      seed: ['No fake sample tracks ship. The empty state explains one import action and the supported formats: FLAC, ALAC, WAV, AIFF, MP3, AAC, OGG, Opus.'],
      authoring: 'The library is built from the user\'s own audio files through Import, or restored from a validated backup file.',
      correctness: 'Every quality claim follows the quality-truth rule from measured header data. Every metadata field has a provenance record. Lyrics are read from the file or a sidecar .lrc and never generated.',
    },
    stack: { runtime: runtimeLine, choices: stackChoices, commands, rejected: explicitDesktop ? ['No Electron shell: the real repo uses Tauri 2', 'No IndexedDB primary store: SQLite through the local Node API', 'No HTMLAudioElement-only player: EQ, gapless and crossfade need Web Audio scheduling', 'No Howler.js or Tone.js', 'No component UI kit for the visual identity'] : ['No backend or server-side metadata probe in version one', 'No HTMLAudioElement-only player: gapless needs Web Audio scheduling', 'No Howler.js or Tone.js', 'No component UI kit for the visual identity'] },
    files,
    dataStorage: dataStorageLine,
    interfaces: ['src/lib/fingerprint.ts: fingerprintFile(file): Promise<string>', 'src/lib/probe.ts: probeFile(file): Promise<ProbeResult>', 'src/lib/import.ts: importFiles(files, index): Promise<{ index, report }>', 'src/lib/quality.ts: qualityTruth(probe): QualityClaim', 'src/lib/player.ts: scheduleGapless(plan), crossfadeGains(t): { out, in }', 'src/lib/library.ts: loadIndex, saveIndex, backupIndex, restoreIndex', 'src/lib/mcp.ts: handleMcpRequest(req, token): McpResponse'],
    accessibility: ['Every control is a real DOM element in logical focus order with a visible focus ring; the audio graph is not the only way to control playback.', 'An aria-live="polite" region announces track changes, import results and errors. Quality badges use text plus icon plus color, never color alone.', 'Text scales to 150 percent without overlap at 375px; touch targets at least 48px; motion respects reduced motion; the cover grid exposes alt text or an empty decorative cover.'],
    performance: ['First screen under 2 seconds on a mid-tier phone connection, library list renders 100 rows per page, search on 10,000 tracks under 50 ms, no layout shift when the mini-player appears, bundle under 400 KB gzipped.'],
    edgeCases,
    acceptance,
    buildSlices: checkpoints,
    risks: risksList,
    assumptions: ['No accounts in version one: the library is local to this device.', 'Crossfade defaults to 0 seconds (gapless off) and is user-controlled.', 'Vault and MCP are off by default and enabled only on the Vault and MCP screen.', authorizationAsked ? 'Vault or MCP was named in the answers; both stay local, off by default and read-only.' : 'Working title is derived from the idea and is editable in readback.'],
    antiSlop: ['One focal point per screen; real file data only; no placeholder tracks, invented albums, fake track counts or fake audio stats.', 'Quality badges must state the measured reason; no extension-based lossless badge.', 'No copied logo, brand, palette or layout from any music product; the look comes from the style pack.', 'Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the library reads clearly in two seconds.'],
    roles: ['music library domain designer', 'frontend engineer', 'audio web engineer', 'accessible web engineer'],
    scopeCap: [`${short ? '7' : '10'} screens on one shell, ${systems.length} systems, ${entities.length} entities, ${algorithms.length} exact algorithms, local index only. Later: accounts, cloud sync, streaming, native apps.${short ? ' Short timebox variant: lyrics export and vault screens are trimmed where the timebox is one hour.' : ''}`],
  };

  const draftNodes: NodeDraft[] = [
    { id: 'system.library-store', kind: 'system', label: 'Library store keyed by fingerprint', value: 'Canonical index keyed by fingerprint; tracks, sources, provenance, playlists and queue persist locally.', source: 'domain-pack', packRule: 'music-library:library-identity', affects: ['data', 'screens.library'], echo: false },
    { id: 'system.import-dedupe', kind: 'system', label: 'Import and fingerprint dedupe', value: 'Probe, fingerprint, then add, merge or skip. Same title with different bytes stays separate; same bytes merge sources and never duplicate.', source: 'domain-pack', packRule: 'music-library:import-dedupe', affects: ['screens.import', 'entities.track'], echo: false },
    { id: 'algorithm.track-fingerprint', kind: 'algorithm', label: 'Track fingerprint rule', value: explicitDesktop ? 'Full-file SHA-256 content hash; identity is never the title.' : 'SHA-256 over first 1 MiB, last 1 MiB and byte length; identity is never the title.', source: 'domain-pack', packRule: 'music-library:fingerprint', affects: ['data', 'tests'], echo: false },
    { id: 'algorithm.import-dedupe', kind: 'algorithm', label: 'Import dedupe rule', value: 'Fingerprint exists: merge a SourceFile; else add a track. Batch errors never stop the batch; re-import is idempotent.', source: 'domain-pack', packRule: 'music-library:import-dedupe', affects: ['acceptance'], echo: false },
    { id: 'system.playback', kind: 'system', label: 'Web Audio playback engine', value: 'Single AudioContext player with sample-accurate gapless scheduling and equal-power crossfade ramps; audio starts after a user action.', source: 'domain-pack', packRule: 'music-library:playback', affects: ['screens.player', 'screens.queue'], echo: false },
    { id: 'algorithm.gapless-plan', kind: 'algorithm', label: 'Gapless schedule rule', value: 'Next track starts at current start plus samples minus encoder delay and padding; no inserted silence; mismatched sample rates use boundary mode.', source: 'domain-pack', packRule: 'music-library:gapless', affects: ['tests', 'acceptance'], echo: false },
    { id: 'algorithm.crossfade-gain', kind: 'algorithm', label: 'Crossfade equal-power rule', value: 'C clamped to half the shorter track; out gain cos(t*pi/2), in gain sin(t*pi/2), t from 0 to 1; C = 0 means gapless boundary.', source: 'domain-pack', packRule: 'music-library:crossfade', affects: ['tests', 'acceptance'], echo: false },
    { id: 'system.metadata-provenance', kind: 'system', label: 'Metadata provenance', value: 'Each metadata field stores embedded-tag, file-name, folder-name, user-edit or unknown plus conflicting alternatives.', source: 'domain-pack', packRule: 'music-library:provenance', affects: ['screens.provenance', 'entities.field-provenance'], echo: false },
    { id: 'system.quality-truth', kind: 'system', label: 'Quality truth', value: 'Lossless only from measured lossless codec with bit depth 16 or more; lossy with measured codec and bitrate; otherwise unknown with reason. Never from file extension.', source: 'domain-pack', packRule: 'music-library:quality-truth', affects: ['screens.track', 'tests'], echo: false },
    { id: 'algorithm.quality-truth', kind: 'algorithm', label: 'Quality truth rule', value: 'lossless = probeOk && codec in [flac, alac, wav, aiff] && bitDepth >= 16; lossy = probeOk && lossy codec; else unknown.', source: 'domain-pack', packRule: 'music-library:quality-truth', affects: ['acceptance'], echo: false },
    { id: 'system.lyrics', kind: 'system', label: 'Lyrics reader', value: 'Embedded lyrics or sidecar .lrc with timestamp parsing; plain text when untimed; no invented lyrics.', source: 'domain-pack', packRule: 'music-library:lyrics', affects: ['screens.lyrics'], echo: false },
    { id: 'algorithm.lyrics-sync', kind: 'algorithm', label: 'Lyrics sync rule', value: 'Parse [mm:ss.xx] lines sorted by start time; highlight the last line at or before the current position.', source: 'domain-pack', packRule: 'music-library:lyrics', affects: ['tests'], echo: false },
    { id: 'system.vault-mcp', kind: 'system', label: 'Vault and read-only MCP bridge', value: 'Local Markdown note export and optional local MCP resource server; off by default, token-gated, read-only, token never logged or shown.', source: 'domain-pack', packRule: 'music-library:vault-mcp', affects: ['screens.vault', 'tests'], echo: false },
    { id: 'algorithm.mcp-boundary', kind: 'algorithm', label: 'MCP access rule', value: 'Missing or wrong token returns 401; write requests return 405; server binds to localhost only and is disabled unless settings.mcpEnabled is true.', source: 'domain-pack', packRule: 'music-library:vault-mcp', affects: ['tests', 'acceptance'], echo: false },
    { id: 'system.backup-restore', kind: 'system', label: 'Backup and restore', value: 'One JSON index file with schemaVersion and checksum; validate before replace and keep the prior index as backup.', source: 'domain-pack', packRule: 'music-library:backup', affects: ['screens.settings'], echo: false },
    { id: 'constraint.no-fake-lossless', kind: 'constraint', label: 'No fake lossless claims', value: 'A lossless label requires measured lossless codec and bit depth; extension or tag claims alone never qualify.', source: 'domain-pack', packRule: 'music-library:quality-truth', affects: ['tests', 'anti-slop'], echo: false },
    { id: 'constraint.local-first', kind: 'constraint', label: 'Local-first library', value: 'Audio stays in the user folder; the index and fingerprints live in IndexedDB; no accounts or cloud in version one.', source: 'domain-pack', packRule: 'music-library:local-first', affects: ['stack', 'scope'], echo: false },
    { id: 'constraint.timebox-scope', kind: 'constraint', label: `Timebox scope (${ctx.timebox})`, value: ctx.shortTimebox ? 'Short timebox: 7 screens, core import, player, queue, provenance and settings; vault notes and lyrics helper trimmed.' : 'Full pilot scope: 10 screens, 7 algorithms, local index, optional vault and MCP.', source: 'domain-pack', packRule: 'music-library:scope', evidence: evidenceFor(ctx.signals, 'timebox:'), affects: ['scope', 'checkpoints'], echo: false },
    ...screens.map<NodeDraft>((screen) => ({ id: `screen.${screen.id}`, kind: 'screen' as const, label: `Screen: ${screen.name}`, value: `${screen.purpose} Primary action: ${screen.primaryAction} States: ${screen.states.join(', ')}.`, source: 'domain-pack' as const, packRule: 'music-library:screens', affects: ['screens', 'acceptance'], echo: false })),
    ...edgeCases.map<NodeDraft>((edge) => ({ id: `edge.${edge.id}`, kind: 'requirement' as const, label: `Edge case: ${edge.title}`, value: `${edge.detail} Test: ${edge.test}`, source: 'domain-pack' as const, packRule: 'music-library:edge-cases', affects: ['acceptance', 'tests'], echo: false })),
  ];

  const finalDraftNodes: NodeDraft[] = explicitDesktop
    ? draftNodes.map((draft) => {
        if (draft.id === 'system.playback') return { ...draft, value: 'Web Audio player with a 10-band equalizer, equal-power crossfade, ReplayGain, gapless scheduling and OS media keys through Media Session; audio starts after a user action.' };
        if (draft.id === 'system.vault-mcp') return { ...draft, label: 'Vault and local MCP bridge', value: 'SQLite-backed Markdown vault export plus a local MCP server over stdio and 127.0.0.1 HTTP: bearer token, read tools by default, separate write and playback toggles, audit log for every call, masked token.' };
        if (draft.id === 'algorithm.mcp-boundary') return { ...draft, value: 'Missing or wrong token is rejected; write and playback tools require their explicit toggles; every allowed and denied call is audited; the server binds to localhost only; the token is never logged or shown.' };
        if (draft.id === 'constraint.local-first') return { ...draft, value: 'SQLite through the local Node server is the primary store; localStorage is only a rebuildable cache; no accounts or cloud in version one.' };
        if (draft.id === 'system.metadata-provenance') return { ...draft, value: 'Each metadata field stores embedded-tag, filename, MusicBrainz, Cover Art Archive, LRCLIB, user-edit or unknown plus conflicting alternatives.' };
        if (draft.id === 'screen.player') return { ...draft, value: 'Player bar and full Now Playing screen with seek, shuffle, repeat, volume, 10-band equalizer, crossfade, ReplayGain, gapless and Media Session controls. Primary action: play, pause, seek, skip or change volume. States: empty, loading, error, success.' };
        return draft;
      })
    : draftNodes;

  return {
    architecture,
    draftNodes: finalDraftNodes.map((draft) => node(draft)),
  };
}
