# Vortex V14 — Demo Script for Jatin

This script matches the app code on this branch, version **14.0.0**. Text in quotes is the exact wording in the app or the exact command. If a step is not live here, the line says **not built yet**.

The screenshots in the repo (`docs/screenshots/v14-slice1/`, `v14-slice2/`, `v14-slice3/`) are Linux fallback captures from the Electron fallback window under Xvfb. They are not Windows or Tauri captures.

## 1. Install and open on Windows (exact commands)

Run these in Windows PowerShell:

```powershell
git clone https://github.com/jgundara07-afk/vortex-app.git
cd vortex-app
npm install
npm link
vortex doctor
vortex install --all
vortex "a private galaxy music library"
```

Plain `vortex` opens the window empty. `vortex "idea"` opens it with the idea filled in.

The runnable window on this machine is the **Electron fallback** (labeled `ELECTRON FALLBACK` in the top bar). The Tauri window is unproven on Windows here. Optional Tauri build on Windows (not proven on this host): `npm run desktop:build` (needs Rust, MSVC build tools, WebView2).

Inside OpenCode after `vortex install --all`: `/vortex a bookings app for a barber shop`.

## 2. Worked example idea

Idea to type: **`a private galaxy music library`**

Use this answer for every question in the flow if you want a clean demo run.

### First line (screen 1)

- Heading: **"What do you want to build?"**
- Lede: **"Write it in plain English. One line is enough. Press Speak to dictate into this same box."**
- Type: `a private galaxy music library`
- Button: **"Show designs"** (starts the nine questions).

Voice note: the button is **"Speak"**. Voice is dictation into the same box. If speech is unavailable, the app says in one plain line: **"Voice input is not available here. Typing still works."** The voice path is **unproven on this machine** (headless Electron window); typing works.

### The nine questions (one at a time, exact wording)

1. **"What do you want to build?"**
   - Hint: "One or two sentences is enough."
   - Good answer: `a private galaxy music library`
2. **"Who is it for?"**
   - Hint: "A person or a group. Plain words."
   - Good answer: `Me first: someone who owns local music files and wants a calm library on a Windows desktop.`
3. **"What are the main things it should do?"**
   - Hint: "List the actions that matter most."
   - Good answer: `Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts.`
4. **"What should it look and feel like? Dump anything, links, colors, vibes, examples."**
   - Hint: "Colours, fonts, sites, moods. Anything goes."
   - Good answer: `Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings.`
5. **"What would make this successful?"**
   - Hint: "What done looks like for you."
   - Good answer: `I can import ten albums, make a playlist, play a track, and restart the app without losing anything.`
6. **"What should this absolutely not be?"**
   - Hint: "Bans and things it must never become."
   - Good answer: `No ads, no tracking, no piracy, no login wall.`
7. **"How technical are you? Beginner, Builder, Pro."**
   - Hint: "Pick one. Any answer works."
   - Good answer: click **"Builder"**.
8. **"How much time do you want to spend building?"**
   - Hint: "Pick one. Any answer works."
   - Good answer: click **"one day"** (choices: `one day`, `one weekend`, `one week`, `no rush`).
9. **"Optional specifics, collapsed inside their sections, not at the bottom."**
   - Hint: "Only fill this in if you already know. Not sure is fine."
   - Good answer: `Windows desktop first. Local files only for v1.`

Progress reads **"3 of 9"** on question 3. **"Not sure"** fills `Not sure` and always works. **"Back"** goes to the previous question. **"WHAT WE HEARD"** lists each question with the answer collected so far. Last button: **"See the readback"**.

### Readback (screen 3)

Heading: **"Here is what we heard"**. The paragraph is built from the answers:

> You want to build **a private galaxy music library** for Me first: someone who owns local music files and wants a calm library on a Windows desktop. It should Import local audio, make playlists, show album covers, play music, search tracks, keep all-time play counts. You want it to feel like Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings. Done means I can import ten albums, make a playlist, play a track, and restart the app without losing anything.

Sub-heading: **"Three biggest assumptions"**. Each is an editable box, changeable in place:

| Label | Default value shown |
| --- | --- |
| Platform | `Windows desktop window first; no login wall.` |
| Data | `Local files only in v1; nothing is sent to a server.` |
| Scope | `One day build: import, playlist, play, search, play counts.` |

