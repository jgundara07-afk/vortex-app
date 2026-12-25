# FULL VORTEX PROMPT: Galaxy Music Library

Before coding, view every image in .vortex/references/ (base.png, accent.png when present, font-specimen.png, palette.png, material.png, and any user-attach-N.png). In the report, first state what you see in each image: focal point, type character, density, material, color, spacing. If you cannot view images, stop and report vision unavailable, and do not guess design from names.

You are the coding agent for this build. Read this whole prompt first. Build exactly what it says. Do not summarize or compress it. If a part is unclear, pick the stricter rule here and write one line about it in the final report.

## PRD
Problem: Streaming is rented and local files are scattered across folders. Owners want one private library for the music they own.
Users: music lovers who want to own their music. Skill: Beginner. Time: one day.
Goal: A private desktop app that imports owned audio and allowed links, streams instantly, keeps playlists and private stats, and makes metadata easy to fix.
Success: a beginner can add, play, find and sort loved music in one day, with a budget of 1000 tracks and all data private on this machine.
Anti-vision: not piracy, public sharing, social feed, recommendation algorithm, fake data.
Journeys: Add Music to List Library to Galaxy Theme to Album to Playlist to Search to Now Playing to Stats to Settings to Metadata Editor; each journey ends in a visible success state.
Primary view: List Library. Galaxy Theme is an optional visual view, never the main view.
Requirements: Add Music, List Library, Galaxy Theme, Album, Playlist, Search, Now Playing, Stats, Settings, Metadata Editor. Main features: import local audio files and allowed YouTube links into owned files, instant stream, playlists, album covers, search and sort, private play and all-time stream metrics, metadata fixing, optional galaxy theme with list primary, settings and backup.
Non-functional: works at 375, 768 and 1440, keyboard path, accessibility labels, reduced motion respected, contrast ink on ground above 12:1 and soft above 7:1.
Out: not piracy, public sharing, social feed, recommendation algorithm, fake data; no accounts, payments, social feed or public sharing unless Requirements name them; no native mobile app in version one.

## Developer Prompt

### Role and goal
You are a careful senior builder. Build the working MVP of Galaxy Music Library in one pass. Build for: music lovers who want to own their music. The user has one day and skill level Beginner.

### Context
build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone. Platform: Windows desktop for now. Look: space, dark calm galaxy cluster of stars holding music that glows.

### Task
Build every screen in this map: Add Music, List Library, Galaxy Theme, Album, Playlist, Search, Now Playing, Stats, Settings, Metadata Editor. Each screen has one primary action. Start with Add Music: Add files or an allowed link to the library.

### Scope in
- Add Music: Add files or an allowed link to the library.
- List Library: Open a track or album.
- Galaxy Theme: Return to list view.
- Album: Play album.
- Playlist: Play playlist.
- Search: Play the selected result.
- Now Playing: Play or pause.
- Stats: Return to library.
- Settings: Save changes.
- Metadata Editor: Save fixed metadata.
- Accepted upgrade: Duplicate finder. Finds the same song imported twice before it clutters the library.
- Accepted upgrade: Waveform seek bar. Shows where you are in a long track at a glance.
- Accepted upgrade: Smart playlists. Builds a list from rules such as most played this month.

### Scope out
- Not piracy, public sharing, social feed, recommendation algorithm, fake data.
- No accounts, payments, social feed or public sharing unless listed in Scope in.
- No native mobile app in version one.

### Constraints and invariants
- Tokens are law. Use only the colour, type, radius and spacing values below.
- One accent: #7B2D8E. Bright #A855F7 is for active state only.
- One primary action per screen. Real data and fixtures only; never invent facts, stats, authors or testimonials.
- Keyboard and accessibility are required: every control reachable by Tab, visible 2px focus ring, Enter or Space activates, Escape closes dialogs, focus returns to the trigger.
- Motion respects prefers-reduced-motion.

