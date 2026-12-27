# Morning pack — Vortex 14.0.0

## What this is

Vortex turns a rough idea into a plan, a design file and a build inside a folder you choose.
It asks nine plain questions, finds a look you can see, writes `.vortex/DESIGN.md`, then runs one build lane and shows what changed.
You can undo any turn, edit the build with one messy dump, and hand the folder to Codex, Claude Code or OpenCode.

## What got built overnight

- The window and the whole flow: idea, nine questions, readback, clarity board, look, font, palette, material, taste cards, plan, build, edit, history, export. **Proven on this machine** in the Electron fallback window on Linux.
- `vortex doctor`: Node, PATH, library, build folder, CLI lanes with versions, design file, snapshot folder, last turn. Each row PASS, MISSING or BLOCKED with a one-line fix. **Proven on this machine.**
- Two full runs on the labeled stub lane with real folders: lossless music library and barber booking. Each made 4 files, a 5-part edit, 5 delta cards, a 5/5 linter PASS, hash-verified Undo and 3 export files. **Proven on this machine.**
- Clean install in a fresh temp home: clone, install, link, `vortex --version` 14.0.0, doctor, install adapters, open the window. **Proven on this machine** (Linux fallback; see `proof/slice5-install.txt`).
- Ending screen with eight real agent states, ranked next moves, one-dump edit turn, delta cards, `SENT.md`, Undo by hash. **Proven on this machine.**
- OpenCode, Claude Code, Codex and Freebuff lanes and their `/vortex` adapters: the code is real and a missing CLI refuses cleanly. No live CLI run yet. **Not built** as a proven live run on this machine.
- Tauri desktop window, Windows run, voice dictation. **Needs your Windows PC** / not proven here.
- Screenshots in the repo: Linux fallback captures, local only. PNG pushes to GitHub are closed. **Not built** on GitHub.

## Install and open on Windows (PowerShell, one line each)

```
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex --version
vortex doctor
vortex install --all
vortex "a private galaxy music library"
```

`vortex --version` must print `14.0.0`. `vortex doctor` must show no BLOCKED row; MISSING CLI lanes are fine until you install them.
Plain `vortex` opens the window empty. Run `vortex doctor` inside the folder you want to build in.

## One demo idea to try

Start with:

```
vortex "a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless"
```

Answers to type, in order:

1. **What do you want to build?**
   `a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless`
2. **Who is it for?**
   `Me first: someone who keeps a private lossless music collection on a Windows desktop and wants to know what each file really is.`
3. **What are the main things it should do?**
   `Catalogue my own lossless files, show where each metadata field came from, tell me which files are fake lossless, play tracks, search by artist and album.`
4. **What should it look and feel like? Dump anything, links, colors, vibes, examples.**
   `Dark calm observatory. Stars behind solid panels, purple accent, Space Grotesk headings, mono labels for metadata.`
5. **What would make this successful?**
   `I can scan twenty albums, see the source of every metadata field, flag at least one fake lossless file, and reopen with everything saved.`
6. **What should this absolutely not be?**
   `No ads, no tracking, no uploads, no login wall, no guessing a field source.`
7. **How technical are you? Beginner, Builder, Pro.** — click **Builder**.
8. **How much time do you want to spend building?** — click **one day**.
9. **Optional specifics, collapsed inside their sections, not at the bottom.**
   `Windows desktop first. Local files only for v1. Read metadata from tags and file headers.`

Clarity board: click **Use this answer** on each card.
- **What is clear from your answers?** → `Build a private galaxy music library that catalogues my own lossless files, shows where each metadata field came from, and tells me which files are fake lossless for Me first: someone who keeps a private lossless music collection on a Windows desktop and wants to know what each file really is.`
- **What is still vague?** → `Dark calm observatory. Stars behind solid panels, purple accent, Space Grotesk headings, mono labels for metadata`
- **What is missing?** → `I can scan twenty albums, see the source of every metadata field, flag at least one fake lossless file, and reopen with everything saved`