Buttons: **"Looks right, check clarity"** and **"Change answers"**.

### Clarity board (screen 4, exact prompts and one-click answers)

Heading: **"What is clear, vague and missing"**.

| Badge | Prompt in app | Suggested answer for this demo | Button |
| --- | --- | --- | --- |
| **Clear** | **"What is clear from your answers?"** | `Build a private galaxy music library for Me first: someone who owns local music files and wants a calm library on a Windows desktop.` | **"Use this answer"** |
| **Vague** | **"What is still vague?"** | `Dark calm galaxy. Stars behind solid panels, purple accent, Space Grotesk headings` | **"Use this answer"** |
| **Missing** | **"What is missing?"** | `I can import ten albums, make a playlist, play a track, and restart the app without losing anything` | **"Use this answer"** |

One click changes the button to **"Accepted"**. Next button: **"Pick the look"**.

### Look library (screen 5)

Heading: **"Pick a base you can see"**. Category label for this idea: **Music**. The ranked 71-card library shows the top 3 with real screenshots, name, category and one-line why. For this idea: **Splice**, **Deezer**, **Apple Music** (all Music; no wrong category). Click **"Use this base"** on Splice (or any card). **"See all 71"** opens the full set. **"Undo pick"** appears after a pick. **"Next: font"**.

### Font specimens (screen 6)

Heading: **"Pick the type that says it"**. Four real specimens render in the actual typeface:

- **Space Grotesk + IBM Plex Mono** — click **"Use this font"** for this demo.
- **Archivo + IBM Plex Mono**
- **Instrument Sans + JetBrains Mono**
- **Fraunces + IBM Plex Mono**

Inter is banned as the default. **"Next: colour"**.

### Colour palettes (screen 7)

Heading: **"Pick a palette with real hex values"**. Pick **Galaxy Night** with **"Use this palette"**. The card shows measured contrast: **17.2:1 text** on ground and **5.0:1 accent** on ground, with hex values for ground, surface, ink, soft, accent and line. The other named palettes: **Warm Ledger**, **Paper and Ink**, **Signal Blue**, **Moss Studio**. **"Next: material and motion"**.

### Material, composition and motion (extra design screen)

Heading: **"Pick real values, not adjectives"**.

- Material: **Solid muted panels**, **Tactile star depth**, **Paper ledger** (real values listed, e.g. star depth: `120 stars, radius 0.6px to 1.8px, alpha 0.25 to 0.9, twinkle 3s to 6s, nebula 8% opacity`).
- Composition: **Left column**, **Split 5/7**, **Centered single column**.
- Motion: **Standard ease** (`200 to 300 ms, cubic-bezier(.2,.8,.2,1)`), **Fast snap**, **Slow settle**.

**"Next: taste cards"**.

### Taste cards (screen 8)

Heading: **"Choose what shapes the build"**. Each card shows what it does, performance cost, licence, and "Use it when". Core cards (7): **unslop** (heydamir/unslop, CC BY 4.0, credit heydamir), **Impeccable** (pbakaus/impeccable, Apache-2.0), **Dimensional Drawing** (enesozturk/dimensional-drawing, MIT), **shadcn/ui**, **GSAP** (No-charge licence), **Spectral.js** (MIT), **css-doodle** (MPL-2.0). Optional cards (9, user picks only): **Canvas UI**, **Liquid Glass**, **Looseleaf**, **Tegaki**, **Hairline**, **ascii.rest**, **GLSL Studies**, **Three.js**, **Anatomy**. Skipped and not offered: MapToPoster, Pixelcore, Cloud Lab. Turning a card on changes the plan and build prompt. Demo: keep unslop, Impeccable and Dimensional Drawing on, then **"Bring it together"**.

### Plan (screen 9)

Heading: **"Here is the plan you can trust"**. Rubric score shown in the box: **"47/50"**, **"Clears hero bar 45/50"**, **"No category below half · lowest 4/5"**. The plan lists base card, font, palette hex, material, composition, motion, taste cards, and the `.vortex/DESIGN.md` file status: **"Saved to <folder>/.vortex/DESIGN.md"**. For this demo: `Space Grotesk + IBM Plex Mono`, `Galaxy Night`, `Splice`, `Solid muted panels`. Buttons: **"Change taste cards"**, **"Change design"**, **"Open .vortex/DESIGN.md"**, **"Build this"**.

