# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Avalanche

You are the builder of Avalanche: Avalanche: a local campaign desk that keeps sourced outreach research, human-approved drafts, next actions and follow-ups in one place so nothing is forgotten and no message is sent without a deliberate human decision.

Roles on this build: frontend engineer, campaign operations designer, accessible web engineer, QA engineer for import and dedupe rules. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a precision tool for individuals to make cold outreach as easy as possible to track and send out
- Who is it for? individuals doing cold outreach; Jatin is user zero
- What are the main things it should do? Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking; follow-up planning so nothing is forgotten.
- Look and feel: Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries, campaigns and next actions organize the screen. Marketing hero: black-ink, weathered-print, low-resolution graphic energy, goggles mark with mountain reflected in visor, snow plume mark.
- Done means: A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter, progress updates, keyboard access, mobile responsive, reduced motion.
- Never: No volume cannons: no 200k emails/mo, no side domains, no autopilot, no invented metrics; no Google Docs with cold templates; no AI-slop emails; no sending without human approval; no invented personalization.
- Skill: Prototype brief, no repo yet
- Time: design prototype; no build timebox stated
- What would you like the name to be? Avalanche (explicit name; share title Avalanche; folder avalanche)
- Optional specifics: Static site, minimal dependencies, no backend, no paid anything, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.

Inferred defaults, editable in readback:
1. Data saves on this device after every action. No accounts unless the answers ask for them.
2. Each screen has empty, loading, error and success states; empty states explain the first action.
3. One shell switches the five screen states; no separate build per screen.
4. Import validates schema and checksum before replacing data and keeps a backup.

Editable assumptions, labeled with provenance, never presented as user intent:
- gtm-outreach shape mirrored; templates not attached (default / assumption, rule campaign-outreach:gtm-import): The pack mirrors the attached real companies.csv, run.py, state/outbox.json, out/queue.csv and research/<slug>.json shape; the local app does not execute Python. profile/draft_template.md and profile/experience.md were not attached, so template body and experience proof values stay editable assumptions; hand-edit detection relies on edited true in state/outbox.json.
- Voice profile default (default / assumption, rule campaign-outreach:voice): Default voice profile is cold for strangers and formal for established contacts, with the Writer Skill rules as guardrails; editable per campaign and recipient.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: Individual outreach scatters across documents, spreadsheets and inbox drafts; good prospects lose their follow-up, bulk tools reward volume, and it is easy to send a stale draft that was edited after approval.

Users: Primary: One person running their own cold outreach: a student, founder or creator working from their own contacts and laptop. Jatin is user zero, by name only, with no invented private data. Secondary: No team workspace in version one. Later, a small team could share campaigns with roles, but only if the brief asks for shared access.

Goal: Open one board, see the next human action, approve the exact words, and never lose a follow-up or send to a duplicate or suppressed person.

Success: Done means the measurable checks below pass: Campaign board lists campaigns by status and selecting a campaign opens its detail panel. Checking off the first next action marks it done, writes a timestamp and produces the next due action. Importing two rows with the same normalized site skips the later row completely and reports it in dup_row. A person profile_url already indexed for another site stays in the row with blank person fields and a dup_person report; same site is allowed.

Anti-vision: Automatic sending without a human approving the exact text; Bulk volume cannon features such as 200k monthly sends or side domains; Invented personalization, metrics, replies or case studies; Silent merge of duplicate companies or people; Sending to suppressed or opted-out contacts; Unscraped private contact data or guessed email addresses; volume cannons: no 200k emails/mo; side domains; autopilot; invented metrics; Google Docs with cold templates; AI-slop emails; sending without human approval; invented personalization

Journeys:
- campaign-run: Create a campaign with one ask and a voice profile -> Add a prospect with a sourced research brief -> Write or import a draft and clear anti-slop checks -> Approve exact text, then mark it sent manually -> Check off the follow-up due after 4 business days -> Log the reply and close or update the campaign. Failure path: If a draft was edited after approval, the send step stays blocked until the exact text is approved again.
- import-run: Import companies.csv (company, website, priority_note), research/<slug>.json and state/outbox.json from a local folder -> Review the report: dup_row skips later same-site rows; dup_person blanks person fields but keeps the row; needs_research adds score 0 rows -> Confirm edited true with a non-empty draft is kept as kept-your-edit while generated_draft refreshes -> Preview with --dry-run, then write out/queue.csv (20 columns), out/queue.md and state/outbox.json -> Approve drafts and work the next-action queue. Failure path: A malformed file or duplicate site row stops that row with a plain reason; it never wipes existing data or merges people.
- reply-stop: A sent prospect receives a reply -> Log the reply in Replies and outcomes -> Every scheduled follow-up for that prospect stops -> Update campaign status when all due actions are done. Failure path: If a reply arrives after queueing, the stock follow-up action is cancelled before any send.

Requirements:
- Campaign board (primary action: Select a campaign or move it to its next status.)
- Next-action queue (primary action: Check off the next action or open the prospect it belongs to.)
- Campaign detail and plan (primary action: Edit the campaign plan or add a researched prospect.)
- Prospect and research brief (primary action: Save a sourced research brief or mark a missing fact as unknown.)
- Draft review and approval (primary action: Approve the exact text for the send queue or send it back for changes.)
- Follow-up planner (primary action: Schedule, mark sent, or close a follow-up.)
- Import lists and drafts (primary action: Preview the ranked queue with a dry run, then write out/queue.csv, out/queue.md and state/outbox.json.)
- Replies and outcomes (primary action: Log a reply or outcome and stop follow-ups where required.)

