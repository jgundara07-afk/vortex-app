# VORTEX BUILD PROMPT

Idea: a private galaxy music library

Build only inside this project folder. Do not write outside it. Do not delete .vortex/.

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

## Readback
You want to build a private galaxy music library for yourself.

## Clarity board
- Clear: Private music library for your own files.
- Vague: Dark calm galaxy look.
- Missing: Import ten albums, make a playlist, play a track, reopen.

## Plan
Build the first working screen for the private galaxy music library. Core actions: import local audio, make playlists, play music. Done means importing ten albums, making a playlist, playing a track and reopening without losing data.

## Edit turn from .vortex/SENT.md
# VORTEX EDIT TURN — from .vortex/SENT.md

Dump from the person:
Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Make the spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.

## Parts and reactions
### 1. Keep the purple accent and the Space Grotesk font
- Reaction: keep
- Will change: Keep accent #A855F7, font Space Grotesk in .vortex/DESIGN.md.
- Target: .vortex/DESIGN.md (accent #A855F7, font Space Grotesk)
- Will not change: Every other file and design value stays the same.

### 2. Make the hero heading bigger
- Reaction: bigger
- Will change: Make bigger in styles.css: Make the hero heading bigger.
- Target: styles.css
- Will not change: Palette hex values, font, copy and every other file stay the same.

### 3. Make the spacing calmer
- Reaction: calmer
- Will change: Make calmer in styles.css: Make the spacing calmer.
- Target: styles.css
- Will not change: Layout grid, palette hex values, font and every other file stay the same.

### 4. Add a search box on the first screen
- Reaction: different
- Will change: Change in index.html: Add a search box on the first screen.
- Target: index.html
- Will not change: Palette hex values, font, material and every other file stay the same.

### 5. Drop the sample panel paragraph
- Reaction: drop
- Will change: Remove from index.html: Drop the sample panel paragraph.
- Target: index.html
- Will not change: The heading, the primary action and every other file stay the same.

## Rules for this turn
1. Read .vortex/SENT.md and .vortex/DESIGN.md in full.
2. Change only the targets listed above. Do not touch files that are not listed.
3. Run the check you can run. Stop after one pass and wait for the screenshot checkpoint.


## Design values from .vortex/DESIGN.md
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

## Chosen taste cards
- unslop (heydamir/unslop, CC BY 4.0): Removes generic AI layout habits and filler blocks. Credit heydamir. Cost: No runtime cost: lint and copy rules only.
- Impeccable (pbakaus/impeccable, Apache-2.0): Design taste rules for type, spacing and polish. Cost: No runtime cost: checklists and CSS rules.
- Dimensional Drawing (enesozturk/dimensional-drawing, MIT): Layered shadows and depth for cards and objects. Cost: Low: CSS transforms and shadows only.

## Quality rubric of 50
Score each item 0 to 5. Normal screen bar: 42/50. Hero screen bar: 45/50. No single category below half (2.5).
Motion is 200 to 300 ms, cubic-bezier(.2,.8,.2,1).
- Focal point: target 5/5. One primary action on each screen.
- Type character: target 5/5. Chosen pairing is rendered in its real typeface.
- Spacing rhythm: target 4/5. Spacing uses a 4px scale and one rhythm.
- Alignment: target 5/5. Edges share one column grid.
- Clipping and overlap: target 5/5. No text under 12px and no clipped buttons.
- Empty space: target 5/5. Side space is used by a real second column or removed.
- Copy clutter: target 4/5. Short labels only; no filler paragraphs.
- Material depth: target 5/5. Material values are explicit in DESIGN.md.
- Background layer: target 5/5. Background is flat or star depth, never a blob.
- Chrome craft: target 4/5. Focus rings and chrome match palette tokens.
Current score: 47/50.

## Rules for this turn
1. Read this file fully before you write anything.
2. Write the plan, then build the first screen in the chosen look, font, palette and material.
3. Run the checks you can run. Fix failures. Never show raw JSON to the person.
4. Stop after one working pass and wait for the screenshot checkpoint.
