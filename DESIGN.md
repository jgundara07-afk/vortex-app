# VORTEX redesign — DESIGN.md

Status: built on branch `redesign/simple-wizard` (legacy UI kept on `main`). Rewritten 2026-12-24 for the suite look; numbers synced to the code on 2026-12-24.
Source of truth for numbers: `src/styles/index.css`, `src/content/references.ts`, `src/components/LoopMap.tsx`. If this file and the CSS disagree, fix both in the same change.

Related: [`AGENTS.md`](AGENTS.md), [`docs/ARCHITECT.md`](docs/ARCHITECT.md), [`refs/README.md`](refs/README.md), [`knowledge.md`](knowledge.md).

---

## 1. The idea in one paragraph

Vortex is a quiet tool for a loud job: turning a fuzzy idea into one exact markdown spec. The default field is near-black `#100b10` with warm white `#f4eee4` text. A light theme swaps the field for warm paper and the text for ink. Tyrian purple `#7a345b` means “this is a decision” on every screen: the primary button, the selected card, the on-toggle, the chosen chip, the progress fill. A softer purple pulse `#c58bb0` means “verified / done / measured”. Dim text and dim dots mean “waiting”. Everything else is a hairline, a 4px corner, and a flat card. No gradients, no blur, no glow, no mascot.

## 2. Colour

### 2.1 Tokens

Defined on `:root` (dark, default) and `html[data-theme='light']` in `src/styles/index.css`.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#100b10` | `#f6f1e8` | Page field, sticky wizard footer strip |
| `--panel` | `#161016` | `#fffaf2` | Dialog card |
| `--panel-2` | `#1c141c` | `#efe7da` | Log footer, selected card fill |
| `--card-bg` | `#161016` | `#fffaf2` | Flat cards (`.vx-card`, ticket, log panel, side card) |
| `--text` | `#f4eee4` | `#1c0d16` | Primary text, orchestrator disc fill |
| `--dim` | rgba(244,238,228,.58) | rgba(28,13,22,.62) | Waiting/idle labels, future rail items, helper names before work |
| `--muted` | rgba(244,238,228,.72) | rgba(28,13,22,.72) | Ledes, eyebrows, secondary lines |
| `--placeholder` | rgba(244,238,228,.55) | rgba(28,13,22,.64) | Placeholders inside wells (≥ 4.5:1 measured) |
| `--rule` | rgba(244,238,228,.14) | rgba(28,13,22,.14) | Hairlines, card borders, row dividers, orbit guide |
| `--rule-strong` | rgba(244,238,228,.42) | rgba(28,13,22,.52) | Control borders (≥ 3:1 measured), waiting edges and ticks, toggle boxes, scrollbar thumb |
| `--well` / `--well-deep` | text 3.5% / 7% | ink 3.5% / 7% | Inputs, helper disc fill / focused field, select fill |
| `--hover` | text 6% | ink 5% | Hover wash, active log row |
| `--decision` | `#7a345b` | `#7a345b` | Decisions: primary button fill, on toggle, pressed segment, selected chip, progress fill, active helper disc, thumb |
| `--decision-hi` | `#8c4169` | `#69294c` | Primary button hover |
| `--decision-rule` | `#b06b93` | `#7a345b` | Border on decision fills and selected cards |
| `--pulse` | `#c58bb0` | `#7a345b` | Verified/done/measured: pulse ring, done badges, done ticks, done edges, completed rail marks, parsed status, tags, focus |
| `--on-pulse` | `#1c0d16` | `#f4eee4` | Check glyph inside a verified badge |
| `--on-decision` | `#f7f1e8` | `#f7f1e8` | Text/glyph on a decision fill |
| `--focus` | `#c58bb0` | `#7a345b` | 2px focus-visible outline (≥ 3:1 measured) |
| `--focus-halo` | rgba(197,139,176,.28) | rgba(122,52,91,.22) | 3px soft ring on focused well/select |
| `--radius` | `4px` | `4px` | Every corner |
| `--grain-opacity` | `.05` | `.06` | Fixed 200px monochrome noise overlay |

Shared constants: `--tyrian #7a345b`, `--tyrian-hi #8c4169`, `--on-decision #f7f1e8`, `--radius 4px`. Fonts: `--display` Fraunces, `--sans` Inter, `--mono` IBM Plex Mono.

Quick answers in the built-in reference pack (Quiet paper, Swiss grid, Warm ledger, Night instrument) are product content inside the exported spec, not the app's own palette. Do not use them for Vortex chrome.

### 2.2 Colour rules