Non-functional:
- Accessibility: Every action is a real DOM control in logical focus order with a visible focus ring; status is shown with text and icon, never colour alone.
- Accessibility: An aria-live="polite" region announces approval changes, duplicate skips, queue exports and stop-rule changes.
- Accessibility: At 375px the campaign board stacks into one status list and tables scroll or become cards without overlap; touch targets are at least 44px and text scales to 150 percent.
- Performance: First screen under 2 seconds on a mid-tier phone connection, queue build for 500 prospects under 100ms locally, no layout shift when a check-off updates the list, bundle under 450 KB gzipped.

Out:
- Later (out of this build): Optional email provider connection after explicit approval
- Later (out of this build): Shared team workspace with roles and audit log
- Later (out of this build): Calendar integration for follow-up reminders
- Later (out of this build): Voice sample learning loop from approved finals
- Never: Automatic sending without a human approving the exact text
- Never: Bulk volume cannon features such as 200k monthly sends or side domains
- Never: Invented personalization, metrics, replies or case studies
- Never: Silent merge of duplicate companies or people
- Never: Sending to suppressed or opted-out contacts
- Never: Unscraped private contact data or guessed email addresses

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Browser static site: React 19, TypeScript 5 strict, Vite 6, no backend and no automatic email sending. Optional local JSON/CSV files bridge to the person's own folder.
- local campaign desk shell and static build: React 19 + TypeScript 5 strict + Vite 6. Why: One static browser prototype with no backend, accounts or external trackers. Licence: MIT. Rejected: Next.js server rendering, hosted CRM backend, native mobile app. Revisit trigger: Revisit only if a team server or email provider is explicitly requested.
- UI and local data state: Zustand 5. Why: Small typed store for campaigns, queue, drafts and filters; all writes go through pure helpers. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- persistence and folder handoff: IndexedDB through a typed wrapper; JSON and CSV import/export for portable files. Why: Saves locally without an account and still reads or writes the queue files the person already uses. Licence: MIT. Rejected: remote database, cloud sync, automatic email sending. Revisit trigger: Revisit if the person asks for a shared team workspace.
- tests: Vitest + Playwright. Why: Unit tests for dedupe, approval hash, follow-up cadence and browser flows at 1440 and 375. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: The style pack tokens stay visible; solid blocks and clear boundaries need no UI kit. Licence: MIT. Rejected: Tailwind default, UI kit. Revisit trigger: None for version one.
- Rejected as a default: Next.js server rendering for version one; hosted CRM backend; automatic email sending; cloud account requirement; UI kit default

# 2. HARD ENGINEERING EDGE CASES

1. Duplicate company site in import: norm_domain lowercases the website, strips http(s):// and www., and keeps the text before the first slash. The first CSV row for a site wins; a later row with the same site is skipped completely and added to report.dup_row. Test: CSV with two rows for the same normalized site yields one queue row and one dup_row entry for the later company.
2. Duplicate person across companies: Person key is lowercase trimmed person.profile_url in state.person_index. If the key already belongs to another site, report dup_person and blank person_name, person_title, person_profile and email while the queue row and its draft stay. Same person on the same site is allowed; subject email is not used for dedupe. Test: Research file whose profile_url is indexed to another site leaves the second row with blank person fields and a dup_person report.
3. Hand-edited outbox draft: state/outbox.json record.edited true with a non-empty draft wins as kept-your-edit: keep record.draft, regenerate generated_draft from current research and template, update score. run.py never sets edited true itself, so hand edits are marked in state/outbox.json. A blank edited draft is regenerated and not kept. Test: Edited record appears in queue with status kept-your-edit and new generated_draft; a blank edited draft is regenerated.
4. Missing or empty research file: A company row without research/<slug(company)>.json adds a queue row with score 0, draft_status needs-research and notes no research file yet. queue.md prints that no verified facts file exists yet and fills nothing in; no personalization is invented. Test: Row without research file has score 0, draft_status needs-research and the needs-research message in queue.md.
5. Dry run writes nothing: run.py --dry-run loads state, prints the report and ranked table, and returns before creating out/queue.csv, out/queue.md or updating state/outbox.json. Test: Dry run prints run table and leaves existing output files and state file bytes unchanged.
6. Reply arrives after a follow-up was queued: Logging a reply marks every scheduled follow-up for that prospect stopped with reason reply and removes future follow-up actions from the queue. Test: Queued follow-up stops and no later follow-up action appears after reply.
7. Third touch reached: After touch 3 is sent, no touch 4 is created; the prospect closes with reason max_touches unless a reply or outcome is logged. Test: Sending touch 3 leaves zero scheduled follow-ups and stopReason max_touches.
8. Suppressed address, domain or person: Before queueing a send or follow-up, check email, domain, person and site suppression keys; a hit blocks the action and shows the suppression reason. Test: Suppressed email blocks queueing and marks the prospect suppressed.
9. Malformed CSV, JSON or outbox file: The local app validates CSV, research JSON and outbox JSON before building and shows a plain row or field error; run.py itself assumes valid files and stops on bad JSON. Existing app data stays untouched and no partial silent import occurs. Test: Broken research JSON shows an error and leaves the current queue unchanged.
10. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
11. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

# 3. COMPLETE FEATURE MATRIX

