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

Sources read (read-only vault, plus the real attached gtm-outreach files listed below):
- `02-PROJECTS-QUESTS/Avalanche Positioning.md`
- `02-PROJECTS-QUESTS/Avalanche Writer Skill.md`
- `02-PROJECTS-QUESTS/Avalanche Four Agent Framework.md`
- `02-PROJECTS-QUESTS/Avalanche/People Notes.md` and `Writing Audit 2026-12-23.md`
- `02-PROJECTS-QUESTS/Cold Outreach Engine - Swift Student Challenge Concept.md`
- `02-PROJECTS-QUESTS/Internship or Paid Offer Fall 2026/Winter 2027 GTM Outreach Pilot - 2026-12-06.md`
- `10 - PERSONAL INFO/Winter GTM and Product Outreach Strategy.md`
- `09-VAULT SYSTEM/AI CONTEXT/AI Systems Session Audit - 2026-12-19.md`

Vault notes support: campaign tracker with live-role status and constraints, evidence plus bounded deliverable, verified route and contact confidence, duplicate-outreach review, next human decision; sheets tabs Campaign / Outreach Queue / Startup targets / High-fit shortlist; mark row Sent + date and Result with reply/outcome; verify routes; human approves the exact draft; sending is manual; research -> writer -> sending/deliverability -> planning; suppressed/opted-out contacts; max 3 touches; follow-up cadence; one ask; layered voice context; no invented personalization or metrics; campaign board and next-action queue.

### `gtm-outreach` real files attached (read-only)
The folder was not reachable directly earlier. In Gate 6 turn 2 Jatin attached copies of the real files; they were read as reference only and are not copied into this repo. The campaign-outreach pack was corrected against these exact shapes:

**`companies.csv`**
- Header: `company,website,priority_note`.
- Rows include a deliberate duplicate row with the same site. `run.py` uses `csv.DictReader` and reads only `company` and `website`; `priority_note` is read by the CSV reader but unused by the script.

**`run.py` paths and flags**
- `ROOT` = script folder; inputs `companies.csv`, `research/<slug>.json`, `state/outbox.json`, `profile/draft_template.md`, optional `profile/experience.md`; output folder `out/`.
- `python3 run.py` runs the queue; `python3 run.py --dry-run` prints the report and ranked table, and returns before writing anything.
- Script prints a summary (`added`, `updated`, `kept_edit`, `unchanged`, `needs_research`, `dup_person`, `dup_row`, rank/score/company table) and final line `wrote out/queue.csv, out/queue.md, state/outbox.json`.

**Research file `research/<slug(company)>.json`**
- `slug(company)` lowercases, replaces non-alphanumeric runs with hyphens and strips end hyphens.
- Fields seen in the real sample: `company`, `website`, `signal` {`what`, `date`, `source_url`, `source_title`}, `open_gtm_role`, `role_url`, `gtm_role_score` (3 open GTM role, 2 adjacent, 1 none), `remote_fit`, `person` {`name`, `first_name`, `title`, `profile_url`, `email`}, `contact_route`, `angle` {`subject`, `hook`, `work`, `ask`, `signoff`}, `notes`.
- Missing research file: report `needs_research`, add a queue row with normalized site key, company, website, score 0, `draft_status` `needs-research`, notes `no research file yet`. `queue.md` prints `Needs research: no verified facts file yet, so nothing is filled in.` and skips the rest.

**Scoring and order**
- Score out of 10, four parts: fresh 3 if signal age <=14 days, 2 if <=45, 1 if <=120, else 0 (missing/invalid date = 0); role = `int(gtm_role_score || 1)`; contact 2 if `person.email` non-empty else 1 if `person.profile_url` non-empty else 0; remote = `int(remote_fit || 1)`.
- `score_breakdown` = {`fresh`, `role`, `contact`, `remote`, `age`}; `signal_age_days` = (today - `signal.date`).days.
- Sort: score desc, fresh desc, role desc, company name asc; ranks 1..n.