- Tyrian fills only real choices: primary buttons, active toggle boxes, pressed segments, selected cards, chosen chips, decision tags, progress fill, mode thumb, the active helper disc.
- Pulse marks only verified, done or measured state: pulse ring, done badge, done ticks, done edges, completed rail marks, “Verified” legend, the parsed-answers status line, measured turn counts on pace cards, the “Tested” bullet dots. The `Local stub` tag stays tyrian (it is a stated fact, not a success).
- Dim marks waiting: helper names before work, waiting ticks, future rail items, disabled buttons (opacity .42).
- Never use colour alone. State also carries a word (`VERIFIED`, `WORKING`, `WAITING`), a checked box, a badge shape, a tick count or a check mark.
- Measured with `scripts/contrast-audit.mjs` (headless Chromium, 8 states × 2 themes × 2 viewports = 32 screens, 3,860 text nodes, 50 unique text pairs): the lowest text pair is 4.95:1; 172 sampled control borders and focus indicators (every visible occurrence of each control selector, plus focus rings on the primary button, toggle box, text well and select; disabled controls skipped) have a lowest value of 3.59:1, all ≥ 3:1; 11px text is the floor anywhere on screen. Re-run `npm run check:contrast` after any token or component colour change.

## 3. Type

Three families from Google Fonts (`index.html`): **Fraunces** (display, 400–600), **Inter** (UI and body, 400–600), **IBM Plex Mono** (eyebrows, labels, counts, file names, 400–600).

| Role | Size / details |
|---|---|
| Question heading `.vx-h1` | Fraunces 500, 56px desktop / 36px phone, line-height 1.04 / 1.08, tracking −0.02em, `text-wrap: balance` |
| Page heading `.vx-h1--sm` (review, interop) | 46px desktop / 32px phone |
| Ticket title `.vx-ticket__title` | Fraunces 500, 38px desktop / 30px phone |
| Stage title `.vx-stage__title` (loop) | Fraunces 500, 40px desktop / 32px phone |
| Section title `.vx-section__title` (interop) | Fraunces 500, 30px desktop / 25px phone |
| Dialog title `.vx-modal__title` | Fraunces 500, 28px, line-height 1.1 |
| Look card name `.vx-look__name` | Fraunces 500, 22px desktop / 21px phone |
| Lede `.vx-lede` | Inter 400, 18px desktop / 16px phone, `--muted`, max 64ch |
| Body / answer text | Inter 400, 16px, line-height 1.5 |
| Field text `.vx-well` | Inter 400, 20px desktop / 17px phone; title well `.vx-well--title` is Fraunces 500 32px / 26px, 76px / 64px tall |
| Toggle title / line | Inter 16px / 13.5px; question row 15.5px; log sentence 14.5px |
| Field label `.vx-label` | IBM Plex Mono 500, 12px, uppercase, tracking .14em, `--muted` |
| Eyebrow `.vx-eyebrow` | IBM Plex Mono 500, 12px, uppercase, tracking .16em, `--muted` |
| Tiny mono meta | IBM Plex Mono 500, 11px minimum (counts, tags, ticket labels 11.5px, percent) |
| Buttons | Inter 500, 15px; primary/ghost 52px tall (48px at ≤ 520px); `--sm` 42px, 13.5px; quiet/`--xs` 13–14px underlined |
| Map labels | Fraunces 500: desktop helper 14px, orchestrator 19px, state 11px mono; compact helper 11px, orchestrator 14px, no state line |

Text is never smaller than 11px (`layoutAudit` in the e2e suite and `qa-shots.mjs` enforce it on every screen they visit).

## 4. Shape, spacing and layout

- Corners: 4px on buttons, fields, cards, chips, pace/look cards, mode slider, dialog; 3px on tags, toggle boxes, segment buttons, mode buttons and chips' remove target; 2px on quiet text buttons. Circles are reserved for the loop map, legend swatches and tiny bullets.
- Hairlines: 1px `--rule` for row dividers, card borders and quiet underlines at rest; `--rule-strong` for every interactive border (inputs, selects, ghost buttons, icon button, toggle boxes, segment track, mode track, pace/look cards, chip buttons). Measured ≥ 3:1 against their ground.
- Cards: `.vx-card` = `--panel`-equivalent `--card-bg` fill, 1px `--rule`, 4px corners, 18px padding, no shadow. Used on the review “Inside the spec file” panel, the quick-start panel, the interop side card and the limits cards. The ticket uses `--card-bg` with 28px/32px/20px padding and 1px `--rule`.
- Shell `.vx-shell`: max-width 1280px, 40px side padding; 24px at ≤ 860px; 20px at ≤ 520px.
- Top bar: 72px tall (60px at ≤ 760px); wordmark left (`Vortex`, 25px Fraunces, mark 22px) with the project name and slash in the loop bar's left group; right group holds the theme toggle and the step counter + `Start over` (wizard), `Edit answers` + `Start over` (loop), or `Back` + `Start over` (interop). At ≤ 520px the loop project name, the slash and the words “to the loop” hide (the Back button keeps `aria-label="Back to the loop"`), the theme toggle is 32px, and the step counter drops to 11px, so the bar stays on one row inside the 20px gutter with no sideways scroll.
- Wizard: grid `minmax(0, 760px) 208px`, 72px column gap, top padding 44px, bottom 0. The step rail (`.vx-rail`) sticks at `top: 96px` in the right column on widths above 1180px and is hidden at ≤ 1180px. Each rail row is 34px: 26px mono index, 24px mark (pulse check for done, tyrian-style pulse dash for the current step, dim dot for future), 13px label. Step nav is sticky at the bottom above 760px (static on phones), max 760px, hairline top, quiet Back left, primary button right, hint (`32 turns · about 50 seconds in Auto`) beside it; at ≤ 760px the hint wraps above the buttons.
- Loop: grid `minmax(0, 1fr) 420px`, 24px gap, top padding 22px. Stage (head, stub notice, map, now line) left; log right, sticky at `top: 22px`, height `calc(100vh - 124px)` clamped 520–860px, own scroll for the turn list. At ≤ 1180px the log column narrows to 380px; at ≤ 980px the log stacks under the stage with the list capped at 440px. The mode slider is 288px wide (264px at ≤ 1180px, full width up to 340px at ≤ 760px).
- Interop: grid `minmax(0, 1fr) 300px` with the main column capped at 760px, 72px gap, top padding 44px, bottom 64px. Side summary sticks at `top: 96px`; at ≤ 1180px it stacks under the main column, left-aligned, max 760px.
- Confirm dialog: fixed overlay rgba(10,7,10,.68), flat `--panel` card max 440px, 1px `--rule-strong` border, 4px corners, 22px padding. Eyebrow “Clear spec” or “Clear answers”; title Fraunces 28px; body Inter 15px `--muted`. Actions right: ghost confirm (“Start over and clear it”) first, primary cancel (“Keep it”) second. Focus starts on “Keep it”; Esc, backdrop click and “Keep it” all cancel; Tab stays inside; focus returns to the opener on close. At ≤ 760px the two buttons share the row width.
- Map geometry breakpoint: compact below/at 720px, desktop above 720px.