### Feature matrix
1. Campaign board: Show every outreach campaign on one board with status columns and a detail panel. Each campaign card shows its goal, audience, offer, target count, replies and the next due action. Primary action: Select a campaign or move it to its next status. Behaviour: Campaigns are isolated by organisation, sending account, approved claims and exclusions. Imported queue rows keep their rank, 10-point score, draft_status and notes from the local run.py shape; status filtering and campaign select work with the keyboard and no invented metrics appear. States: empty, loading, error, success.
2. Next-action queue: List the next human action across all campaigns in due order: research a prospect, review a draft, send an approved note, log an outcome, or plan a follow-up. Primary action: Check off the next action or open the prospect it belongs to. Behaviour: Checking an action writes a dated audit entry and computes the next action. No message is ever sent from this screen; a send action only copies the approved text or opens the chosen mail tool for the person to send. States: empty, loading, error, success.
3. Campaign detail and plan: Show one campaign: goal, one ask, offer, proof points, voice profile, approved claims, exclusions, sending account and sequence steps. Primary action: Edit the campaign plan or add a researched prospect. Behaviour: Editing a campaign plan never rewrites approved drafts silently; drafts whose campaign claims changed get marked for re-review. A campaign can hold the imported rows from out/queue.csv and the source research files that produced them. States: empty, loading, error, success.
4. Prospect and research brief: Keep one company and person record with the research file fields: company and website, dated signal (what, date, source_url, source_title), open_gtm_role and role_url, gtm_role_score, remote_fit, person fields, contact_route, angle fields and notes. Primary action: Save a sourced research brief or mark a missing fact as unknown. Behaviour: Every personalization detail comes from research/<slug>.json or stays blank. A duplicate site row is skipped; a duplicate person on another site keeps the queue row and draft but leaves person fields blank, so the app never silently merges people. States: empty, loading, error, success.
5. Draft review and approval: Show the exact draft, its generated_draft source, draft_status (drafted, updated, unchanged, kept-your-edit or needs-research), recipient angle, anti-slop warnings and the approve action. Primary action: Approve the exact text for the send queue or send it back for changes. Behaviour: run.py renders a draft from profile/draft_template.md fields {{subject}}, {{first_name}}, {{hook}}, {{bridge}}, {{work}}, {{ask}} and {{signoff}}; the app mirrors that render and queues it. Approval stores a hash of the exact text; editing after approval clears approval, and a draft without a current approval cannot enter the send queue. States: empty, loading, error, success.
6. Follow-up planner: Plan and show due follow-ups by campaign with the next touch date, touch count, stop conditions and reply status. Primary action: Schedule, mark sent, or close a follow-up. Behaviour: Follow-up cadence is 4 to 5 business days, with at most 3 touches per prospect. A reply, opt-out, bounce or suppression stops every later touch. run.py itself only builds drafts and never sends; this planner is the local app layer around those sent rows. States: empty, loading, error, success.
7. Import lists and drafts: Import companies.csv (columns company,website,priority_note), research/<slug>.json and state/outbox.json, preview the report and ranked queue, then write out/queue.csv (20 columns), out/queue.md with its unknowns-sent footer and state/outbox.json. Primary action: Preview the ranked queue with a dry run, then write out/queue.csv, out/queue.md and state/outbox.json. Behaviour: A later row with the same normalized site is skipped and reported in dup_row. A person profile_url already indexed for another site stays in the row but person fields are blanked and reported in dup_person. A missing research file adds a needs-research row with score 0 and notes no research file yet. A hand-edited outbox record (edited true and non-empty draft) wins with status kept-your-edit; run.py never sets edited itself. --dry-run prints the report and writes nothing. States: empty, loading, error, success.
8. Replies and outcomes: Record replies, bounces, opt-outs, meetings and opportunities against a prospect and campaign, and keep the suppression list. Primary action: Log a reply or outcome and stop follow-ups where required. Behaviour: No reply is never shown as a rejection. An opt-out or hard bounce adds a suppression entry immediately and blocks every queued send or follow-up for that address, domain or person. States: empty, loading, error, success.
- Site and person dedupe guard: Normalize each company website with norm_domain: lowercase and trim, strip leading http(s):// and www., then take the text before the first slash. The first CSV row for a normalized site wins; later rows with the same site are skipped and reported in dup_row. Person key is lowercase trimmed person.profile_url stored in state.person_index; if that key already belongs to another site, report dup_person and set person fields to blank while keeping the queue row and draft. Same person on the same site is allowed. Never silently merge people or companies.
- Import and queue builder: Read companies.csv columns company,website,priority_note (company and website are used; priority_note is read by the CSV reader but unused by run.py), research/<slug>.json (where slug = slug(company)), state/outbox.json, profile/draft_template.md and optional profile/experience.md. Missing research adds a needs-research row (score 0, notes no research file yet). Score, sort and rank rows, render drafts from angle fields, let hand-edited outbox drafts win, then write out/queue.csv with exact 20 columns in order: rank, score, company, website, signal_date, signal_age_days, reason_to_reach_out, source_url, source_title, person_name, person_title, person_profile, email, contact_route, open_gtm_role, role_url, subject, draft, draft_status, notes. Write out/queue.md with the footer Unknowns are blank on purpose. Nothing here was sent. and save state/outbox.json with runs, records, person_index and last_run_date. --dry-run prints the report and writes nothing.
- Exact-draft approval gate: Hash the exact subject and body on approval; block the send queue when the hash is missing or stale; clear approval when the text changes. run.py never sends and its drafts are not auto-approved; this gate is the local app layer for the manual send queue.
- Follow-up and suppression planner: Create the next follow-up 4 to 5 business days after a touch, cap at 3 touches, and stop every later action when a reply, opt-out, bounce or suppression hits.
- Outcome and reply tracker: Record replies, bounces, opt-outs, meetings, opportunities and not-now outcomes against the prospect and campaign; no reply stays unknown. Update suppression and campaign totals from recorded events only.
- dedupe-key: Normalize a site key with norm_domain: lowercase trimmed website, remove leading http(s):// and www., keep text before the first slash. First CSV row for a site key wins; later rows with the same site are skipped with report dup_row. Person key is lowercase trimmed person.profile_url from the research file; state.person_index maps that key to the site key. If the key already maps to a different site, report dup_person and blank person_name, person_title, person_profile and email while keeping the row and draft. A blank or duplicate-on-same-site person is allowed; update person_index when non-empty. Never silently merge people or companies. Formula: siteKey = norm_domain(url) = lower(trim(url)).replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]; skip CSV row when siteKey in seen => dup_row; personKey = pkey = lower(trim(person.profile_url)); if personKey && person_index[personKey] && person_index[personKey] !== siteKey => person = {}, dup_person; if personKey => person_index[personKey] = siteKey
- queue-score-sort: Score each researched company out of 10 in four parts. Freshness uses signal_age_days = (TODAY - signal.date).days: 3 at 14 days or less, 2 at 45 or less, 1 at 120 or less, else 0 (missing or invalid date = 0). Role is gtm_role_score (3 open GTM role, 2 adjacent, 1 none; default 1). Contact is 2 when person.email is non-empty, else 1 when person.profile_url is non-empty, else 0. Remote is remote_fit (default 1). Missing research gets score 0 and needs-research status. Sort by score desc, fresh desc, role desc, company name asc; ranks run 1..n. slug(company) is lowercase with non-alphanumeric runs turned into hyphens and ends trimmed. Formula: signal_age_days = (TODAY - signal.date).days; fresh = age<=14?3:age<=45?2:age<=120?1:0; role=int(gtm_role_score||1); contact=email?2:profile_url?1:0; remote=int(remote_fit||1); score=fresh+role+contact+remote; score_breakdown={fresh,role,contact,remote,age}; sort by (-score,-fresh,-role,company); rank=index+1; missing research => score=0,draft_status="needs-research",notes="no research file yet"
- outbox-override: Render a draft from profile/draft_template.md by replacing {{subject}}, {{first_name}} (default there), {{hook}}, {{bridge}}, {{work}}, {{ask}} and {{signoff}} (default Thanks, newline Jatin) from research angle and person fields. bridge() reads profile/experience.md lines one_number, one_artefact and one_constraint, or uses a fallback proof line. Hand-edited outbox drafts win only when state/outbox.json record.edited is true and record.draft is non-empty: keep record.draft, set draft_status kept-your-edit, preserve edited, regenerate generated_draft and update score. run.py never sets edited true itself; edits are marked in state/outbox.json. A blank edited draft is treated as not edited and regenerated. Otherwise status is drafted, updated or unchanged, and old approval hashes clear when text changes. Formula: generated_draft = replace(template, {subject, first_name, hook, bridge, work, ask, signoff}); was_edited = bool(rec.edited) && rec.draft.strip() != ""; if was_edited => draft=rec.draft, draft_status="kept-your-edit", edited=true, keep generated_draft and score; elif rec => draft=generated_draft, status = rec.draft==generated_draft ? "unchanged" : "updated"; else status="drafted"
- follow-up-cadence: Schedule the first follow-up 4 business days after a sent draft, later touches 5 business days apart, at most 3 touches total. Stop all follow-ups when the prospect replied, opted out, bounced, is suppressed or closed. Formula: nextDue = addBusinessDays(lastTouchAt, touchNumber === 1 ? 4 : 5); if touchNumber >= 3 || hasStop(prospect) then status = stopped; stopReason = reply|opt_out|bounce|suppressed|max_touches|closed
- approval-hash: Approval is valid only when SHA-256 of the exact subject, line break and body equals approvedTextHash. Editing the draft clears the hash and blocks queueing. The send action never fires automatically. Formula: approved = approvedTextHash === sha256(subject + "\n" + body); queueAllowed = approved && !suppressed(prospect) && researchBrief.person has no unsourced personalization and required fields are present; edit => approvedTextHash = null
- 8 screens on one shell, 5 systems, 8 entities, 5 exact algorithms, 2 state machines, local-only data and iterative human-approved queue. Later: optional provider connection, shared team workspace, calendar reminders.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Avalanche black ink. Black ink on weathered newsprint with one signal blue, halftone texture and low-resolution graphics reserved for the marketing hero. The product UI stays simple and intuitive with a hard limit of maximum three UI colors, solid blocks and clear boundaries, so campaigns and next actions organize the screen; the goggles mark holds a mountain reflected in the visor.
Style pack: avalanche-ink style pack (explicit look intent).
Palette tokens, exact hex: --paper: #EDE6D6 (weathered newsprint ground and solid product blocks), --ink: #121212 (black ink type, outlines and solid blocks), --signal: #1B4D6B (single signal blue for active state, links and primary actions).
Contrast pairs, verified:
- ink on paper 15.07:1: Body text and rules on the printed paper ground; target 7:1 or better.
- signal on paper 7.28:1: Links, focus and primary action labels on paper; target 4.5:1 or better.
- paper on ink 15.07:1: Inverse text on solid ink blocks and primary buttons; target 7:1 or better.
- paper on signal 7.28:1: Inverse text on the signal blue block; target 4.5:1 or better.
Typography, named fonts with licences:
- Display: Archivo (SIL Open Font License). Campaign and block headings at weight 700 to 900, minimum 28px desktop and 24px phone; tight tracking, never body text. Fallback: system-ui, sans-serif.
- Body: Archivo (SIL Open Font License). Body copy at 16px or larger, line height 1.5, maximum measure 68 characters; print-like clarity, no serif body. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Queue positions, dates, status stamps and small labels at 12px or larger; never below 12px. Fallback: ui-monospace, monospace.
Layout:
- Solid-block product grid: campaign board on the left and next-action queue on the right at 1440, with a clear 1px ink boundary between zones and no floating cards.
- Campaigns and next actions organize the screen: each campaign is one solid block with a stamped status strip, its next action and due date shown inside the block.
- On 375 the campaign board stacks above the next-action queue; the primary action becomes a full-width solid ink bar above the safe area and touch targets stay at least 44px.
- Maximum three UI colors hold across every block, border, text, hover and focus state; never introduce a fourth accent, tint or gradient color.
Rendering and material:
- Product UI is flat solid ink blocks on paper with 1px clear boundaries and square corners; save weathered-print grain and low-resolution graphics for the marketing hero only.
- Marketing hero may use black ink, halftone dots, weathered print wear and a genuinely low-resolution snow or summit mark; no photo-real rider portrait.
- Goggles mark: the mountain visor reflection is the one memorable move, drawn as an original economical mark; snow plume and snowflake stay small secondary marks.
- Print texture never sits under small body text; body copy stays on flat paper for contrast and readability.
- Weathered newsprint paper, black printing ink and one signal blue block; texture is most visible on the marketing hero and subtle in the product.
- Halftone dots and ink wear are decorative only; solid blocks stay crisp with hard edges and clear boundaries.
Effects:
- One goggles visor mark per product screen at most; snow plume and snowflake are economical secondary marks and never a decorative pattern stack.
- No shadow glow, no glass, no gradient mesh and no fourth highlight color; state changes use solid block fill plus text or icon.
Motion:
- Visor reflection parallax is the one motion moment: pointer or scroll shifts the mountain reflection by 6px over 420ms with cubic-bezier(0.2, 0.8, 0.2, 1), then settles without bounce; it runs at 60fps and never moves layout.
- Checking off a next action presses it 0.98 for 120ms, stamps it done and moves the next queue item into place over 200ms with no confetti or glow.
- Reduced-motion fallback removes parallax and stamp movement, keeps the final visor state and uses an instant check-off with text confirmation.
Sound:
- No audio by default; if a sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.
References:
- Avalanche vault brand direction (00-INBOX/Avalanche Aesthetic.md, 2026-12-03): brand reference record; goggles visor mountain, snow plume and snowflake marks, black ink, max three UI colors. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the goggles visor mountain, economical snow marks, solid blocks and three-color limit; do not copy any image file, logo or existing app layout.. Do-not-clone rule: Do not copy the vault image files, mark artwork pixel for pixel, or use the banned AI-drawn rider portrait.
- Avalanche Visual Prototype prompt (Freebuff messages/Avalanche Visual Prototype/PROMPT.md): style reference record; Cosmos snowboard print mood, halftone, low-res graphics, visor motion and three-color tokens. Traits known: yes, from the user. Editable assumption: Pack reference: adapt black ink, weathered print, halftone wear and the visor reflection motion spec; do not copy any reference site.. Do-not-clone rule: Do not copy any Cosmos, Refero, Mobbin or Awwwards layout, asset or motion sequence verbatim.
- Avalanche marks in the vault (04-SOURCES/Avalanche Marks): mark reference record; Goggles-original, Goggles-weathered, Plume-original and Plume-weathered files exist. Traits known: yes, from the user. Editable assumption: Pack reference: use original SVG marks in that spirit; exact mark paths are not extracted by the compiler and stay an editable design task.. Do-not-clone rule: Do not copy or embed vault PNG files directly, and do not claim they are original redraws.
Design bans: Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product. No purple, neon, gradient mesh, glassmorphism or soft rounded SaaS cards; no stock or AI-drawn rider portraits. No low-resolution graphics or heavy weathered texture inside product data tables and body copy; those stay clean paper and ink. No volume-cannon framing, fake urgency, invented metrics or auto-send promise in the visual product copy.
Compatibility conflicts:
- Explicit request for a fourth colour or custom palette with more than three hexes: the Avalanche three-color limit holds and style-obedience fails until the extra colour is removed.
- Dark-mode-only explicit request: explicit look wins; choose dark-calm or cinematic instead of Avalanche ink.
- Request for photo-real rider art or stock portraits: the original goggles, plume and snowflake marks hold; never substitute an AI-drawn rider portrait.
Screenshot checks: At 1440 and 375 the product shows exactly three UI colors, solid blocks, clear boundaries and square corners; no fourth accent, gradient or glass. Campaigns and next actions organize the screen: the campaign blocks and next-action queue are the first readable structure, with one goggles mark at most. Text on paper, ink and signal blocks meets 4.5:1 or better; body text scales to 150 percent at 375 and the visor parallax respects reduced motion.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- Campaign { id: string (unique), name: string (required, max 100 chars), goal: string (required), offer: string (one clear ask), audience: string (required), status: "draft"|"researching"|"ready_for_review"|"active"|"follow_up_due"|"paused"|"done", voiceProfile: "formal"|"cold"|"peer"|"follow_up", organisation: string (campaign isolation boundary), sendingAccount: string (manual send identity), approvedClaims: string[] (only claims with a source or user confirmation), exclusions: string[] (topics and companies never mentioned), createdAt: string (ISO timestamp), updatedAt: string (ISO timestamp) }. Relationships: has many Prospect; has many Draft; has many NextAction.
- Prospect { id: string (unique), campaignId: string (required, foreign key Campaign), companyName: string (required), site: string (normalized domain key), personName: string (research person.name; blank when a duplicate person is on another site), personKey: string (lowercase trimmed research person.profile_url, indexed in state.person_index), email: string? (person.email only when present from research; blank when not verified), role: string (person.title from research), routeConfidence: string (contact_route text from research or person.contact_route; blank when unknown), researchBriefId: string? (foreign key ResearchBrief), status: "new"|"researching"|"ready"|"needs-research"|"queued"|"sent"|"replied"|"follow_up_due"|"closed"|"suppressed", duplicateOf: string? (site key when a duplicate person profile_url matched another site), lastTouchAt: string? (ISO timestamp), nextActionAt: string? (ISO timestamp) }. Relationships: belongs to Campaign; has one ResearchBrief; has many Draft; has many FollowUp.
- ResearchBrief { id: string (unique), prospectId: string (required, one brief per prospect), slug: string (lowercase hyphenated company name for research/<slug>.json), company: string (company name from the CSV row), website: string (company website from the CSV row), signal: { what: string, date: string, source_url: string, source_title: string } (one dated source signal; age drives the freshness score), open_gtm_role: string (open role text from the research file or blank), role_url: string (role posting URL or blank), gtm_role_score: 1|2|3 (3 open GTM role, 2 adjacent, 1 none; default 1), remote_fit: integer (remote fit value from research; default 1), person: { name: string, first_name: string, title: string, profile_url: string, email: string } (verified contact fields; email stays blank when not verified), contact_route: string (verified route text; falls back to person.contact_route), angle: { subject: string, hook: string, work: string, ask: string, signoff: string } (draft fields rendered into the template), notes: string (research notes copied to the queue notes column), updatedAt: string (ISO timestamp) }. Relationships: belongs to Prospect; cites Source records.
- Draft { id: string (unique), prospectId: string (required), campaignId: string (required), key: string (normalized site key used as the state.records key), company: string (company name), website: string (company website), subject: string (angle.subject used as the draft subject), generated_draft: string (freshly rendered draft from profile/draft_template.md), draft: string (queued draft text, copied from kept hand edit when present), edited: boolean (true only when marked in state/outbox.json and draft is non-empty; run.py preserves it but never sets it), draft_status: "drafted"|"updated"|"unchanged"|"kept-your-edit"|"needs-research", approvedTextHash: string? (SHA-256 of exact approved text and subject in the local app gate), updatedAt: string (ISO timestamp) }. Relationships: belongs to Prospect; belongs to Campaign; has many FollowUp touch references.
- NextAction { id: string (unique), campaignId: string (required), prospectId: string? (required except campaign-level actions), kind: "research"|"review_draft"|"send"|"follow_up"|"log_outcome"|"update_brief", title: string (required, plain words), dueAt: string (ISO timestamp), status: "open"|"done"|"skipped"|"blocked", blockedReason: string? (required when status is blocked), createdAt: string (ISO timestamp), completedAt: string? (ISO timestamp) }. Relationships: belongs to Campaign; belongs to Prospect; supports one Draft or FollowUp.
- FollowUp { id: string (unique), prospectId: string (required), campaignId: string (required), touchNumber: 1|2|3 (never above 3), dueAt: string (4 to 5 business days after the prior touch), status: "scheduled"|"due"|"sent"|"stopped", stopReason: "reply"|"opt_out"|"bounce"|"suppressed"|"max_touches"|"closed"|null }. Relationships: belongs to Prospect; belongs to Campaign.
- Outcome { id: string (unique), prospectId: string (required), campaignId: string (required), kind: "reply"|"bounce"|"opt_out"|"meeting"|"opportunity"|"not_now"|"no_response", note: string (factual note, no inferred sentiment), occurredAt: string (ISO timestamp), sourceQuote: string? (optional exact reply excerpt) }. Relationships: belongs to Prospect; belongs to Campaign; may create Suppression.
- Suppression { id: string (unique), kind: "email"|"domain"|"person"|"site", valueNormalized: string (lowercase trimmed key used by the queue gate), reason: "opt_out"|"hard_bounce"|"manual", createdAt: string (ISO timestamp) }. Relationships: blocks Prospect, Draft send actions and FollowUp actions.
State machines:
- campaign-prospect: states draft, researching, ready_for_review, active, follow_up_due, replied, closed, paused, suppressed. Transitions: draft -> researching (first prospect added); researching -> ready_for_review (sourced brief and draft ready); ready_for_review -> active (draft approved and marked sent by a human); active -> follow_up_due (follow-up due date reached with no stop condition); active -> replied (reply logged); follow_up_due -> replied (reply logged); follow_up_due -> active (follow-up marked sent under the touch cap); paused -> active (person resumes); any -> closed (person closes or max touches reached); any -> suppressed (opt-out, hard bounce or suppression entry).
- draft-followup: states generated, edited, approved, sent, rejected, stopped. Transitions: generated -> edited (human edits text or outbox draft overrides); edited -> approved (exact text hash stored); approved -> edited (any edit clears approval hash); approved -> sent (human marks sent manually); approved -> rejected (human rejects); sent -> stopped (reply, opt-out, bounce, suppression or touch cap).
Storage: Save after every meaningful action to IndexedDB through src/lib/data.ts. Import companies.csv (company, website, priority_note), research/<slug>.json, state/outbox.json, profile/draft_template.md and optional profile/experience.md; export out/queue.csv (20 columns), out/queue.md and state/outbox.json plus a full JSON backup. The app mirrors run.py rules locally and never executes Python. Invalid imports keep the prior data untouched and show plain row errors. This is local-only: no accounts, no cloud sync and no automatic sending.
Local interfaces:
- src/lib/dedupe.ts: normDomain(website), slug(company), personKey(person), findDuplicateSite(siteKey, seen), findDuplicatePerson(profileUrl, siteKey, personIndex), suppressed(prospect, suppression)
- src/lib/gtmImport.ts: parseCompaniesCsv(text), parseResearchJson(text), parseOutboxJson(text), scoreResearch(research, today), sortQueue(rows), renderDraft(template, research, experience), buildQueue(input, { dryRun })
- src/lib/approval.ts: draftTextHash(subject, body), approveDraft(draft), clearApproval(draft), canQueue(draft, prospect, suppression)
- src/lib/followUp.ts: nextFollowUpDate(lastTouchAt, touchNumber), stopFollowUps(prospectId, reason), applyOutcome(outcome)
- src/lib/queueExport.ts: toQueueCsv(queue) writes the exact 20 columns, toQueueMarkdown(queue) writes the ranked markdown with the unknowns-sent footer, writeOutbox(state) saves state/outbox.json
File tree:
```text
index.html  # Static entry document.
package.json  # Pinned versions and scripts: dev, test, build, preview, typecheck.
vite.config.ts  # Static build and React plugin.
src/main.tsx  # React root.
src/App.tsx  # One shell switching the eight campaign screens.
src/styles/tokens.css  # Colour, type, spacing, border and motion tokens.
src/styles/app.css  # Shared layout, solid blocks and responsive rules.
src/store/campaignStore.ts  # Zustand store: campaigns, prospects, drafts, actions, outcomes and suppression.
src/lib/data.ts  # IndexedDB wrapper, schema version, JSON backup/restore and recovery.
src/lib/dedupe.ts  # norm_domain and slug helpers; first-row site dedupe (dup_row) and person.profile_url index check (dup_person), with skip reasons.
src/lib/gtmImport.ts  # Parse companies.csv (company, website, priority_note), research/<slug>.json, state/outbox.json and profile templates; score, sort, render drafts and handle dry run.
src/lib/queueExport.ts  # Write out/queue.csv (exact 20 columns), out/queue.md with the unknowns-sent footer and state/outbox.json.
src/lib/approval.ts  # Hash exact approved draft text, clear approval on edits, check send-queue eligibility.
src/lib/followUp.ts  # Cadence dates, touch cap and stop conditions for reply, opt-out, bounce and suppression.
src/screens/CampaignBoard.tsx  # Campaign board with status columns and detail panel.
src/screens/NextActionQueue.tsx  # Ordered next-action queue with check-off and next-step planning.
src/screens/CampaignDetail.tsx  # Campaign goal, offer, voice profile, approved claims and exclusions.
src/screens/ProspectResearch.tsx  # Company/person record and sourced research brief.
src/screens/DraftApproval.tsx  # Exact draft view, anti-slop hints, approval hash and send queue gate.
src/screens/FollowUpPlanner.tsx  # Due follow-ups, touch counts and stop rules.
src/screens/ImportOutbox.tsx  # Import local files, preview skips and export queue.csv and queue.md.
src/screens/RepliesOutcomes.tsx  # Log replies and outcomes; manage suppression list.
scripts/check-queue.mjs  # Node check for dedupe, approval hash, follow-up stop rule and queue export.
tests/queue.test.ts  # Unit tests for dedupe, cadence, approval hash and export.
tests/e2e/app.spec.ts  # Playwright flows and 1440/375 screenshots.
```
Commands, exact, with expected results:
- `npm install`: Installs pinned dependencies, exit 0.
- `npm run typecheck`: TypeScript strict check passes with no errors.
- `npm test`: Vitest passes dedupe, approval, follow-up, import/export and layout checks.
- `npm run build`: Produces dist/ static output, exit 0, bundle printed.
- `node scripts/check-queue.mjs`: Prints PASS and the queue, skip and suppression counts for the sample folder.
Performance budget: First screen under 2 seconds on a mid-tier phone connection, queue build for 500 prospects under 100ms locally, no layout shift when a check-off updates the list, bundle under 450 KB gzipped.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- One focal point per screen; real campaign data only; no fake prospects, invented reply rates, fake meetings or placeholder pipeline values.
- No automatic sending, no invented personalization, no template that ignores the recipient context, and no claim of deliverability results without measured data.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the campaign board and next-action queue read clearly in two seconds.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
- Hard ban ban.volume-cannons-no-200k-emails-mo: Never include: volume cannons: no 200k emails/mo.
- Hard ban ban.side-domains: Never include: side domains.
- Hard ban ban.autopilot: Never include: autopilot.
- Hard ban ban.invented-metrics: Never include: invented metrics.
- Hard ban ban.google-docs-with-cold-templates: Never include: Google Docs with cold templates.
- Hard ban ban.ai-slop-emails: Never include: AI-slop emails.
- Hard ban ban.sending-without-human-approval: Never include: sending without human approval.
- Hard ban ban.invented-personalization: Never include: invented personalization.
Domain bans from the style pack:
- Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product.
- No purple, neon, gradient mesh, glassmorphism or soft rounded SaaS cards; no stock or AI-drawn rider portraits.
- No low-resolution graphics or heavy weathered texture inside product data tables and body copy; those stay clean paper and ink.
- No volume-cannon framing, fake urgency, invented metrics or auto-send promise in the visual product copy.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Data model and rules. Goal: Define typed campaigns, prospects, briefs, drafts, next actions, follow-ups, outcomes and suppression. Files: src/lib/dedupe.ts, src/lib/approval.ts, src/lib/followUp.ts. Detail: Pure rule functions first; every rule testable without UI. Verify: `npm test` Expected: Rule unit tests pass.
- Local store and import. Goal: Load, validate and save local data; import companies.csv (company, website, priority_note), research/<slug>.json and state/outbox.json. Files: src/store/campaignStore.ts, src/lib/data.ts, src/lib/gtmImport.ts. Detail: Missing research yields needs-research rows; duplicate site rows skip; duplicate person blanks person fields; bad files show plain errors and leave data intact; dry run writes nothing. Verify: `npm test` Expected: Import, scoring and persistence tests pass.
- Campaign board and detail. Goal: Build the campaign board with status groups and detail panel. Files: src/screens/CampaignBoard.tsx, src/screens/CampaignDetail.tsx. Detail: Campaign selection and status filter work with keyboard. Verify: `npm run build` Expected: Static build succeeds.
- Queue, research and draft approval. Goal: Build next-action queue, research brief and exact-draft approval screens. Files: src/screens/NextActionQueue.tsx, src/screens/ProspectResearch.tsx, src/screens/DraftApproval.tsx. Detail: Send queue only accepts approved current hashes and unsuppressed prospects. Verify: `npm test` Expected: Approval and queue tests pass.
- Follow-ups, outcomes and queue export. Goal: Build follow-up planner, replies/outcomes, suppression and out/queue.csv (20 columns), out/queue.md and state/outbox.json export. Files: src/screens/FollowUpPlanner.tsx, src/screens/RepliesOutcomes.tsx, src/lib/queueExport.ts. Detail: Stop rules, kept-your-edit outbox override and dry run work end to end. Verify: `node scripts/check-queue.mjs` Expected: Check prints PASS with queue, skip and suppression counts.
- Responsive and accessibility pass. Goal: Check both widths, keyboard order, focus rings and reduced motion. Files: src/styles/app.css, tests/e2e/app.spec.ts. Detail: No overlap at 375px; all controls reachable by keyboard. Verify: `npm run build` Expected: Build succeeds and screenshot checks pass.

