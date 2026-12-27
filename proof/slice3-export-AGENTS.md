# AGENTS.md — exported by Vortex

This file was written by Vortex so the work is never trapped in Vortex.

## Idea
a private galaxy music library

## The nine answers
- What do you want to build? a private galaxy music library
- Who is it for? Me first: someone who owns local music files and wants a calm library on a Windows desktop.
- What are the main things it should do? Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.
- Look and feel: Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.
- Done means: I can import ten albums, make a playlist, play a track, and restart the app without losing anything.
- Never: No ads, no tracking, no piracy, no login wall.
- Skill: Builder
- Time: one day
- Optional specifics: Windows desktop first. Local files only for v1.

## Design values (from .vortex/DESIGN.md)
# Vortex design

File: .vortex/DESIGN.md

Idea: a private galaxy music library

## Base card
- Splice (Music)
- Why: Searchable sound library with playable waveform rows.
- Source: https://splice.com
- Tokens: ground #0B0B10, surface #14121F, ink #F2F0EA, accent #A855F7, line #2A2738

## Font
- Space Grotesk + IBM Plex Mono
- Display: Space Grotesk; label: IBM Plex Mono, monospace
- Why: Geometric display with personality. Mono labels stay calm. Fits a dark space mood without the default.

## Colour
- Galaxy Night: ground #0B0B10, surface #14121F, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738
- Text contrast: 17.2:1 on ground; 5:1 accent on ground
- Mood: Quiet deep space with one tyrian accent.

## Material, composition and motion
- Material: Solid muted panels — Surface #14121F at 96%, 1px line #2A2738, radius 8px, shadow 0 8px 24px rgb(0 0 0 / 28%)
- Composition: Left column — max-width 1120px, 12-column grid, 32px gutter, 48px page margin
- Motion: 200 to 300 ms, cubic-bezier(.2,.8,.2,1)

## Taste cards
- unslop (heydamir/unslop, CC BY 4.0): Removes generic AI layout habits and filler blocks. Credit heydamir.
- Impeccable (pbakaus/impeccable, Apache-2.0): Design taste rules for type, spacing and polish.
- Dimensional Drawing (enesozturk/dimensional-drawing, MIT): Layered shadows and depth for cards and objects.

## Answers
- What do you want to build? a private galaxy music library
- Who is it for? Me first: someone who owns local music files and wants a calm library on a Windows desktop.
- What are the main things it should do? Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.
- What should it look and feel like? Dump anything, links, colors, vibes, examples. Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.
- What would make this successful? I can import ten albums, make a playlist, play a track, and restart the app without losing anything.
- What should this absolutely not be? No ads, no tracking, no piracy, no login wall.
- How technical are you? Beginner, Builder, Pro. Builder
- How much time do you want to spend building? one day
- Optional specifics, collapsed inside their sections, not at the bottom. Windows desktop first. Local files only for v1.

## Quality bar
Score each item 0 to 5. Normal screen bar: 42/50. Hero screen bar: 45/50. No category below half.

## Plan
Build the first working screen for the private galaxy music library. Core actions: import local audio, make playlists, play music. Done means importing ten albums, making a playlist, playing a track and reopening without losing data.

## Next three steps
1. Open index.html and check the first screen on desktop and phone widths.
2. Replace the sample content with your real data.
3. Run the primary action end to end and fix what fails.