## 5. Loop map

`LoopMap` is one inline SVG. Geometry is fixed numbers in `src/components/LoopMap.tsx`.

| | Desktop (> 720px) | Compact (≤ 720px) |
|---|---|---|
| Canvas | 760×500 | 360×396 |
| Centre | 380, 246 | 180, 204 |
| Orbit radii | rx 200, ry 172 | rx 132, ry 130 |
| Orchestrator disc | r 66, label 19px, state 11px | r 50, label 14px, no state line |
| Helper disc | r 42, name 14px | r 33, name 11px |
| State line | 11px mono, 32px under disc centre | none |
| Ticks | 7×3px, gap 3 | 5×2.5px, gap 2.5 |
| Packet | 12px rounded square (rx 2) | 9px rounded square |
| Done badge | r 10 | r 8.5 |

- Seven helpers sit on the orbit at −90° + 360/7 steps, in engine order: Interviewer, Reference hunter, Design researcher, Architect, Spec writer, Critic, Conflict detector. Names are one or two short words (`AGENT_SHORT_WORDS`).
- Orbit guide: static `--rule` ellipse, dash `1 7`, 1px.
- Nodes: waiting = `--well` fill, 1.25px `--rule-strong` stroke, `--dim` name, `--dim` state word. Working = `--decision` fill, 2px `--pulse` stroke, `--on-decision` name, pulse ring, `WORKING` in `--pulse`. Done = `--well` fill, 1.25px `--pulse` stroke, `--text` name, pulse badge with `--on-pulse` tick at the top-right (0.72 r), `VERIFIED` in `--pulse`. Tick marks under the disc: done `--pulse`, current `--text`, future `--rule-strong`.
- Edges: waiting `--rule-strong` 1.25px; active `--text` 1.75px; done `--pulse` 1.25px. A small pulse packet travels the active edge (orchestrator → helper → orchestrator); it parks on the disc when the turn is a verdict or a work turn.
- Orchestrator disc: solid `--text` disc with `--bg` label and a `--bg` state word at 72% opacity (`READY`, `LEADING`, `CHECKING`, `DONE`); pulses (`--pulse` ring) while a turn is traveling; pulse badge at 100%.
- Pulse rings: helper r + 5, orchestrator r + 6, 1.5px `--pulse`, 1.7s loop.
- Reduced motion: `useTravel` snaps to the end position; `.vx-pulse-ring` animation is `none`; ticks and badges still show state.

## 6. Components and states