Picks:
- Category **Music**. Base card: **Splice** (top three: #1 Splice, #2 Apple Music, #3 Native Instruments). Click **Use this base**.
- Font: **Space Grotesk + IBM Plex Mono**. Click **Use this font**.
- Palette: **Galaxy Night** (accent `#A855F7`). Click **Use this palette**.
- Material: **Solid muted panels**. Composition: **Left column**. Motion: **Standard ease**.
- Taste cards: keep **unslop**, **Impeccable**, **Dimensional Drawing** on. Click **Bring it together**.
- Plan shows **47/50**, clears hero bar 45/50, lowest 4/5. Click **Build this**.
- Build lane: pick **Labeled stub lane (proof only)** on this machine. It writes 4 files: `app.js`, `check.mjs`, `index.html`, `styles.css`.

One-dump text for the edit turn (type it exactly, then **Split into parts**):

```
Keep the purple accent and the Space Grotesk font. Make the hero heading bigger. Make the spacing calmer. Add a search box on the first screen. Drop the sample panel paragraph.
```

Chips for the five parts: `keep`, `bigger`, `calmer`, `different`, `drop`. Then **Build delta cards (5 parts)** → **Preview SENT.md prompt** (shows `.vortex/SENT.md` and **5 of 5 claims point at something that exists. PASS**) → **Run this edit turn** with the labeled stub lane.

## What to point at on each screen

- **Idea:** the idea box and **Show designs**; one line is enough.
- **Nine questions:** the progress count, **Back**, and **WHAT WE HEARD**; answers are kept, nothing is lost.
- **Readback:** the paragraph built from your own words and the three editable assumptions.
- **Clarity board:** Clear, Vague and Missing; click **Use this answer** and the button turns **Accepted**.
- **Look library:** **Music**, the top three real screenshots, and why Splice is first.
- **Font:** the four real specimens; **Use this font** on Space Grotesk + IBM Plex Mono.
- **Colour:** **Galaxy Night** with real hex values and measured contrast.
- **Material, composition and motion:** real values, not adjectives; **Standard ease** is 200 to 300 ms.
- **Taste cards:** which cards shape the build, their licence and cost; keep unslop, Impeccable, Dimensional Drawing.
- **Plan:** **47/50**, **Clears hero bar 45/50**, and `.vortex/DESIGN.md` saved in your folder.
- **Design file:** the full Markdown an agent will read.
- **Build lane pick:** the folder path and the lane list; nothing is written before **Yes, build in this folder**.
- **Build progress:** plain-English steps, elapsed time, files changed; **Stop** kills the process tree.
- **Checkpoint:** BEFORE and AFTER side by side, file list with added/changed/removed, **Keep**, **Send back**, **Undo**.
- **Ending screen:** eight agent boxes with real states, then **Next moves, ranked and real**.
- **Edit dump:** one messy box, **Split into parts**, five chips, five delta cards showing target and what will not change.
- **SENT.md prompt:** the saved path `.vortex/SENT.md` and the linter result **5 of 5 claims point at something that exists. PASS**.
- **History:** every turn with snapshot id, delta, **Undo turn-002** and **Reopen this turn**.
- **Export:** `AGENTS.md` for Codex, `CLAUDE.md` for Claude Code, `OPENCODE.md` for OpenCode, and the exact next command.
- **Finished:** what exists now, where the folder is, and the one next command.

## Three known limits

1. No live coding CLI was run on this machine: OpenCode, Claude Code, Codex and Freebuff are clear refusals; only the labeled stub lane is proven end to end here.
2. Windows, the Tauri window and voice dictation are not proven; the runnable window here is the Electron fallback on Linux. Windows should run the same commands, but it is untested.
3. Screenshots are local Linux fallback captures only; PNG pushes to GitHub are closed. The ending screen is shown at 1440x900 and 375x812 in local files.

## Next three things worth building, ranked

1. Prove one live CLI lane end to end (OpenCode first) so the edit turn and Undo run against a real agent, not only the labeled stub.
2. Run this install list on Windows and compile the Tauri window, then fix whatever breaks.
3. Wire voice dictation into the idea box and the one-dump edit box, with the plain fallback line already in place.
