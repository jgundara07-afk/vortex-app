# Gate 6 turn 1 sources, assumptions and missing lines

Lane: off. **Built from Vortex rules. No model lane ran.**

## 1. Avalanche style pack (`avalanche-ink`)

Sources read (read-only vault):
- `00-INBOX/Avalanche Aesthetic.md` — Dec 3 direction: goggles with a mountain reflected in the visor; explore mountain, snow plume and snowflake marks; rider portrait feels too AI-drawn; save tougher black-ink art direction and genuinely low-resolution graphics for marketing; product simple and intuitive; **max three UI colors**; solid blocks and clear boundaries; campaigns and next actions organize the screen; snowboarder game is backlog only.
- `Freebuff messages/Avalanche Visual Prototype/PROMPT.md` — Cosmos snowboard/print/poster mood: black ink, weathered print, halftone, low-res graphics; vault lanes Blue-Plate Halftone and Industrial Release Print; max three UI colours/tokens law; goggles visor-reflection memorable move; visor parallax/reflection motion spec'd trigger/duration/easing/settle plus reduced-motion fallback; at 60fps.
- `04-SOURCES/Avalanche Marks/` — `Goggles-original.png`, `Goggles-weathered.png`, `Plume-original.png`, `Plume-weathered.png` exist.
- `02-PROJECTS-QUESTS/Avalanche Positioning.md` — positioning, exact-draft human approval, anti-volume-cannon.

### Exact lines needed but not in the vault notes
- **Exact UI hex values and the third UI colour.** The notes say "maximum three UI colors" but do not name hexes or what the third token is. Pack assumption: paper `#EDE6D6`, ink `#121212`, signal blue `#1B4D6B`.
- **Exact typeface families and licences.** Notes do not name product UI fonts. Pack assumption: Archivo (display/body) and IBM Plex Mono (labels), both SIL Open Font License, already loaded by the app.
- **Exact motion values.** Notes require trigger, duration, easing, settle and reduced-motion fallback at 60fps, but give no numbers. Pack assumption: 420ms visor parallax, 200ms settle, 120ms reflection shift, 6px travel, `cubic-bezier(0.2, 0.8, 0.2, 1)`; none plays under reduced motion.
- **Exact mark vector paths and approval status of the snowflake mark.** Only PNG marks exist in the vault, and the notes call the snowflake an exploration. Pack says use original SVG marks in that spirit and treat exact paths as a design task.
- **Exact type sizes and spacing scale.** Notes give no scale. Pack values are labelled assumptions.

## 2. Campaign and outreach domain pack (`campaign-outreach`)

Sources read (read-only vault):
- `02-PROJECTS-QUESTS/Avalanche Positioning.md`
- `02-PROJECTS-QUESTS/Avalanche Writer Skill.md`
- `02-PROJECTS-QUESTS/Avalanche Four Agent Framework.md`
- `02-PROJECTS-QUESTS/Avalanche/People Notes.md` and `Writing Audit 2026-12-23.md`
- `02-PROJECTS-QUESTS/Cold Outreach Engine - Swift Student Challenge Concept.md`
- `02-PROJECTS-QUESTS/Internship or Paid Offer Fall 2026/Winter 2027 GTM Outreach Pilot - 2026-12-06.md`
- `10 - PERSONAL INFO/Winter GTM and Product Outreach Strategy.md`
- `09-VAULT SYSTEM/AI CONTEXT/AI Systems Session Audit - 2026-12-19.md`

Vault notes support: campaign tracker with live-role status and constraints, evidence plus bounded deliverable, verified route and contact confidence, duplicate-outreach review, next human decision; sheets tabs Campaign / Outreach Queue / Startup targets / High-fit shortlist; mark row Sent + date and Result with reply/outcome; verify routes; human approves the exact draft; sending is manual; research -> writer -> sending/deliverability -> planning; suppressed/opted-out contacts; max 3 touches; follow-up cadence; one ask; layered voice context; no invented personalization or metrics; campaign board and next-action queue.

### `gtm-outreach` folder: not reachable
Searched `/workspace`, `/tmp` and `/home` at max depth 4 for a directory named `gtm-outreach` or a file named `companies.csv`: no matches. The folder was not read.

### Exact lines needed but not in the vault notes (folder shape comes from the user description; labelled assumptions)
- Actual `companies.csv` column names, delimiter, encoding and required vs optional fields.
- Actual `research/<slug>.json` schema: exact keys, source quote shape, route confidence fields, how a missing research file is represented.
- Actual `state/outbox.json` schema and how a hand-edited draft is identified and merged; whether edited drafts invalidate approval.
- Exact duplicate matching rules for "duplicate site" (hostname vs full URL vs domain) and "duplicate person" (email vs name vs LinkedIn); what gets skipped vs merged.
- Exact `run.py` CLI flags, input/output paths, ordering, queue.csv columns and queue.md layout, and whether it writes or only reads `state/outbox.json`.
- Whether any sending or deliverability provider exists. The pack assumes no automatic sending and no external provider in version one.

Pack assumptions are printed in the compiled architecture assumptions list and in `INFERENCE.json`; the assumption node id is `assumption.campaign.gtm-folder`.