- **Tag** `.vx-tag`: mono 11px uppercase, tracking .08em, height 20px, padding 0 7px, 3px corners, 1px `--rule-strong` border, `--muted` text. `--decision`: tyrian fill, `--decision-rule` border, `--on-decision` text (labels like “Local stub”, “Conflict”, “Recommended”, “Suggested”). `--verified`: transparent fill, `--pulse` border and text (“Changed”, “16 sections”).
- **Well** `.vx-well`: `--well` fill, 1px `--rule-strong` border, 4px corners, 15px 18px padding; hover border `--text`; focus removes the outline and uses `--text` border, `--well-deep` fill and a 3px `--focus-halo` box-shadow. Select `.vx-select` matches at 52px tall with a CSS-drawn chevron (dark/light variants) and the same focus treatment.
- **Toggle** `.vx-toggle`: whole row is a label; the checkbox is invisible and covers the row; 22px box, 3px corners, 1px `--rule-strong` border; hover row wash `--hover`; checked box = `--decision` fill, `--decision-rule` border, `--on-decision` tick; focus-visible draws the 2px `--focus` outline on the box. Rows are separated by 1px `--rule`; one-column at ≤ 760px.
- **Segmented** `.vx-seg`: two mono 11.5px buttons (Yes/No), 40px tall (44px on phone), track `--well` with `--rule-strong` border; pressed = tyrian fill + `--on-decision` text; hover on the unpressed side = `--hover` + `--text`.
- **Pace cards** `.vx-pace`: three cards in a row (stack on phone); `--well` fill, `--rule-strong` border; hover `--text` border + `--hover` wash; pressed = `--panel-2` fill, `--decision-rule` border, inset 1px ring; shows label, line and “N turns for this project” in 11px mono `--pulse`.
- **Look cards** `.vx-look`: two columns (one on phone); button with a 96px (84px phone) preview painted from the reference palette, check square top-right, name, optional “Suggested” tag, line, “Close to …”. Base `--well` fill + `--rule-strong` border; hover `--text` border + `--hover` wash; pressed `--panel-2` fill + `--decision-rule` border + inset 1px ring; the check square fills tyrian when pressed.
- **Progress** `.vx-progress` (top of every view, 2px, tyrian fill, 0.36s width transition) and `.vx-meter` (inside the log header, 2px, tyrian fill, 0.3s width transition; complete state switches the fill to `--pulse`).
- **Mode slider** `.vx-mode`: 44px track, `--well` fill, 1px `--rule-strong` border, tyrian thumb 3px inset (0.22s slide), two mono 12px uppercase buttons; checked label `--on-decision`; roving tabindex, ArrowLeft/Up = Auto, ArrowRight/Down = Manual; at 100% both buttons lock (not-allowed cursor): labels turn `--dim` and the thumb hides.
- **Ticket** `.vx-ticket`: flat `--card-bg` panel, hairline rows in `132px minmax(0, 1fr) auto` (label mono 11.5px, value 16px, Edit link mono 11px underlined). At ≤ 760px each row becomes two lines: label + Edit on the first, value spanning the second. Header shows “Build ticket” and word count; foot shows file name, sections, words and rules count. No static or fake action cells.
- **Log** `.vx-log`: flat card panel with header (eyebrow, turn count, meter, band word 20px Fraunces and percent), scrolling list, footer on `--panel-2` (file name + word count, Copy ghost `--sm` + Download primary `--sm`, “Where this file goes” quiet link). Rows: 26px mono index, mono eyebrow, 14.5px sentence, right-aligned percent; active row has a 2px tyrian left edge, `--hover` wash, pulse index and `--text` percent. No fade mask on the list.
- **Buttons**: `.vx-btn--primary` tyrian fill, `--decision-rule` border, `--on-decision` text; hover `--decision-hi` + `--pulse` border; active `#69294c`. `.vx-btn--ghost`: transparent, `--rule-strong` border, hover `--hover` + `--text` border. `.vx-btn--quiet`: underlined text button with `--rule-strong` underline that turns `--text` on hover. Disabled = .42 opacity, not operable. Focus-visible: 2px `--focus` outline, offset 3px (2px on mode buttons); programmatically focused headings (`tabIndex={-1}`) suppress the outline.
- **Theme toggle** `.vx-iconbtn`: 34px square (32px at ≤ 520px), 1px `--rule-strong` border, sun/moon icon 16px, label `Switch to light theme` / `Switch to dark theme`.
- **Quick start** `.vx-quick`: quiet disclosure button with chevron; panel is a `.vx-card` holding a 4-row textarea well (`rows={4}`), primary “Read it and fill the wizard”, ghost file-picker label with `focus-within` outline, helper text and a polite status line in `--pulse`.

## 7. Motion

- Motion is small and purposeful. What animates:
  1. Work packet travel along the active edge: 950ms, ease-in-out cubic, driven by `requestAnimationFrame`; `useTravel` snaps to the end position under reduced motion.
  2. Pulse ring on the working helper or orchestrator: 1.7s infinite scale 1 → 1.2 and fade; `animation: none` under reduced motion.
  3. Progress width: top bar 0.36s; log meter 0.3s; mode thumb slide 0.22s.
  4. New log row arrives with a 6px fade-up over 0.3s (`.vx-log__item`); no other list re-animates.
  5. Colour, border and background transitions 0.14–0.18s on buttons, fields, toggles, cards, links and the theme toggle.
- There is no entrance animation on question bodies or step changes, no page transitions, no hover lifts, no parallax.
- `prefers-reduced-motion: reduce` sets every animation and transition to 0.001ms, disables the pulse ring, and makes packet travel jump to the end.

## 8. Copy rules