The design file screen shows the path **`.vortex/DESIGN.md`**, the saved status, and the full Markdown: base card, font pairing, palette hex values with measured contrast, material/composition/motion, taste cards, the nine answers and the quality bar. It is readable by the person and by any agent.

### Build lane pick (screen 10)

Heading: **"Build in your own folder"**. Hint: **"Show the folder first. Nothing is written before you say yes. Vortex writes .vortex/VORTEX-PROMPT.md and a snapshot, then runs one lane."** The folder is shown under **"PROJECT FOLDER"**; the button **"Yes, build in this folder"** gets the one yes. Lane select options, in order: **"OpenCode (first)"**, **"Claude Code"**, **"Codex"**, **"Freebuff"**, **"Custom command"**, **"Labeled stub lane (proof only)"**.

Each lane runs this exact command in the chosen folder. The prompt is one file, `.vortex/VORTEX-PROMPT.md`, and the command passes the instruction to read that file, so no shell quoting can lose content:

| Lane | Exact command line | Install line when the CLI is missing |
| --- | --- | --- |
| OpenCode | `opencode run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | `npm install -g opencode-ai` |
| Claude Code | `claude -p "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | `npm install -g @anthropic-ai/claude-code` |
| Codex | `codex exec "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | `npm install -g @openai/codex` |
| Freebuff | `freebuff run "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Install Freebuff from freebuff.com, then run `freebuff login` |
| Custom command | `<your command> "Read .vortex/VORTEX-PROMPT.md in full and follow it. Build only inside this project folder. Do not write outside it."` | Type the command in the Custom command box. |
| Labeled stub lane (proof only) | built-in stub runner (no CLI) | Built in. Proof only. It writes real files into the chosen folder. |

If a lane CLI is missing, the lane note says in plain English, for example: **"OpenCode is not installed. Vortex looked for the "opencode" command on your PATH. To install it: npm install -g opencode-ai"**. It never shows a stack trace. On this machine all four real CLIs are missing, so their live run is **not built yet here**; they are labeled refusal only. The labeled stub lane is the proven lane. Every lane's adapter exists in `desktop/electron/build-core.mjs`; the live OpenCode, Claude Code, Codex and Freebuff runs are **not built yet proven on this machine**.

For the demo on this machine, pick **"Labeled stub lane (proof only)"**, then **"Start build"**.

### Progress lines mid-run

Heading: **"Build in progress"**. Three stats: **"ELAPSED"**, **"CURRENT STEP"**, **"FILES CHANGED"**. Plain-English lines from real events, one per line: **"reading the folder"**, **"writing the plan"**, **"building the first screen"**, **"running tests"**, **"fixing a failing test"**, **"running tests"**, **"done. ready for your review."** Never raw JSON. **"Stop"** kills the process tree.

### Stop state

Heading: **"Stopped. Your folder is known."** The last line reads **"Stopped by you. Nothing else was run or written."** Below it: **"Stopped by you. The process tree was killed. Files written so far stay in the folder, and the snapshot before this run is ready for Undo."** Button: **"Start again"**.

### Screenshot checkpoint (before and after)

Heading: **"Look at what changed before you keep it"**. Left panel badge **"BEFORE"** shows the snapshot before the agent ran; right panel badge **"AFTER"** shows the first screen. Below is the file list with **added**, **changed**, **removed** tags and the diff count. The snapshot lives in `.vortex/snapshots/<turn>/` with hashes in `manifest.json`.

- **"Keep"** → **"Kept. The build stays in your folder."**
- **"Send back"** opens the note box. Label **"ONE LINE TO SEND BACK"**. Demo note: `Make the heading shorter and keep the purple accent.` Button **"Send this back"**. Status: **"Sent back. One more pass starts with your note and the diff."** The note plus the diff becomes the next turn's prompt in the same folder.
- **"Undo"** restores the snapshot by hash. Result heading: **"Undone. Every file hash matches the snapshot."** It prints **"2 files restored · 8 added files removed · 2 hashes verified · mismatches: 0"** for the proof run. This works for any lane, not only the stub.
- **"History"** opens the numbered history. **"See what exists now"** opens the finished state.