**Duplicate rules**
- Site: `norm_domain` lowercases and trims, strips leading `http(s)://` and `www.`, takes text before the first `/`. First CSV row for a site wins; later rows with the same site are skipped completely and reported in `dup_row`.
- Person: `pkey` = lowercase trimmed `person.profile_url`; `state.person_index` maps `pkey` to site key. If `pkey` already maps to a different site, report `dup_person` and set `person = {}` (person name/title/profile/email blank in the queue row) while the queue row and draft stay. Same `pkey` on the same site is allowed. No email or name-based person dedupe.

**`state/outbox.json` and hand edits**
- Shape: {`runs`, `records`, `person_index`, `last_run_date`}. `records` keyed by normalized domain; record fields: `company`, `website`, `first_seen_run`, `last_run`, `score`, `score_breakdown`, `generated_draft`, `draft`, `edited`, `draft_status`.
- Each non-dry run increments `runs`; record keeps `first_seen_run`, updates `last_run`, score and `score_breakdown`; final state saved with `last_run_date`.
- `was_edited = bool(rec.edited) and rec.draft.strip() != ''`. When true: keep `rec.draft`, status `kept-your-edit`, keep `edited` true, regenerate `generated_draft`, update score; report `kept_edit`. Otherwise draft becomes `generated_draft`; status is `unchanged` if the previous draft equals generated, `updated` if it differs, `drafted` if no previous record. run.py itself never sets `edited = true`; hand edits are marked in `state/outbox.json`. A blank edited draft is treated as not edited and regenerated.

**Draft rendering**
- Reads `profile/draft_template.md`; replaces `{{subject}}`, `{{first_name}}` (default `there`), `{{hook}}`, `{{bridge}}`, `{{work}}`, `{{ask}}`, `{{signoff}}` (default thanks + newline + name).
- `bridge()` reads `profile/experience.md` lines matching `- one_[a-z]+: ...` (`one_number`, `one_artefact`, `one_constraint`) and builds a one-line proof bridge, or uses fallback text with `[your one-line proof: the most relevant thing you have run or built]` when none exist.

**Outputs**
- `out/queue.csv`: exact 20 columns in order: `rank, score, company, website, signal_date, signal_age_days, reason_to_reach_out, source_url, source_title, person_name, person_title, person_profile, email, contact_route, open_gtm_role, role_url, subject, draft, draft_status, notes` (Python `csv` writer uses `\r\n`). `contact_route` = `research.contact_route` or `person.contact_route`; `reason_to_reach_out` = `signal.what`; source fields = signal fields; role fields and notes from research.
- `out/queue.md`: `# Outreach queue — run N — YYYY-MM-DD`; sections `## rank. company — score/10`; needs-research bullet; Why now with date and source link; Person line; Email line with `(blank — none verified)` when blank; Route line; optional Open role line; fenced draft; footer `_Unknowns are blank on purpose. Nothing here was sent._`.
- No sending, no network calls and no API keys anywhere in `run.py`.

### Remaining genuine assumptions (profile templates not attached)
- `profile/draft_template.md` body and wording, and `profile/experience.md` values, were not attached. Only the placeholder mechanics above are known from `run.py`; template body and proof bridge values stay assumptions.
- The app mirrors `run.py` in TypeScript and does NOT execute Python in version one; local changes to `run.py` must be ported to the mirror.
- Hand-edit detection depends on `edited: true` being marked in `state/outbox.json`; `run.py` preserves it but never sets it itself.
- App-only layers around the queue (exact-draft approval hash, manual send queue, 4-5 business day follow-up cadence with max 3 touches, suppression/outcomes) are local safety features, not present in `run.py`.

These remaining assumptions are printed in the compiled architecture assumptions list and `INFERENCE.json`; the assumption node id is `assumption.campaign.gtm-shape`.