- Plain words, short sentences. No hype: unlock, supercharge, seamless, elevate, effortlessly, game-changing, revolutionary are banned (checked by the spec's own slop list).
- No model key exists in this build. Every screen that runs or describes the loop says **Local stub — no model key is connected** and that the turns follow local rules with no network calls:
  - Loop: “Local stub — No model key is connected. These N turns follow local rules, and nothing leaves this browser.”
  - Review ticket: tag “Local stub”, “No model key is connected. The loop runs N turns from local rules and makes no network calls. Projects stay one at a time, saved in this browser only.”
  - File screen: “Local stub: no model key is connected. The file was written by local rules, not by a model.”
- Unknowns in the exported spec say `NEEDS OWNER:` and all of them are repeated in one “Open items” list under “Checks before launch”.
- Honest limits on the file screen. “Tested in this build”: wizard answers reach the spec; every exported file passes the 16-section check; copy and download work in Chromium, Firefox and WebKit at 1440px and 375px in light and dark; text and control borders pass a measured contrast check; all 14 house rules are written in; start over asks first. “Not tested”: a real coding tool reading the file; real model calls (the loop is a local stub with no key); a real screen reader and Safari on a Mac beyond the WebKit engine; the reader's exact tool version.
- Start over: eyebrow “Clear spec” (or “Clear answers” before a spec exists); title “Start over and clear the spec?” when a spec exists; body states turns done and “It cannot be undone.”; buttons “Keep it” (primary, focused) and “Start over and clear it” (ghost).
- One project at a time is stated on the ticket notice and the file side card: answers stay in this browser, no history yet.
- The file-name lede names every tool that shares a file name: the `agents` option reads “For OpenAI Codex and Cursor, save the file as AGENTS.md in the project root.”

## 9. Theme

- `AppState.theme` is `'dark'` (default) or `'light'`, persisted in `vortex.redesign.v1`.
- A small inline script in `index.html` reads the saved state before first paint and sets `data-theme`, `color-scheme`, the page background and the `theme-color` meta. Light mode never flashes dark and dark mode never flashes light. `App` keeps the same attributes in sync on every change: `data-theme`, `color-scheme`, the page background (`#100B10` dark, `#F6F1E8` light) and the `theme-color` meta.
- Theme toggle sits in the top bar on every view (wizard, loop, interop). Start over keeps the theme.
- Light theme: warm paper field, ink text, same tyrian for decisions and verified; pulse ring, done marks, parsed status and focus rings are tyrian; `--on-pulse` is warm white. Card and panel surfaces lift with `#fffaf2` and `#efe7da`; hairline and strong rules switch to ink alpha.

## 10. What is verified, what is not

- Verified in this build:
  - 65 unit tests in 7 files, including `tests/export.test.ts` (11 tests: 8 answer sets checked end to end for 16 sections, 4 build steps, scaffold files and the exact reference file list, helper brief inputs, screens, open items, checks, rules) and `tests/spec.test.ts`.
  - Playwright 5 tests in each of Chromium, Firefox and WebKit at 1440×900 and 375×812: zero console errors, no sideways scroll, 11px floor, dark-theme copy and download at 1440, copy and download at 375, light-theme copy and download at 1440 and 375 (downloads checked: `VORTEX-SPEC.md`, `AGENTS.md`, `copilot-instructions.md`; Chromium also reads the clipboard back), page canvas and `theme-color` follow the stored theme and a live toggle, top bar inside the 20px gutter at 375px on interop, reduced motion, keyboard mode slider, start-over dialog, 375px 28-turn Auto run.
  - `scripts/contrast-audit.mjs`: 32 screens, 3,860 text nodes, 50 unique text pairs, minimum 4.95:1; 172 sampled control borders and focus indicators, lowest 3.59:1; all ≥ 3:1.
  - `scripts/qa-shots.mjs`: 7 states × 2 themes × 2 viewports = 28 screenshots in `qa-shots/final-2026-12-24/`, plus 4 contact sheets composed in the browser by the same script, with layout audit PASS (no sideways scroll, 11px floor, zero console errors; any console error fails the audit).
- Not verified: a real coding tool reading the exported file; real model calls (no key exists); a real screen reader; Safari on a Mac beyond the Playwright WebKit engine; the reader's exact tool version; viewport widths other than 1440 and 375.

---

## 11. v3 design law — 2026-12-24 (current app; §1–10 describe the legacy wizard and are kept as history)

Source of truth for numbers: `src/styles/v3.css` and `src/v3/refs.ts`. The app now uses `v3.css` only; the legacy `src/styles/index.css` is no longer imported by `src/main.tsx`.

- **Dark only, v1.** No light theme, no theme toggle. Tokens on `:root`: ground `#0B0B10`, surface `#14141C`, surface-2 `#1B1B25`, ink `#F2F0EA`, soft `#A7A5AE`, tyrian `#7B2D8E`, tyrian-hi `#8F39A6`, bright `#A855F7` (sparingly; selected borders, focus, PICKED tags), line `#262633`, line-strong `#6E6D7A` (control borders), radius 4. No old field colours.
- **Fonts:** Archivo (400–700) for UI and headings, IBM Plex Mono (400–600) for labels, counts, code and the wordmark. No Inter. Google Fonts is the only external request; system stacks take over offline.
- **Type scale:** mono labels 11–12px uppercase with tracking; headlines 28–38px (`text-wrap: balance`); body 15–17px. Nothing under 11px (enforced by `qa-shots.mjs` and e2e).
- **Bans:** no gradients, no glow, no glass blur, no emoji icons, no placeholder text, no filler subtitles, no invented facts. Icons are lucide-react strokes. Cards are flat surface plus a 1px line. Selected states always carry a word (PICKED / SUGGESTED / RECOMMENDED / on), not colour alone.
- **Look preview is honest:** the live preview draws a mock from the reference tokens (`resolveTokens`) and says "Preview drawn from the reference tokens. It is not a screenshot of a built app." Marked `aria-hidden`; tokens update live when a reference or accent changes.
- **Motion:** CSS transitions only (0.14–0.22s colour, border, background; step changes do not animate). Motion library was not added. `prefers-reduced-motion: reduce` disables transitions and animations.
- **Reference pack (product content inside the spec, not app chrome):** Quiet paper, Swiss grid, Warm ledger, Night instrument — each with palette, type, shape notes, sources and a suggested tag. Studied for the app's own look: Raycast, Linear, Vercel, Teenage Engineering, Nous; identity is original (mono step labels, rule-bound panels, tyrian/bright accent pair).
- **Components:** top bar (VORTEX wordmark, step nav, Flow/Pro depth, Change, ⌘K, Session) · Dump (idea well, examples, file upload, extraction confirm) · Shape (function cards by group, add-ons, non-goals) · Look (4 reference cards, accent picker, live preview, stack recipe boxes with eval score and blocked note) · Decide (open questions with options and effects, consent gates default No, Build options, compact Defaults list, decision log) · Ship (prompt tabs/outputs for 5 tools, completeness meter, checks tab with all 10 linter rules, edit panel) · Loop (orchestrator narration, approval cards, workers, 13-step log, preview checkpoints, edit panel after the grid).
- **Layout:** max width 1240px; dense grid collapses at 1080px, 860px and 640px; 375px has no sideways scroll at any step.
- **Measured:** `scripts/contrast-audit.mjs` — 22 screens (7 states + 4 overlays × 1440/375), 4,307 text nodes, 17 unique text pairs, minimum 4.63:1; 484 UI border and focus samples, lowest 3.36:1 (focus border on `.v3-select`) — all ≥ 3:1. Focus-visible uses the bright accent.
- **Verified in v3:** 30 v3 unit tests (24 engine + 6 CLI), 3 Playwright tests in each of Chromium, Firefox and WebKit, contrast PASS, `qa-shots.mjs` AUDIT PASS, 0 console errors. **Not verified:** a real model adapter (local stub only), real OpenCode CLI paste (binary not installed in the sandbox), SkillOpt training (cut), a real screen reader, Safari on macOS, viewports other than 1440 and 375.

## 12. v3.1 craft pass — 2026-12-24

- **Flow depth copy:** Flow-only step labels and helper copy are plain words ("Your idea", "What it does", "How it looks", "Your choices", "Your prompt", "Practice run"; buttons like "Read my idea back", "Looks right — pick what it does", "Next: pick how it looks", "Use this look and go on", "Next: get my prompt", "Practice the steps"). Each Dump field has an example under it; Decide shows the suggested pick with its reason; Pro depth keeps the dense labels.
- **Keyboard and focus:** idea box autofocuses on load; `:focus-visible` uses a 2px bright outline with 2px offset; the skip link moves off-canvas with `left: -9999px` (not transform) so full-page captures stay clean and it appears top-left only on focus.
- **Small viewport:** top-bar actions wrap (`flex-wrap: wrap`) and the step strip scrolls sideways instead of widening the page at 375px. Long screens keep a single-column card stack; nothing is hidden behind hover.
- **States captured (15 × 1440/375 = 30 PNGs + 2 contact sheets):** Dump empty, Dump read back, Dump short-input error, Shape one own line, Shape many own lines/cards, Shape own-line error, Look, Decide open, Decide answered + picked, Ship, bad import error, Loop running, Loop approval, Loop done, keyboard focus ring. No async loading state exists (all local rules are synchronous), so "in progress" is the Loop run.
- **Measured:** contrast 22 screens, 4,395 text nodes, 17 unique pairs, min 4.63:1; 508 UI border/focus samples, lowest 3.36:1 — PASS. `qa-shots.mjs` AUDIT PASS: no sideways scroll, 11px floor, 0 console errors. New shots live in `qa-shots/v3-2026-12-24-final/` (gitignored); the 2026-12-24 set is kept as history.

## 13. v3.1 copy pass — 2026-12-24

- Flow ledes cut to short plain sentences. No line promises an outcome. Dump lede: "Type your idea the way you would tell a friend. One line is enough. Next, Vortex reads it back as four short lines. Fix anything it got wrong." Shape lede: "Tick the cards that fit. Each card says what it means in plain words. Add a line in your own words if something is missing. The list at the bottom is what you leave out for now." Look lede no longer says "on the right" (the preview sits below on a phone). Decide lede ends "Ctrl/⌘ + Enter keeps the suggestions." Ship lede names the "Plain plan" tab. Loop stub says only what it does and no longer adds "never faked".
- Decide: Ask and Probe count lines appear only when the count is above zero; the empty `0 questions` line is gone.
- Palette hints say what a person gets ("short labels, less help text", "change the plan in one sentence", "step by step, with approval cards"). Change dialog note: "One sentence changes the plan. You get a short update prompt with a delete list, a fresh check, before and after previews, and a version you can go back to." Session import note: "A bad file is rejected and your saved session stays."
- Loop approval note: "The critic is read-only and never approves its own work. Only you can approve a step." Worker note: "Practice only. No real helpers."
- Measured again after the edits: contrast PASS (22 screens, 4,393 text nodes, min 4.63:1; 508 UI samples, lowest 3.36:1); `qa-shots` 30 images AUDIT PASS; Playwright 5/5 in Chromium, Firefox and WebKit. App tokens and layout are unchanged.

---

## 14. V4 console — 2026-12-25

Source of truth for numbers: `src/v2/v2.css` (`.v4-*`) and `src/v2/App.tsx`. Same tokens as §11: ground `#0B0B10`, surface `#14141C`, raise `#191922`, ink `#F2F0EA`, soft `#A7A5AE`, tyrian `#7B2D8E`, bright `#A855F7` (sparing), line `#262633`, line-strong `#3A3A4A`, radius 4. Archivo + IBM Plex Mono. Dark only.

### Layout (1440 × 900)

- Shell max width 1280px, side padding 32px (16px at 760px and below). Header 18px top / 14px bottom padding. Main stacks: idea block, assumptions block, console, lower library row, all 18px gaps.
- **Console `.v4-console`**: grid `minmax(0, 1.45fr) minmax(0, 1fr) minmax(0, 1.05fr)`, gap 14px, `align-items: start`. At 1080px: 2 columns, prompt panel spans both. At 760px and below: 1 column. Each panel: surface fill, 1px line, 4px corners, padding 12px 14px 14px (11px 12px 12px on phones). No shadow.
- **Panel 03 Prompt out**: header row (label left, word/part/acceptance meta right); toolbar with tool select (32px), primary Copy prompt (32px), ghost `prompt.md` (32px); prompt pre 344px tall, ground fill, 1px line, mono 11px / 1.55, own scroll (300px on phones). CLI block below: ground code box mono 11px, 7px 9px padding, word-break break-all; Copy CLI line button beside it at 1440, under it at 375. Lock note under the block when copy is blocked: raise fill, tyrian border, pulse text, mono 11px.
- **Panel 04 Changes**: max-height 604px, own scroll (none at 760px and below). Edit form: textarea min-height 58px, mono? no, Archivo 13px, ground fill, 1px line-strong; footer meta left, Apply edit button right (wraps at 375). Delta card: ground fill, 1px line (bright border when pending), 10px padding, 10px top gap. Diff list: 1px line frame, 3px corners, each line grid `12px 26px minmax(0,1fr)`, mono 11px / 1.45, 4px 6px padding; add rows use raise fill and bright plus, del rows use soft ink, strike and dim minus.
- **Panel 05 Acceptance**: max-height 604px, own scroll (none on phones). Rule rows: 9px vertical padding, 1px line top divider. Name Archivo 13px 600; state chip mono 11px, 1px border; PASS uses tyrian border + pulse text + raise fill; FAIL uses pulse border + tyrian fill + ink text. Detail 12px soft. Matched block and corrected block have a 2px left border (line for matched, bright for corrected), mono 11px lines. Fail row has a ground fill, negative 8px side margins and 8px inner padding. Fix button 32px ghost.
- **Lower row `.v4-lower`**: grid `minmax(0, 1.9fr) minmax(0, 1fr)` gap 24px, same library grid as V3: 6 columns in the left column, top three cards span 2 columns, image aspect 16 / 10, `object-position: top center`. Side column holds 07 Stack and 08 Input dial, sticky at 14px on widths above 1080px. At 1080px single column; at 760px library grid 2 columns, top cards span both.
- Fold at 1440: header, 01 Idea, 02 Assumptions, then the three console panel headers and the top of the prompt, changes and checks. Library starts below the fold and fills the full lower page.
- 375: single column, 16px gutters, prompt select full width on its own row, Copy prompt and prompt.md share the next row, no sideways scroll.

### States

- Idea unread: prompt panel shows empty copy (240px), changes shows empty copy, acceptance shows "Waits for the idea"; copy and download disabled.
- Lint pass: meta reads `ALL 11 PASS · COPY UNLOCKED`; no lock note; copy/download enabled.
- Lint fail: meta reads `N BLOCKING · COPY LOCKED`; lock note visible; copy, CLI copy and download disabled; fail rule shows matched text and Fix this rule.
- Pending edit: delta has bright border and Pending tag; copy, CLI copy and download locked until Accept or Revert. Fix commits the pending edit and appends a Lint fix delta in one click.
- Fixed rule: rule flips to PASS and shows a corrected text block with the exact new line.
- All new UI text is 11px minimum. Motion: CSS colour/border transitions only; reduced motion disables them.

---

## 15. V5 run view — 2026-12-25

Source of truth for numbers: `src/v2/v2.css` (`.v5-*`) and `src/v2/App.tsx`. Same tokens as §11 and §14: ground `#0B0B10`, surface `#14141C`, raise `#191922`, ink `#F2F0EA`, soft `#A7A5AE`, tyrian `#7B2D8E`, bright `#A855F7` (sparing, only packet dots, active edges, one waiting tag, one focus ring), line `#262633`, line-strong `#3A3A4A`, radius 4. Archivo + IBM Plex Mono. Dark only.

### Placement and entry

- **Start run bar** sits inside panel 03 Prompt out, under the paste/CLI block: top 1px line divider, 10px padding-top, meta text left and primary 32px `Start run` button right (full width under it at 760px and below). Disabled while a check fails or an edit is pending, with the lock reason in the meta line.
- **Run panel** is a full-width `.v4-panel.v5-run` between the V4 console and the lower library row, rendered only after Start run. Same surface, line and 12/14px padding (11/12 on phones).

### Run header

- Header row wraps: label `RUN · FINAL SCREEN` plus mono 11px uppercase source line on the left; score on the right. Percent is Archivo 44px / 700 / 0.9 line-height / -0.03em tracking, ink. Fraction is mono 11px uppercase soft. No progress bar anywhere.
- Definition of done is a native `<details>` with a mono 11px uppercase summary. Open list is a 2-column grid (1 column at 760px and below), gap 4/10px; each item ground fill, 1px line, 3px corners, 5/7px padding, mono 11px DONE/OPEN state (pulse when done, soft when open), Archivo 12px title and 11px soft detail. Done items get a tyrian border. `Run again` ghost button sits to the right of the summary.

### Stage (left column, 1.28fr) and changes side (right column, 1fr)

- Grid gap 14px, top margin 12px, `align-items: start`; single column at 1080px and below.
- **Agent map SVG** viewBox 0 0 380 320, max-width 430px, centered, ground fill, 1px line, 4px corners. Lead at (190,152) r34; Plan (64,58), Design (316,58), Build (318,244), QA (62,244), r23. Edges are 1.2px dashed line-strong; working edges bright at 0.55 opacity with a 5/23 dash flow at 1.1s and an animated packet dot; done edges tyrian solid; waiting edges pulse dashed; failed edges soft at 0.5. Working nodes have a 1.6s pulse ring. Lead disc `#0E0B14` with 1.6px tyrian stroke and a five-petal swirl stroke (bright when working, pulse when done). Names Archivo 12px / 600; state words mono 10px uppercase. Reduced motion turns off dash flow and pulse and hides packets.
- **Narration box**: ground fill, 1px line, 4px corners, 9/10px padding. Three rows with a 100px key column (1 column at 760px and below): HAPPENED, NEXT, NEEDS FROM YOU (bright key). Left column width 100px, text Archivo 13px / 1.4 ink. Step log under it: last four lines, mono 10.5px step number in pulse, text 11.5px soft.
- **Stage still**: ground fill, 1px line, 4px corners, 8px padding; SVG is 1440 x 900 landscape at full column width, phone still capped at 200px wide. Caption mono 10.5px soft, names dimensions, round and that it is a local demo still from prompt tokens.
- **Approval box** (only while waiting): raise fill, tyrian border, 10px padding. `WAITING ON YOU` chip mono 11px bright with bright border, checkpoint size/round on the right. One line of Archivo 13px ink. Actions wrap: primary `Accept still`, ground note input (flex 160px, 13px Archivo, bright focus outline) and ghost `Send back`. Phone: buttons grow, input takes a full row.
- **Done box**: raise fill, tyrian border, 10px padding, strong 13px and 12px soft line.
- **Changes stream**: label row then list gap 8px, newest first, no inner scroll on desktop. Each card: ground fill, 1px line (tyrian when waiting), 4px corners, 8/9px padding, 5px gaps. File path mono 11px ink, wraps anywhere; status chip mono 10px, 2/5px padding, 1px border, bright when waiting, pulse/tyrian when accepted. Meta row mono 10.5px soft: summary left, time + agent right. Detail 12px soft. Snippet pre: surface fill, 1px line, 3px corners, 6/7px padding, mono 10.5px / 1.45, wraps, max-height 110px with own scroll; `+` lines ink, `-` lines soft. Checkpoint rows add a still strip: surface fill, 1px line, 3px corners, 5px padding, 132px landscape thumb (62px phone) and 10.5px mono caption.