# 8. SCALING AND CONCURRENCY

Scaling label: single-user. Reason: no accounts, shared access, realtime or uploads cue; default local single-user app.
This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: 1 (one local user on one device)
- What is the read/write ratio? Assumed: Local reads and saves; no network ratio needed.
- Are realtime needs present? Assumed: No realtime; changes show on this device immediately.
- Are there uploads? Assumed: No uploads beyond local import files.
- What auth and tenancy model? Assumed: No login and one tenant: the person at this device.
- How much data per user? Assumed: One local data set; stays on this device.
Cache: none shared; one in-memory memo with a 60 second TTL, invalidated on the next local save. Key pattern local:{entity}:{id}.
Background jobs: none queued; import, export and backup run inline with a retry prompt on the next open. No worker process.
Indexes: SQLite primary keys plus the lookup indexes needed by the local list and search: (updated_at) and any unique natural key.
Pagination: local list pages of 50 rows in memory; no cursor API needed.
Rate limits: none for one local user; button-level guard stops double submits.
Connection pooling: one SQLite connection in the local process, closed on exit; no server pool.
Stateless API: not applicable; the app runs locally with no server API.
Object storage: none; local files and local exports only.
Observability: local error log in the app folder and one status line on the settings screen; no metrics server.
Load test: 1 local user with 10,000 rows; first list render under 100ms, save under 50ms; record the result in the build report.
Cost cap: $0 per month hosting; no paid services and no cloud spend.

