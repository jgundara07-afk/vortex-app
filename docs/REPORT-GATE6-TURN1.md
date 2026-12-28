# Gate 6 turn 1 report: Avalanche style pack, campaign-outreach pack, library lists and local project history

Lane: off. **Built from Vortex rules. No model lane ran.**

Turn 1 of 2 only. No installer, no Tauri/Electron switch, no voice, no new model lane, no push to any other repo. Repos and vault stayed read-only. All output is in `vortex-app`.

## 1. Avalanche style pack (`avalanche-ink`)

Sources are vault notes only: `00-INBOX/Avalanche Aesthetic.md` (Dec 3 direction: goggles visor mountain, snow plume/snowflake exploration, no AI-drawn rider portrait, product simple with max three UI colors, solid blocks, clear boundaries, campaigns and next actions organize the screen) and `Freebuff messages/Avalanche Visual Prototype/PROMPT.md` (Cosmos print/black-ink/weathered halftone mood, low-res graphics for the marketing hero only, three-colour token law, goggles visor reflection/parallax motion with trigger/duration/easing/settle and reduced-motion fallback, 60fps).

- Pack id `avalanche-ink`, shipped in `STYLE_SPECS` (`src/compiler/packs/style/specs.ts`), so it is in `STYLE_SPECS`, `SHIPPED_STYLE_PACK_IDS` and `SHIPPED_STYLE_PACKS` without per-project edits.
- Exactly three UI tokens: paper `#EDE6D6`, ink `#121212`, signal blue `#1B4D6B`. All four contrast pairs are computed from the hexes and pass (ink/paper 15.07:1, signal/paper 7.28:1, paper/ink 15.07:1, paper/signal 7.28:1).
- Type: Archivo (display/body) and IBM Plex Mono (labels), both SIL Open Font License. Typography includes solid blocks, square corners, print grain only on the hero, film/noise restraint on product, focus and 44px touch targets, 150 percent text scaling.
- `maxUiColors: 3` is carried into the `DesignGraph`. The `style-obedience` gate now counts distinct hex colours in the generated prompt body (excluding the locked user answers) and **fails** when the count exceeds the pack limit. It also handles 3-digit hexes.
- Verified failure paths:
  - Mutating the Avalanche prompt with a fourth hex `#FF00FF` fails `style-obedience`: `Colour limit FAILED: maximum 3 UI colors, found 4: #EDE6D6, #121212, #1B4D6B, #FF00FF.`
  - A four-hex custom palette resolves to five distinct tokens and also fails `style-obedience`.
  - Positive path passes with the three colours.
- Pro axes: new `colour-limit` axis `UI colour limit` reads only from `design.maxUiColors`. It shows `Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B` on `avalanche-ink` and is hidden for other packs.
- Look selection picks `avalanche-ink` from the Avalanche look words.

### Lines needed but missing from the vault notes
Full list in [docs/evals/gate6/SOURCES.md](evals/gate6/SOURCES.md). In short:
- exact UI hexes and which colour is the third UI colour (pack assumes paper, ink, signal blue above);
- exact typefaces and licences (pack assumes Archivo and IBM Plex Mono, OFL);
- exact motion numbers/easing (pack assumes 420ms parallax, 200ms settle, 120ms shift, 6px travel, `cubic-bezier(0.2, 0.8, 0.2, 1)`, no motion under reduced motion; notes only require trigger/duration/easing/settle and 60fps);
- exact SVG mark paths and whether the snowflake is an approved shipped mark (vault has PNG marks and calls the snowflake an exploration);
- exact type scale/spacing and reference trait details.

## 2. Campaign and outreach domain pack (`campaign-outreach`)

Shipped in `src/compiler/packs/domain/campaignOutreach.ts`, wired through `classify.ts`, `inference.ts`, `scaling.ts`, `packs/domain/index.ts` and `src/compiler/index.ts`.

It replaces generic CRUD for Avalanche-style outreach briefs with:
- **8 screens**: Campaign board, Next-action queue, Campaign detail and plan, Prospect and research brief, Draft review and approval, Follow-up planner, Import lists and drafts, Replies and outcomes. Every screen has a primary action and empty/loading/error/success states.
- **8 entities**: Campaign, Prospect, ResearchBrief, Draft, NextAction, FollowUp, Outcome, Suppression.
- **5 systems**: site/person dedupe guard, import and queue builder, exact-draft approval gate, follow-up and suppression planner, outcome and reply tracker.
- **4 algorithms**: site key and person key normalization with skip (duplicate site/domain and duplicate person are skipped, never silently merged); queue order and hand-edited `state/outbox.json` draft override; SHA-256 exact-draft approval (edit clears approval, no automatic sending); follow-up cadence (4-5 business days, max 3 touches) with stop rules for reply, opt-out, bounce and suppression.
- **2 state machines**, 10 acceptance checks with exact `npm`/`node` commands, 8 edge cases and 6 checkpoints.
- **Import/queue workflow** matching the described folder shape: `companies.csv`, one `research/<slug>.json`, `run.py` writing `out/queue.csv` and `out/queue.md`, `state/outbox.json` for hand-edited drafts, and duplicate site/person skipped. These file and schema details are labelled assumptions.
- **No automatic send, no invented personalization or metrics**, and followed vault writer/outreach rules (human approves exact draft, verified route confidence, suppression/opt-out, max 3 touches).

