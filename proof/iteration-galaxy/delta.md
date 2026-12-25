# VORTEX ITERATION DELTA 1 - Galaxy Music Library

You are the coding agent for this build. This is a delta, not a full rebuild. Read this delta in full, plus .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md and .vortex/VORTEX-SPEC.md. Apply only this delta. Do not compress or summarize it.

## Current state
Project: Galaxy Music Library. Category: music. Current definition-of-done percentage: 70%.
Files and context read before this delta: .vortex/vortex-session.json, .vortex/VORTEX-PROMPT.md, .vortex/REFERENCES.md.
No previous report file was found. Percentage is the labeled estimate from the session.

## Your simple words (verbatim, do not rewrite them)
- Not like: the galaxy view is distracting
- Change: make the list calmer
- Add or improve: sort by most played

## Translated specifics
1. Galaxy Theme: lower the visual noise. Remove constellation lines from the content area entirely. Twinkle period 5s to 8s, star alpha range .18 to .65, parallax capped at 4px, nebula opacity capped at 6 percent behind one corner only. Galaxy Theme stays an optional view behind a toggle; List Library is never overlaid.
2. List Library: calm the rhythm. Row height 60px, body 14px with line-height 1.5, meta labels 12px mono at 0.04em, soft text #A99BC7, at most one uppercase label per section. Remove repeated counts and filter pills from the list header. Keep one primary search field and one sort control.
3. Add a Most played sort option to List Library. Reuse the existing plays table: ORDER BY COUNT(plays.id) DESC, tracks.title ASC. No new table, no migration. Sort control keyboard reachable, remembers the last choice in settings, and falls back to title order when there are zero plays.

## Files and components likely touched
- src/features/galaxy/GalaxyCanvas.tsx
- src/features/galaxy/galaxy.css
- src/features/library/LibraryList.tsx
- src/features/library/LibraryRow.tsx
- src/styles/tokens.css
- src/features/library/SortControl.tsx
- src/features/library/libraryQueries.ts
- src/features/stats/queries.ts

## Exact tokens and numbers
- star alpha .18 to .65
- twinkle 5s to 8s
- parallax max 4px
- nebula opacity 6 percent
- panel surface #1B1530 at 96 percent
- row height 60px
- body 14px/1.5
- meta 12px mono
- soft #A99BC7
- uppercase labels max 1 per section
- spacing 16px/24px
- control radius 8px
- focus ring 2px #C9A7EB

## Keep exactly
- Bottom player bar, queue, shuffle and seek
- Playlists and playlist order
- Import flow with legal confirm, dedupe and rollback
- Library data: tracks, albums, plays and stats totals
- Metadata editor with the 90 confidence rule
- Accepted palette, font pairing and material tokens

## Do not touch
- Anti-slop block and every ban in it
- Colour tokens not named in this delta
- Data schema and migrations unless named above
- Accepted recommendations listed in Keep exactly
- Stack choice and build commands
- Player bar height and playback engine

## Remove (delete these replaced lines, do not leave both)
- Constellation lines across the list content.
- Galaxy overlay on the primary list view.
- Repeated track counts in the list header.
- Filter pill row when fewer than 20 items.
- Nothing removed.

## Add
- Optional Galaxy Theme toggle with calmer motion timing.
- Calmer row rhythm at 375 and 1440.
- Most played sort using the existing plays data.

## Acceptance checks
1. List Library renders with no lines crossing text at 1440 and 375.
2. Galaxy Theme twinkle and parallax use the new values and stop under prefers-reduced-motion.
3. List rows measure 60px and text uses the new sizes.
4. Screenshot at 1440 and 375 shows one header action and no repeated counts.
5. Sort by Most played orders tracks by play count descending and title as tie-breaker.
6. Stats totals stay unchanged after sorting; existing playlists and import flows still pass their tests.
7. Run npm run typecheck, npm test and npm run build. Each exits 0.
8. Take new screenshots at 1440 x 900 and 375 x 812 and score the visual rubric again. Fix deltas with a maximum of 3 visual passes.
9. Include Keep exactly items in the regression check and prove each one still works.

## Anti-slop block (still law)
Reference first, named source, adapt not clone identity or logos. Tokens are law: exact hex, type, radius, spacing. One focal point per screen, one accent, hierarchy before decoration. Real content and real data, no placeholders, no invented facts, stats, authors, or users. Plain labels, no technical jargon in front, no dot-separated clutter text, no tiny clutter labels, no ghost attractor copy, no Challenge or What I Built headings. No generic purple-blue gradients, no glassmorphism everywhere, no glow that hurts readability, no emoji icons, no default SaaS cards, no dense settings wall. Every screen has empty, loading, error, success states. Motion has intent, timings, reduced-motion behavior. Mobile 375, tablet 768, desktop 1440, keyboard and accessibility required. Screenshot at 375 and 1440, delta review maximum 3 passes. Acceptance commands and tests required. Loop-end checkpoint, report percentage, blocked, decision needed, then stop and wait.

## Checkpoint
Compare before and after screenshots at 1440 and 375 and state what changed in plain English. Report: files changed, commands with exit codes, acceptance checks pass or fail, visual rubric scores, final delta list, percentage before and after against the definition of done, blocked items, decision needed. Then stop and wait. Do not start extra scope. Do not compress this delta.

