# PRD: Galaxy Music Library

## Problem
build a private music app to own music, import local audio files and YouTube links into owned files, instant stream, playlists, album covers, metrics and all-time streams, intuitive as Spotify or Apple, desktop app, not piracy, beginner, one day, Navidrome heard of as reference, look like space, dark calm galaxy cluster of stars holding music that glows, private only, Windows for now, YouTube allowed, budget 1000 MP3s, offline phone nice later, metadata fixing yes, galaxy theme not main view, metrics private, custom build easiest standalone. The build exists to solve that in one working path.

## Users
music lovers who want to own their music. Skill level: Beginner. Time budget: one day.

## Goals and success
Goal: A private desktop app that imports owned audio and allowed links, streams instantly, keeps playlists and private stats, and makes metadata easy to fix. Success: a beginner can add, play, find and sort loved music in one day, with a budget of 1000 tracks and all data private on this machine.
Look direction: space, dark calm galaxy cluster of stars holding music that glows.

## Journeys
1. Add Music: Add files or an allowed link to the library.
2. List Library: Open a track or album.
3. Galaxy Theme: Return to list view.
4. Album: Play album.

## Requirements
Screens in scope: Add Music, List Library, Galaxy Theme, Album, Playlist, Search, Now Playing, Stats, Settings, Metadata Editor.
Main features: import local audio files and allowed YouTube links into owned files, instant stream, playlists, album covers, search and sort, private play and all-time stream metrics, metadata fixing, optional galaxy theme with list primary, settings and backup.
- Add Music: Add files or an allowed link to the library. States: empty shows drop zone and link field, loading shows import progress with count, error names the failed file and reason, success shows added count and dedupe count.
- List Library: Open a track or album. States: empty action Add Music, loading skeleton rows, error names missing folder, success shows tracks.
- Galaxy Theme: Return to list view. States: empty hidden behind list, loading draws star canvas, error falls back to list, success shows clusters.
- Album: Play album. States: empty action Add Music, loading cover placeholder, error names missing cover, success shows tracklist.
- Playlist: Play playlist. States: empty action Create playlist, loading skeleton, error names failed add, success shows tracks.
- Search: Play the selected result. States: empty shows recent items, loading shows inline spinner, error shows retry, success shows results.
- Now Playing: Play or pause. States: empty action Pick a track, loading waits for audio, error names unreadable file, success shows queue.
- Stats: Return to library. States: empty shows zero plays, loading skeleton, error keeps last saved numbers, success shows all-time streams.
- Settings: Save changes. States: empty shows defaults, loading saves, error names invalid folder, success confirms saved.
- Metadata Editor: Save fixed metadata. States: empty action Pick a track, loading probes tags, error names unreadable tag, success shows saved tags.

## Non-functional requirements
- Works at 375, 768 and 1440 with no sideways scroll.
- Keyboard path for the main task, visible 2px focus ring, labels on every control, alt text on images.
- Contrast: ink on ground above 12:1, soft on ground above 7:1.
- Storage stays local to this machine unless the user asks for accounts. Performance budgets are numbered in the developer prompt.

## Constraints
- Platform: Windows desktop for now.
- Anti-vision: not piracy, public sharing, social feed, recommendation algorithm, fake data.
- Time budget: one day. Skill: Beginner.

## Open questions
- Who opens this first? We will build for the main person you name. Chosen default: just me, private use.

## Out of scope
- Not piracy, public sharing, social feed, recommendation algorithm, fake data.
- No accounts, payments, social feed or public sharing unless named in Requirements.
- No native mobile app in version one.
- No public sharing, no social feed, no recommendation algorithm, no piracy.

## Decision log
- Category: Music.
- Design reference: Deezer (https://www.deezer.com).
- Stack: Tauri, React, TypeScript, Tailwind, Zustand, TanStack Query, Radix, Motion, Canvas, SQLite.
- Palette: Galaxy night.
- Skill and time: Beginner, one day.