### `gtm-outreach` reachability
The folder is **not reachable** in this environment. Searched `/workspace`, `/tmp` and `/home` at max depth 4 for a directory `gtm-outreach` or file `companies.csv`: no matches. The pack is built from vault notes; every folder file/field detail from the user's description is labelled as an assumption in the compiled architecture, `INFERENCE.json`, and node `assumption.campaign.gtm-folder`. Exact missing lines are in [docs/evals/gate6/SOURCES.md](evals/gate6/SOURCES.md): CSV columns/delimiter, research JSON schema, outbox schema/merge rule, duplicate normalization rule, `run.py` flags and output layouts, and whether any provider exists.

### Gate 4 dogfood
Regenerated `docs/dogfood/avalanche/*` with `scripts/gate4-dogfood.mjs`:
- Avalanche Visual Prototype: `PASS 28/28`; domain `campaign-outreach` / shape `tracker`, fallback=false; style `avalanche-ink`; scaling `single-user`; 66 decision nodes (64 non-echo).
- Galaxy Music Library unchanged: `PASS 28/28`, domain `music-library`, style `default-clean`, single-user.
- The old Gate 4 test that expected generic fallback now asserts the new packs and no generic label.

## 3. Library lists and Pro axes

- **Central lists**: `SHIPPED_DOMAIN_PACKS` includes `campaign-outreach`; `SHIPPED_STYLE_PACKS` and `SHIPPED_STYLE_PACK_IDS` include `avalanche-ink`; `STYLE_SPECS` has all 12 deep packs plus pixel-16bit (13 shipped including labelled default-clean fallback). `directions.ts` has `campaign-outreach` default `avalanche-ink`, plus type/layout/trade-off stances for the pack.
- **App**: directions and Pro axes derive from the compiled graph; no hand edits per project. For the Avalanche brief `buildDirections` returns three distinct packs including `avalanche-ink`, and `proAxesFor` shows the `colour-limit` axis.
- **CLI**: added `vortex packs [--json]` in `bin/vortex.mjs`, reading the same shared lists. Output includes `campaign-outreach` and `avalanche-ink` (with `maxUiColors: 3` and the three hexes) and the lane label. Verified by test.
- **Updated counts** in the style proof script comments/count; it now expects 13 shipped ids (12 deep specs) and uses the 3-token rule for `avalanche-ink`.

## 4. Retrieval, Home and local history

Smallest honest local-only version:
- `src/v2/localHistory.ts`: `HistoryProject` versioned snapshot (idea, answers, picks, screen, compiled prompt/architecture/design/inference, hashes, packs, gate counts, lane label), safe file names, strict parser (rejects bad JSON/version/lane/path names/oversized files), merge helper.
- `src/v2/historyStore.ts`: local folder `<cwd>/.vortex/history`; save/list/read, malformed files skipped, newest first, prunes beyond 50 entries, rejects path traversal.
- **Vite/preview server**: `GET/POST /api/history` reads/writes that local folder. **Electron fallback**: IPC `vortex:history-list`, `vortex:history-save`, `vortex:history-read` plus preload bindings.
- **Home**: new "Past compiled projects" section under Recent projects. It lists local history entries with name, idea, time, `Compiled: X/Y gates · style … · domain … · local history folder · Built from Vortex rules. No model lane ran.`, and an **Open** action. Opening restores the project into the compiler flow. It also has **Open project file from disk** for a local `.json` history snapshot when no history endpoint/bridge is reachable. Text says: "Local only. No account, no cloud."
- Compiling/navigating saves a snapshot automatically (skipped in demo mode).
- **What is missing / limits**: Tauri has no history IPC yet, so a Tauri-only build falls back to the file-open path and the honest "No local history folder is reachable here" note. Static browser builds without the Vite endpoint use the same file-open fallback. No cloud, accounts, sync or network storage. No Tauri/Electron switch was made.