### Data model and state
- SQLite tables: tracks (id, title, artist, album_id, duration_ms, file_path, file_hash, art_path, added_at), artists (id, name), albums (id, title, artist_id, cover_path, year), playlists (id, name, created_at), playlist_tracks (playlist_id, track_id, position), plays (id, track_id, played_at, seconds), imports (id, source, status, added_at, error).
- Dedupe rule: tracks.file_hash is unique. A second import of the same file or link warns and skips.
- Relationship: albums have many tracks, playlists have many tracks through playlist_tracks, tracks have many plays.
- Migration and backup: schema_version in a meta table. Backup exports one JSON file plus the music folder path list. Import rolls back on any failed row.
- Metadata and confidence pattern: confidence above 90 auto-accepts, confidence below 90 is marked for review, and the user can fix any field by hand.
- State lives in the local store and survives restart. No silent data loss.

### Design references
References (named sources, adapt and never clone identity or logos): Deezer (https://www.deezer.com, screenshot public/library/deezer.jpg) for music layout and density; Spotify for library density and player layout; Apple Music for album cover scale; Navidrome for owned-library organization; Cosmos for space mood; Refero for token discipline; Mobbin for music flows; 60fps for micro-interactions.
Reference card: Deezer. Source: https://www.deezer.com. Local screenshot: public/library/deezer.jpg. Measured layout: Dark streaming home with playlist shelf and play control. Components: Play button, playlist cards, nav rail, search.
Mood reference: Astronomy plates and star atlases. Dark star fields with thin labels give the galaxy theme a real source.
Mood reference: Record shelf and liner notes. Crate order, cover grids and sleeve notes fit a library you own.
Mood reference: Gallery wall spacing. Even spacing and one focal piece give the main screen breathing room.

### Design tokens
Colour tokens: ground #120E1E, surface #1B1530, raised #241B42, ink #F4F0FF, soft #A99BC7, accent #7B2D8E, bright #A855F7, glow #C9A7EB, line #332A52.
Contrast: ink on ground 16.8:1 on ground; soft on ground 7.4:1 on ground.
Typography: display 32px, title 20px, body 14px, meta 12px in IBM Plex Mono. Display and text use Space Grotesk.
Font pairing: Space Grotesk for display, Space Grotesk for text, IBM Plex Mono mono for metadata labels. Font files: Space Grotesk display 700 with letter spacing -0.01em, Space Grotesk text 400 with letter spacing 0, IBM Plex Mono mono labels 500 with letter spacing 0.06em. Uppercase micro-label budget: at most one per section, minimum 12px. Generic Inter is banned unless the user picked it after seeing alternatives.
Spacing scale: 4, 8, 12, 16, 24, 32. Radius: 12px cards, 8px controls, pill shape for the player bar.
Lines: 1px solid #332A52. Background: #120E1E.

### Layout numbers
Sidebar 240px where a sidebar exists; header 56px; player bar 88px where a player exists; content max width 1280px; cards 180px with 16px gap; list row height 56px.
Breakpoints: 375, 768, 1440px. Below 768 the layout stacks into one column. At 375 no horizontal scroll. At 1440 the content is centered to 1280px.

### Component recipes
- Primary button: #7B2D8E fill, #F4F0FF text, 8px radius, height 44px, hover #A855F7 at 12 percent mix, active scale .99, focus ring 2px #C9A7EB.
- Secondary button: transparent fill, 1px #332A52 border, #F4F0FF text, same height and radius.
- Input: #1B1530 fill, 1px #332A52 border, 8px radius, #F4F0FF text, placeholder #A99BC7, focus ring 2px #C9A7EB.
- Card: #1B1530 fill, 1px #332A52 border, 12px radius, 16px padding, hover raises to #241B42.
- Row hover: #1B1530, 120ms ease-out. Focus ring: 2px solid #C9A7EB, 2px offset.
- Pill: #241B42 fill, #A99BC7 text, 12px mono label, full radius.
- Empty state: one plain line that names the next action. Skeleton: #241B42 block with a 1.4s opacity pulse between .5 and 1.
- Error copy: name what failed and the exact recovery action, for example "Could not read this file. Pick another file or check the folder in Settings."

### Material and light
Material: Tactile star depth. Background layer order: ground #120E1E, then the chosen material layer, then solid panels, then content. Panels stay solid enough to read: surface #1B1530 at 96 percent over the layer, 1px line #332A52.
Material recipe: Layers from back to front: ground #120E1E, star canvas (120 stars, radius .6px to 1.8px, alpha .25 to .9, twinkle 3s to 6s), muted nebula glow at 8 percent opacity in one corner, content panels 96 percent solid surface. Panels stay solid enough for reading: surface #1B1530 at 96 percent over the star layer, 1px line #332A52. No constellation lines across text. Constellation lines stay out of the content area or are removed. Album covers sit as tactile objects: 8px shadow, 1px rim light, hover lift 2px in 150ms. Star canvas pauses when the window is hidden and stops under reduced motion.
Shadow recipe: 8px shadow on album covers and overlays only, no glow behind text. Radius 12px cards, 8px controls.

### Composition and copy budget
Focal point: Add Music leads with one focal point. Sidebar 240px, content max 1280px, table column map keeps the title next to its album or detail column, never stranded across empty space.
Composition choice: List Library is primary and calm. Galaxy Theme is an optional canvas view behind a toggle, never a constellation overlay on the list content. Star depth sits behind solid panels; no constellation lines cross text.
Copy budget: labels only where needed. No explanatory paragraphs in the app chrome, no repeated counts, no banner unless an action is required. Placeholder text must survive a no-overlap check at 375 and 1440.
Real content rule: album covers or images come from the fixtures or clearly generated varied cover art, one distinct cover per item. Repeated generic icon covers and filler copy are banned.

### Motion
Easing cubic-bezier(.2,.8,.2,1) for all transitions. Hover 150ms. Screen transition 250ms. Active state 120ms. Reduced motion: all durations become 0ms and the starfield stops moving. Canvas or starfield caps at 120 stars, pauses when the tab is hidden, and never blocks input. Every animation has one intent: show change, confirm action or guide focus. Where a starfield exists, twinkle runs 3s to 6s per star with mouse parallax and constellation lines at opacity .18.

### Keyboard shortcuts and accessibility
- / focuses search, Space toggles play or primary action, Escape closes dialogs, Tab moves in focus order, Enter activates the focused control.
- Every screen has one logical focus order starting at the header. Alt text describes images by their content, not by file name. Labels are real label elements. Icon-only controls have screen-reader names.

### Screens and states
- Add Music. Primary action: Add files or an allowed link to the library. States: empty empty shows drop zone and link field; loading  loading shows import progress with count; error  error names the failed file and reason; success  success shows added count and dedupe count. Notes: Legal confirm before any link import.
- List Library. Primary action: Open a track or album. States: empty empty action Add Music; loading  loading skeleton rows; error  error names missing folder; success  success shows tracks. Notes: Search and sort, virtualized list.
- Galaxy Theme. Primary action: Return to list view. States: empty empty hidden behind list; loading  loading draws star canvas; error  error falls back to list; success  success shows clusters. Notes: Optional visual view, never the main view.
- Album. Primary action: Play album. States: empty empty action Add Music; loading  loading cover placeholder; error  error names missing cover; success  success shows tracklist. Notes: Cover scale and track rows.
- Playlist. Primary action: Play playlist. States: empty empty action Create playlist; loading  loading skeleton; error  error names failed add; success  success shows tracks. Notes: Create, rename, add, remove.
- Search. Primary action: Play the selected result. States: empty empty shows recent items; loading  loading shows inline spinner; error  error shows retry; success  success shows results. Notes: Shortcut / focuses search.
- Now Playing. Primary action: Play or pause. States: empty empty action Pick a track; loading  loading waits for audio; error  error names unreadable file; success  success shows queue. Notes: Player bar stays visible.
- Stats. Primary action: Return to library. States: empty empty shows zero plays; loading  loading skeleton; error  error keeps last saved numbers; success  success shows all-time streams. Notes: Private to this machine only.
- Settings. Primary action: Save changes. States: empty empty shows defaults; loading  loading saves; error  error names invalid folder; success  success confirms saved. Notes: Library folder, backup export, offline later.
- Metadata Editor. Primary action: Save fixed metadata. States: empty empty action Pick a track; loading  loading probes tags; error  error names unreadable tag; success  success shows saved tags. Notes: Auto above 90 confidence, review below.
- Consent and refusal: any action with a legal, payment or privacy effect shows a confirm screen in plain words. Yes continues. No or Escape cancels with nothing changed and returns to the previous screen.

### Stack and libraries
Stack: Tauri, React, TypeScript, Tailwind, Zustand, TanStack Query, Radix, Motion, Canvas, SQLite. Why: fits Beginner skill and one day. Tauri 2 for the Windows desktop shell, React 18 and TypeScript 5 for screens, Tailwind 3.4 for tokens, Zustand for player state, TanStack Query for library data, Radix for dialogs and menus, Motion for transitions, Canvas for the starfield, SQLite for storage, ffmpeg for probing, yt-dlp for allowed links, MusicBrainz and Cover Art Archive for metadata.

### File structure
- src/app/ (App shell, routes, providers)
- src/components/ (Button, Input, Card, Row, Dialog, FocusRing, EmptyState, Skeleton)
- src/features/library/ (List Library, search, sort, virtualized rows)
- src/features/import/ (Add Music, legal confirm, progress, dedupe, rollback)
- src/features/player/ (Now Playing, queue, player bar)
- src/features/playlists/ (Playlist screens and store)
- src/features/stats/ (Stats screen)
- src/features/metadata/ (Metadata Editor and confidence rule)
- src/features/galaxy/ (Galaxy Theme canvas and clusters)
- src/lib/ (db, files, ffmpeg, metadata, tokens)
- src-tauri/ (desktop shell and sidecar config)

### Commands
- Install: `npm install`, expect exit code 0 and a node_modules folder.
- Dev: `npm run dev`, expect a local URL in the output and the app loads in a browser.
- Test: `npm test`, expect exit code 0 and the test summary line.
- Typecheck: `npm run typecheck`, expect exit code 0 and no errors.
- Build: `npm run build`, expect exit code 0 and a dist or bundle output folder.
Run every command above and paste exit codes only in the final report.

### Test fixtures
10 generated tone files with simple tags (Tone 01 to Tone 10, Artist Fixture, Album Fixture). They are labeled as fixtures, never real songs or real stats. One allowed link fixture points to a public-domain sample page and is labeled as a fixture.

### Edge cases and error cases
1. Duplicate import: the same file hash is skipped with one plain line and the count stays correct.
2. Corrupt or unreadable audio file: the file is skipped and named in the import error list; the rest of the import finishes.
3. Missing metadata: title falls back to the file name, artist reads Unknown artist, confidence drops below 90 and the Metadata Editor flags it for review.
4. Offline: the library, search, playlists and playback work with no network. Online metadata lookup shows a plain offline note.
5. Empty library: List Library shows one action, Add Music.
6. Legal boundary for link import: a confirm screen names the source and requires an explicit yes; no means nothing is downloaded, and the refusal path returns to Add Music.
7. Permission denied on the music folder: Settings names the folder and the exact recovery step.
8. Failed import midway: the import rolls back and the library count is unchanged.

### Performance budgets
1. First paint under 1.5s on a 4G connection where a web build applies.
2. Search results update in under 100ms over 1000 tracks or records.
3. Long lists above 100 rows are virtualized and stay under 150 nodes in the DOM.
4. Images are capped at 300KB each and load with width and height set to avoid layout shift.
5. Every tap or click gives visible feedback in under 100ms.
6. Animations stay under 300ms and stop under prefers-reduced-motion.

### Visual acceptance rubric
Score each item 0 to 5 in the final report and give one line of evidence from the 1440 and 375 screenshots. A functional pass with any item below 4 is not done.
1. Focal point: one clear focal point on the main screen; nothing competes with it.
2. Type character: chosen font pairing is used at the stated sizes and weights; no generic default fallback; uppercase micro-label budget kept.
3. Spacing rhythm: spacing follows the scale; rows and cards line up on a grid.
4. Alignment: columns and edges align; album or item column sits next to its title, not stranded across empty space.
5. Clipping and overlap: no clipped button, no icon over placeholder text, no text under 12px.
6. Empty space: empty right side or gaps are intentional, not a stranded table column.
7. Copy clutter: no filler paragraphs, no repeated counts, no banner unless action is required.
8. Material depth: material recipe is visible (solid panels over star depth where chosen); no random lines across text.
9. Background layer: stars or texture have varied size and brightness and feel alive; no flat purple blob.
10. Chrome craft: sidebar, player bar and focus rings match the tokens and reference density.
Reference comparison: compare the 1440 and 375 screenshots against .vortex/references/base.png and .vortex/references/palette.png. A functional pass with a visual fail is not done.

### Anti-slop block (hardcoded, obey every line)
Reference first, named source, adapt not clone identity or logos. Tokens are law: exact hex, type, radius, spacing. One focal point per screen, one accent, hierarchy before decoration. Real content and real data, no placeholders, no invented facts, stats, authors, or users. Plain labels, no technical jargon in front, no dot-separated clutter text, no tiny clutter labels, no ghost attractor copy, no Challenge or What I Built headings. No generic purple-blue gradients, no glassmorphism everywhere, no glow that hurts readability, no emoji icons, no default SaaS cards, no dense settings wall. Every screen has empty, loading, error, success states. Motion has intent, timings, reduced-motion behavior. Mobile 375, tablet 768, desktop 1440, keyboard and accessibility required. Screenshot at 375 and 1440, delta review maximum 3 passes. Acceptance commands and tests required. Loop-end checkpoint, report percentage, blocked, decision needed, then stop and wait.

### Acceptance tests
1. Import 10 local audio files and the allowed link fixture into the library. The library shows 11 tracks, or 10 when the link fixture matches one file; the result is visible and the count matches the database.
2. Import one duplicate file again. Dedupe skips it and a plain message says it was already in the library.
3. Play a track, queue a second, shuffle and seek. The player bar shows title, position and queue count, and audio plays.
4. Create a playlist, add two tracks, reorder them and remove one. The playlist persists after restart.
5. Search with / and type a track name. Results update on every keystroke over a 1000 track fixture in under 100ms.
6. Sort by title, artist or date added. The order updates and stays after restart.
7. Fix one track title and cover in the Metadata Editor, save, and confirm the change after restart. Tracks with confidence below 90 show a review mark.
8. Play a track twice, open Stats, and confirm all-time streams and total time match. Restart and confirm the numbers persist.
9. Resize to 375, 768 and 1440. No sideways scroll and every control keeps a visible 2px focus ring.
10. Run npm run typecheck, npm test and npm run build for the desktop shell. Each exits 0. Screenshots at 1440 and 375 are saved to ./screenshots/.

### Plan
1. Scaffold the Tauri shell, React, TypeScript, Tailwind and the token file. Run npm install and npm run dev.
2. Create the SQLite schema, migration and fixture seed of 10 generated tones. Run npm test.
3. Build List Library, Add Music with legal confirm, dedupe and rollback, and the import progress state.
4. Build Now Playing, the player bar, queue, shuffle, seek and keyboard shortcuts.
5. Build Search, sort, Playlist and Stats, then check persistence after restart.
6. Build Metadata Editor with the 90 confidence rule and Galaxy Theme as an optional view behind list.
7. Run typecheck, tests and build. Take screenshots at 1440 and 375. Run the 3-pass delta review, report and stop.

### Verification
Run npm run typecheck, npm test and npm run build. Take real screenshots at 1440 x 900 and 375 x 812 for every screen and save them to ./screenshots/ as 1440-<screen>.png and 375-<screen>.png. Open the reference screenshot public/library/deezer.jpg (source https://www.deezer.com) and compare: ground #120E1E, surface #1B1530, ink #F4F0FF, accent #7B2D8E, line #332A52, 12px corners. Write a delta list with one line per difference in the form "[element] built X, reference Y". Fix one delta per pass, take fresh screenshots, maximum 3 passes per screen. Stop when the delta list is empty or after 3 passes.

### Report format
Report in this order: 1. Images seen in .vortex/references/ with what you see in each, or vision unavailable. 2. What you built, one short paragraph. 3. Files changed. 4. Acceptance checks with pass or fail and the command or click that proves each one. 5. Commands run with exit codes only. 6. Visual rubric scores 0 to 5 for each item with screenshot evidence. 7. Final screenshot delta list or "delta list empty". 8. Percentage complete against the acceptance checks. 9. Blocked items. 10. Decision needed from the user. Then stop and wait.

### Loop-end checkpoint
Stop at the checkpoint after the report. Do not start extra features, extra screens or new scope. Wait for the user to accept, send a delta or send back with rework. Do not report done before every acceptance test passes or is honestly marked failed. Report percentage, blocked and decision needed, then stop and wait.