### History list

Heading: **"Reopen any turn by its snapshot"**. Each row shows the number, turn, lane, snapshot id (for example `snap-cb75769cb9`), status, files changed and note. Button: **"Reopen this turn"** restores that snapshot by hash. `.vortex/history.json` keeps every step.

### Export panel

Heading: **"Hand it to the CLI you already use"**. Tabs: **Codex**, **Claude Code**, **OpenCode**. Exact file names:

| Tool | Export file | Exact command to run next |
| --- | --- | --- |
| Codex | `AGENTS.md` | `cd "<folder>" && codex` |
| Claude Code | `CLAUDE.md` | `cd "<folder>" && claude` |
| OpenCode | `OPENCODE.md` | `cd "<folder>" && opencode` |

Button: **"Export AGENTS.md"** (or `Export CLAUDE.md` / `Export OPENCODE.md`). The file contains the idea, the nine answers, the design values from `.vortex/DESIGN.md`, the plan and the next three steps. Then open the tool and say: **"Read AGENTS.md and do the next three steps."** In the app, the one next command is shown as `cd "<folder>" && codex`.

### Finished state

Heading: **"The idea is now a real folder"**. Lede: **"No confetti. Here is exactly what exists, where it is, and the one command to run next."** Sections: **"What exists now"** (file list), **"Where the folder is"** (folder path), **"The one next command"**: `cd "<folder>" && codex`. Buttons: **"Export again"**, **"Open history"**, **"Show DESIGN.md"**.

## 3. Demo path to click (short version)

1. `vortex "a private galaxy music library"`
2. **Show designs** → answer the nine questions with the answers above → **See the readback**.
3. **Looks right, check clarity** → click **Use this answer** on each of the three cards → **Pick the look**.
4. **Use this base** on Splice → **Next: font** → **Use this font** on Space Grotesk → **Next: colour** → **Use this palette** on Galaxy Night → **Next: material and motion** → **Next: taste cards**.
5. **Bring it together** → show the **47/50** score and `.vortex/DESIGN.md` → **Build this**.
6. Show the folder and click **Yes, build in this folder** → choose **Labeled stub lane (proof only)** → **Start build** → show plain-English progress and **Stop** → **Start again** → show the screenshot checkpoint before and after → **Keep**, **Send back**, **Undo**, **History**, **Export**, **See what exists now**.

## 4. What is real today and what is not

| Item | State |
| --- | --- |
| Idea → nine questions → readback → clarity board → look/font/colour/material/motion → taste → plan → build → checkpoint → history → export → finished | Built, runs in the Electron fallback window |
| `.vortex/DESIGN.md` written by the plan screen and shown on the design screen | Proven through Electron IPC |
| 10-brief design eval | Proven headless: 10/10 top pick relevant, 0 wrong-category top 3 |
| Rubric of 50 | Printed in plan UI and proof log: 47/50, lowest category 4/5 |
| Labeled stub lane (real files, real events, Stop, snapshot, Undo) | Proven headless in `scripts/slice3-proof.mjs` and `tests/build-loop.test.ts` |
| Undo restores every file hash from the snapshot | Proven: agent edit + extra file, undo, every hash matches; restored count printed |
| Prompt file `.vortex/VORTEX-PROMPT.md` | Proven written by the build step; carries idea, nine answers, readback, clarity, DESIGN.md, taste cards, rubric |
| Export to `AGENTS.md`, `CLAUDE.md`, `OPENCODE.md` | Proven headless in the proof script |
| Live OpenCode / Claude Code / Codex / Freebuff lanes | Not built yet proven on this machine (none installed); clear refusal text proven; adapters exist |
| Live screenshot capture of a built app after a real agent run | Not built yet; the AFTER panel is a live preview of the chosen design |
| Real screenshot of the agent's screen inside checkpoint | Not built yet (stub shows the live preview panel) |
| Voice dictation | Unproven on this machine; plain fallback line shown and typing works |
| Tauri window and Windows run | Unproven on this machine; Electron fallback is runnable |
| Screenshots on GitHub | Binary commit blocked on this VM; PNGs are local only (exact error in the report) |