Screenshots (both at exact viewport size, captured in the cloud preview browser against the local Vite server on port 3006; local history was seeded by deterministic compilation of the two real Avalanche briefs, 28/28 gates each, not fixture output shown as live):
- [docs/shots/gate6/1440-home-history.png](shots/gate6/1440-home-history.png) — 1440x900, Home local history list
- [docs/shots/gate6/375-home-history.png](shots/gate6/375-home-history.png) — 375x812, Home local history list
- [docs/shots/gate6/375-opened-project.png](shots/gate6/375-opened-project.png) — 375x812, after pressing Open on a local history entry; restores the Plan screen
- [docs/shots/gate6/shots-report.json](shots/gate6/shots-report.json) — browser checks: heading, local-only note, lane label, pack names, no horizontal overflow, Open restores screen `plan` with 28/28 gates.

I viewed the screenshots: list rows wrap on 375, no horizontal overflow, the three-colour pack/domain labels and lane label are readable, and the opened Plan screen shows the restored Avalanche brief. The screenshots show the changed Home section after scrolling it into view; the heading at the very top is partly above the 375 viewport because of that scroll.

## 5. Real brief proof, fourth colour and hashes

Script: `scripts/gate6-proof.mjs`. Artifacts: [docs/evals/gate6/RESULTS.md](evals/gate6/RESULTS.md), [RESULTS.json](evals/gate6/RESULTS.json), [SOURCES.md](evals/gate6/SOURCES.md). All deterministic; no model lane; no app built or run as proof here.

| Real brief | Source | Domain / shape | Style | Scaling | Gates | Failed gates |
|---|---|---|---|---|---|---|
| `avalanche-visual-prototype` | Gate 4 vault-only real brief (`docs/dogfood/avalanche/BRIEF.json`) | `campaign-outreach` / `tracker` | `avalanche-ink` (3 colours) | single-user | **PASS 28/28** | none |
| `avalanche-outreach` | Gate 5 real brief (vault sources) | `campaign-outreach` / `tracker` | `avalanche-ink` (3 colours) | single-user | **PASS 28/28** | none |

- Prompt/architecture hashes: visual prototype `7e9dc92cc4aa206e` / `d3300ac5019a2cf9`; outreach `80f06609ff03fb57` / `7223573e7895b737`.
- Both compile with campaign board, next-action queue, follow-up planner, draft approval and import queue screens; both carry the lane label in prompt and architecture.
- Fourth-colour guard: prompt mutation fails `style-obedience` (found 4 colours); four-hex custom palette fails (found 5; includes `#FF00FF`). Guard works in both paths.
- Library proof: both packs in shared lists, CLI `vortex packs --json` includes both with lane off, Pro axis `colour-limit` shown on Avalanche and hidden on a generic brief.

### Gate 5 corpus rerun note
Because `campaign-outreach` now classifies the real `avalanche-outreach` brief, `scripts/gate5-eval.mjs` was rerun with the same seed after the pack landed. Result: **50/50 briefs pass** (9 real / 41 synthetic), held-out **10/10**, calibration 6/6, negative controls 6/6, mean 100, failures 0. New two-run stability hash: `ebe6daafe341fa5dcc86298bb69ce7a764b53d33c184f5dbfef0d2eba8930c8d` (identical both runs). `avalanche-outreach` now reports `campaign-outreach/tracker`, `avalanche-ink`, 28/28 gates. Gate 5's verdict is unchanged; the acceptance record `docs/REPORT-GATE5-TURN2.md` still states its old hash from before this Gate 6 pack existed.

## 6. Checks

- `npm run typecheck` — exit 0
- `npm run lint` — exit 0 (0 warnings)
- `npm test` — exit 0: **398 passed in 39 files** (was 376 in 36; added 22 tests across style pack, campaign pack, library/CLI/Pro axes, and local history)
- `npm run build` — exit 0 (Vite chunk-size warning only; no build error)

Focused evidence also run: `node scripts/gate4-dogfood.mjs` (both real briefs pass), `node scripts/gate5-eval.mjs` (50/50), `node scripts/gate6-proof.mjs` (both real briefs 28/28, guard works, library ok), CLI `node bin/vortex.mjs packs [--json]`.

## 7. Limits and what Jatin needs

- Gates are self-checks; green does not prove an app is good, buildable or useful. **The compiler is not proven.** Gate 0 still needs Jatin's Windows laptop.
- The `gtm-outreach` folder was not reachable. The campaign pack's folder schemas, duplicate rules and `run.py` behavior are assumptions; verify them against the real folder when available and adjust the pack.
- Style pack hexes, type licences, motion values, mark paths and type scale are labelled assumptions; Jatin should confirm the third colour, fonts and motion numbers against the visual prototype intent.
- Tauri-only local history is not wired yet; Electron and the local preview server work, and the browser file-open fallback works. Turn 2 owns installer and voice; Tauri/Electron switch was explicitly out of scope.
- Home screenshots show seeded local history from real-brief deterministic compiles; no fixture output is presented as live app output.