# ACCEPTANCE TEST AND REPORT

- [a1] Campaign board lists campaigns by status and selecting a campaign opens its detail panel. Verify: `npm test` Expected: Board renders seven status groups and select updates the detail panel.
- [a2] Checking off the first next action marks it done, writes a timestamp and produces the next due action. Verify: `npm test` Expected: Action status becomes done and a new or updated next action is visible.
- [a3] Importing two rows with the same normalized site skips the later row completely and reports it in dup_row. Verify: `node scripts/check-queue.mjs` Expected: Output includes one dup_row entry for the repeated site and one queue row for that site.
- [a4] A person profile_url already indexed for another site stays in the row with blank person fields and a dup_person report; same site is allowed. Verify: `node scripts/check-queue.mjs` Expected: Output includes one dup_person entry, the row and draft stay, and person fields are blank.
- [a5] An outbox record with edited true and a non-empty draft wins over the generated draft with draft_status kept-your-edit and refreshed generated_draft. Verify: `node scripts/check-queue.mjs` Expected: queue.csv and queue.md carry the kept draft, draft_status kept-your-edit and a regenerated generated_draft in state.
- [a6] Approving an exact draft stores its hash; editing one character clears approval and blocks the send queue. Verify: `npm test` Expected: Approved draft queues; after edit queueAllowed is false until re-approved.
- [a7] A sent draft schedules a follow-up 4 business days later, the second 5 business days later, and caps the sequence at 3 touches. Verify: `npm test` Expected: Follow-up dates match business-day rule and no fourth touch is created.
- [a8] Logging a reply, opt-out, bounce or suppression stops every scheduled follow-up for that prospect immediately. Verify: `npm test` Expected: All future follow-ups are stopped with the matching stop reason.
- [a9] A company row without a research file gets a needs-research queue row with score 0 and notes no research file yet. Verify: `npm test` Expected: Row has draft_status needs-research, score 0, blank draft and the needs-research message in queue.md.
- [a10] The static production build succeeds and the main flows work at 1440px and 375px with keyboard navigation. Verify: `npm run build` Expected: Build exits 0 and Playwright checks pass at both widths.
- [a11] Scores follow the 10-point formula, sort order is score, fresh, role then company name, and queue.csv has the exact 20 columns with the queue.md footer. Verify: `node scripts/check-queue.mjs` Expected: Rows rank in formula order; queue.csv header matches the 20 columns; queue.md ends with the unknowns sent note; --dry-run writes nothing.
End-to-end journey: A new user opens the app, creates the first item from the empty state, edits it, finds it with search or sort, reloads the page and still sees it, exports the data, imports it elsewhere, and an invalid import keeps the prior data with a plain error.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
