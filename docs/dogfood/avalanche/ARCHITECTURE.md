# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Avalanche (explicit)
Domain pack: campaign-outreach — campaign-outreach pack, deterministic, no model lane
Shape: tracker (confidence: low)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
Avalanche: a local campaign desk that keeps sourced outreach research, human-approved drafts, next actions and follow-ups in one place so nothing is forgotten and no message is sent without a deliberate human decision. [intent.primary] [answer.user]

Primary audience: One person running their own cold outreach: a student, founder or creator working from their own contacts and laptop. Jatin is user zero, by name only, with no invented private data. Secondary: No team workspace in version one. Later, a small team could share campaigns with roles, but only if the brief asks for shared access.

## 2. Core loop
1. Set one campaign goal, one ask and a voice profile
2. Add a prospect only with sourced facts or explicit unknowns
3. Approve the exact draft text for the send queue
4. Mark the message sent manually and schedule the next follow-up
5. Log the reply or outcome and stop or advance the campaign



## 3. Scope by timebox
Timebox: design prototype; no build timebox stated. Skill: Prototype brief, no repo yet.

In version one:
- Campaign board with status groups and campaign detail panel
- Next-action queue with human check-off and due dates
- Prospect research brief with source URLs, dates and unknowns
- Exact-draft approval gate with text hash and clear-on-edit rule
- Follow-up planner with 4 to 5 business day cadence and 3 touch cap
- Stop rules for reply, opt-out, bounce and suppression
- Local import of companies.csv, research/<slug>.json and state/outbox.json
- Duplicate site and duplicate person skip report, never silent merge
- Export of out/queue.csv and out/queue.md
- Replies, outcomes and suppression list
- Local-only storage with JSON export and import

Later:
- Optional email provider connection after explicit approval
- Shared team workspace with roles and audit log
- Calendar integration for follow-up reminders
- Voice sample learning loop from approved finals

Never:
- Automatic sending without a human approving the exact text
- Bulk volume cannon features such as 200k monthly sends or side domains
- Invented personalization, metrics, replies or case studies
- Silent merge of duplicate companies or people
- Sending to suppressed or opted-out contacts
- Unscraped private contact data or guessed email addresses

[timebox.primary] [skill.level]

## 4. User journeys
### campaign-run
1. Create a campaign with one ask and a voice profile
2. Add a prospect with a sourced research brief
3. Write or import a draft and clear anti-slop checks
4. Approve exact text, then mark it sent manually
5. Check off the follow-up due after 4 business days
6. Log the reply and close or update the campaign
Failure: If a draft was edited after approval, the send step stays blocked until the exact text is approved again.
### import-run
1. Import companies.csv, research files and outbox.json from a local folder
2. Review duplicate site and duplicate person skips
3. Confirm hand-edited outbox drafts win
4. Write out/queue.csv and out/queue.md
5. Approve drafts and work the next-action queue
Failure: A malformed file or duplicate row stops that row with a plain reason; it never wipes existing data or merges people.
### reply-stop
1. A sent prospect receives a reply
2. Log the reply in Replies and outcomes
3. Every scheduled follow-up for that prospect stops
4. Update campaign status when all due actions are done
Failure: If a reply arrives after queueing, the stock follow-up action is cancelled before any send.

## 5. Screens
- **Campaign board** (campaign-board): Show every outreach campaign on one board with status columns and a detail panel. Each campaign card shows its goal, audience, offer, target count, replies and the next due action. Primary action: Select a campaign or move it to its next status.. States: empty, loading, error, success. Campaigns are isolated by organisation, sending account, approved claims and exclusions. Status filtering and campaign select work with the keyboard; no invented metrics appear. [screen.campaign-board]
- **Next-action queue** (next-action-queue): List the next human action across all campaigns in due order: research a prospect, review a draft, send an approved note, log an outcome, or plan a follow-up. Primary action: Check off the next action or open the prospect it belongs to.. States: empty, loading, error, success. Checking an action writes a dated audit entry and computes the next action. No message is ever sent from this screen; a send action only copies the approved text or opens the chosen mail tool for the person to send. [screen.next-action-queue]
- **Campaign detail and plan** (campaign-detail): Show one campaign: goal, one ask, offer, proof points, voice profile, approved claims, exclusions, sending account and sequence steps. Primary action: Edit the campaign plan or add a researched prospect.. States: empty, loading, error, success. Editing a campaign plan never rewrites approved drafts silently; drafts whose campaign claims changed get marked for re-review. [screen.campaign-detail]
- **Prospect and research brief** (prospect-research): Keep one company and person record with sourced facts, source links and dates, unknowns, contact route confidence, duplicate warning and a bounded deliverable idea. Primary action: Save a sourced research brief or mark a missing fact as unknown.. States: empty, loading, error, success. Every personalization detail needs a source link or an explicit unknown. A duplicate site or duplicate person opens a warning instead of adding a second queue row. [screen.prospect-research]
- **Draft review and approval** (draft-approval): Show the exact draft, its voice profile, recipient context, word count, one ask, anti-slop warnings and the approve action. Primary action: Approve the exact text for the send queue or send it back for changes.. States: empty, loading, error, success. Approval stores a hash of the exact text. Editing after approval clears approval; a draft without a current approval cannot enter the send queue. [screen.draft-approval]
- **Follow-up planner** (follow-up-planner): Plan and show due follow-ups by campaign with the next touch date, touch count, stop conditions and reply status. Primary action: Schedule, mark sent, or close a follow-up.. States: empty, loading, error, success. Follow-up cadence is 4 to 5 business days, with at most 3 touches per prospect. A reply, opt-out, bounce or suppression stops every later touch. [screen.follow-up-planner]
- **Import lists and drafts** (import-outbox): Import local company rows, research files and hand-edited drafts, preview duplicate site and duplicate person skips, then write the queue as CSV and Markdown. Primary action: Preview the deduped queue and write queue.csv and queue.md.. States: empty, loading, error, success. A duplicate site/domain or duplicate person is skipped and listed with the reason; it is never silently merged. A hand-edited outbox draft wins over a generated draft and is labelled so. [screen.import-outbox]
- **Replies and outcomes** (replies-outcomes): Record replies, bounces, opt-outs, meetings and opportunities against a prospect and campaign, and keep the suppression list. Primary action: Log a reply or outcome and stop follow-ups where required.. States: empty, loading, error, success. No reply is never shown as a rejection. An opt-out or hard bounce adds a suppression entry immediately and blocks every queued send or follow-up for that address, domain or person. [screen.replies-outcomes]

## 6. Systems and responsibilities
- **Site and person dedupe guard** (dedupe-guard): Normalize company site domains and person keys, check every import and manual add against existing prospects, skip exact duplicates and return the reason. Never silently merge two different people or companies. Inputs: import rows, existing Prospect list. Outputs: accepted prospects, skipped duplicate rows with reason. 
- **Import and queue builder** (queue-builder): Read local companies.csv, research/<slug>.json and state/outbox.json, attach sourced research, let hand-edited outbox drafts win, then write deterministic out/queue.csv and out/queue.md. Inputs: companies.csv, research/<slug>.json, state/outbox.json. Outputs: queue.csv, queue.md, skip report. 
- **Exact-draft approval gate** (approval-gate): Hash the exact subject and body on approval; block the send queue when the hash is missing or stale; clear approval when the text changes. Sending stays a manual human action. Inputs: Draft, approval click. Outputs: approvedTextHash, send-queue eligibility, audit entry. 
- **Follow-up and suppression planner** (follow-up-planner): Create the next follow-up 4 to 5 business days after a touch, cap at 3 touches, and stop every later action when a reply, opt-out, bounce or suppression hits. Inputs: touch log, Outcome, Suppression. Outputs: NextAction with due date, FollowUp status, stopped follow-ups. 
- **Outcome and reply tracker** (outcome-tracker): Record replies, bounces, opt-outs, meetings, opportunities and not-now outcomes against the prospect and campaign; no reply stays unknown. Update suppression and campaign totals from recorded events only. Inputs: Outcome entry, current campaign status. Outputs: updated Prospect status, campaign totals, suppression entries. 

## 7. Entities and fields
- **Campaign**: id: string (unique); name: string (required, max 100 chars); goal: string (required); offer: string (one clear ask); audience: string (required); status: "draft"|"researching"|"ready_for_review"|"active"|"follow_up_due"|"paused"|"done"; voiceProfile: "formal"|"cold"|"peer"|"follow_up"; organisation: string (campaign isolation boundary); sendingAccount: string (manual send identity); approvedClaims: string[] (only claims with a source or user confirmation); exclusions: string[] (topics and companies never mentioned); createdAt: string (ISO timestamp); updatedAt: string (ISO timestamp). Relationships: has many Prospect; has many Draft; has many NextAction. 
- **Prospect**: id: string (unique); campaignId: string (required, foreign key Campaign); companyName: string (required); site: string (normalized domain key); personName: string (required); personKey: string (normalized person key: verified email or name plus company); email: string? (only when verified from an official source); role: string (target person role); routeConfidence: "high"|"medium"|"low"|"none"; researchBriefId: string? (foreign key ResearchBrief); status: "new"|"researching"|"ready"|"queued"|"sent"|"replied"|"follow_up_due"|"closed"|"suppressed"; duplicateOf: string? (prospect id when a duplicate site or person was matched); lastTouchAt: string? (ISO timestamp); nextActionAt: string? (ISO timestamp). Relationships: belongs to Campaign; has one ResearchBrief; has many Draft; has many FollowUp. 
- **ResearchBrief**: id: string (unique); prospectId: string (required, one brief per prospect); slug: string (lowercase filename stem for research/<slug>.json); sources: Array<{url: string, retrievedAt: string, quote: string}> (every non-unknown fact cites one); verifiedFacts: string[] (quoted or paraphrased from a source); unknowns: string[] (missing facts stay visible, never guessed); hook: string (one relevant observation with a source); fitReason: string (why this person and campaign match); deliverableIdea: string? (small bounded artifact when the campaign offers one); updatedAt: string (ISO timestamp). Relationships: belongs to Prospect; cites Source records. 
- **Draft**: id: string (unique); prospectId: string (required); campaignId: string (required); voiceProfile: "formal"|"cold"|"peer"|"follow_up"; text: string (the exact message body); wordCount: integer (cold target 90 to 130 words unless profile says longer); oneAsk: string (one clear ask); status: "generated"|"edited"|"approved"|"sent"|"rejected"; approvedTextHash: string? (SHA-256 of exact approved text and subject); editedInOutbox: boolean (hand-edited draft from state/outbox.json); updatedAt: string (ISO timestamp). Relationships: belongs to Prospect; belongs to Campaign; has many FollowUp touch references. 
- **NextAction**: id: string (unique); campaignId: string (required); prospectId: string? (required except campaign-level actions); kind: "research"|"review_draft"|"send"|"follow_up"|"log_outcome"|"update_brief"; title: string (required, plain words); dueAt: string (ISO timestamp); status: "open"|"done"|"skipped"|"blocked"; blockedReason: string? (required when status is blocked); createdAt: string (ISO timestamp); completedAt: string? (ISO timestamp). Relationships: belongs to Campaign; belongs to Prospect; supports one Draft or FollowUp. 
- **FollowUp**: id: string (unique); prospectId: string (required); campaignId: string (required); touchNumber: 1|2|3 (never above 3); dueAt: string (4 to 5 business days after the prior touch); status: "scheduled"|"due"|"sent"|"stopped"; stopReason: "reply"|"opt_out"|"bounce"|"suppressed"|"max_touches"|"closed"|null. Relationships: belongs to Prospect; belongs to Campaign. 
- **Outcome**: id: string (unique); prospectId: string (required); campaignId: string (required); kind: "reply"|"bounce"|"opt_out"|"meeting"|"opportunity"|"not_now"|"no_response"; note: string (factual note, no inferred sentiment); occurredAt: string (ISO timestamp); sourceQuote: string? (optional exact reply excerpt). Relationships: belongs to Prospect; belongs to Campaign; may create Suppression. 
- **Suppression**: id: string (unique); kind: "email"|"domain"|"person"|"site"; valueNormalized: string (lowercase trimmed key used by the queue gate); reason: "opt_out"|"hard_bounce"|"manual"; createdAt: string (ISO timestamp). Relationships: blocks Prospect, Draft send actions and FollowUp actions. 

## 8. State machines
- **campaign-prospect**: states draft, researching, ready_for_review, active, follow_up_due, replied, closed, paused, suppressed. Transitions: draft -> researching (first prospect added); researching -> ready_for_review (sourced brief and draft ready); ready_for_review -> active (draft approved and marked sent by a human); active -> follow_up_due (follow-up due date reached with no stop condition); active -> replied (reply logged); follow_up_due -> replied (reply logged); follow_up_due -> active (follow-up marked sent under the touch cap); paused -> active (person resumes); any -> closed (person closes or max touches reached); any -> suppressed (opt-out, hard bounce or suppression entry).
- **draft-followup**: states generated, edited, approved, sent, rejected, stopped. Transitions: generated -> edited (human edits text or outbox draft overrides); edited -> approved (exact text hash stored); approved -> edited (any edit clears approval hash); approved -> sent (human marks sent manually); approved -> rejected (human rejects); sent -> stopped (reply, opt-out, bounce, suppression or touch cap).

## 9. Algorithms and formulas
- **dedupe-key**: Normalize a site key by lowercasing the host, removing scheme, leading www and trailing slash or path. Normalize a person key by verified lowercase email when present, else lowercase trimmed person name plus company site key. Skip a row when either key already exists in the same campaign or in the suppression list; list the skip reason instead of merging silently. Formula: `siteKey = host(stripScheme(lower(site))).replace(/^www\./, ""); personKey = verifiedEmail ? lower(email) : lower(name) + "@" + siteKey; skip if siteKey in existingSites || personKey in existingPersons || suppressed(siteKey, personKey)`. 
- **outbox-override**: When state/outbox.json contains a hand-edited draft for a prospect slug or person key, it wins over the generated draft. Mark editedInOutbox true and clear any old approval hash because the text changed. Formula: `if outbox[key] exists: draft.text = outbox[key].text; draft.editedInOutbox = true; draft.approvedTextHash = null; draft.status = "edited"`. 
- **follow-up-cadence**: Schedule the first follow-up 4 business days after a sent draft, later touches 5 business days apart, at most 3 touches total. Stop all follow-ups when the prospect replied, opted out, bounced, is suppressed or closed. Formula: `nextDue = addBusinessDays(lastTouchAt, touchNumber === 1 ? 4 : 5); if touchNumber >= 3 || hasStop(prospect) then status = stopped; stopReason = reply|opt_out|bounce|suppressed|max_touches|closed`. 
- **approval-hash**: Approval is valid only when SHA-256 of the exact subject, line break and body equals approvedTextHash. Editing the draft clears the hash and blocks queueing. The send action never fires automatically. Formula: `approved = approvedTextHash === sha256(subject + "\n" + body); queueAllowed = approved && !suppressed(prospect) && researchBrief.unknowns has no unsourced personalization; edit => approvedTextHash = null`. 

## 10. Content model and seed content
One local workspace document holds campaigns, prospects, briefs, drafts, actions, follow-ups, outcomes and suppression entries. No external database or email provider is connected in version one.

- No fake prospects, replies, meetings or customer counts ship. Empty states explain the first action and import previews use files the person supplies.

Authoring: The person creates campaigns and imports local CSV/JSON files; sample fixtures in tests are labelled test fixtures only. Approval records the exact text hash.

Correctness: Every prospect fact cites a source URL and date or is marked unknown. Counts on the board come from stored records only; no invented conversion rates or reply rates are shown.



## 11. Design translation
Style pack: avalanche-ink — avalanche-ink style pack (explicit look intent)
Aesthetic: Avalanche black ink. Black ink on weathered newsprint with one signal blue, halftone texture and low-resolution graphics reserved for the marketing hero. The product UI stays simple and intuitive with a hard limit of maximum three UI colors, solid blocks and clear boundaries, so campaigns and next actions organize the screen; the goggles mark holds a mountain reflected in the visor.
Tokens: paper #EDE6D6, ink #121212, signal #1B4D6B
Type: Display Archivo; Body Archivo; Label IBM Plex Mono
Layout: Solid-block product grid: campaign board on the left and next-action queue on the right at 1440, with a clear 1px ink boundary between zones and no floating cards. Campaigns and next actions organize the screen: each campaign is one solid block with a stamped status strip, its next action and due date shown inside the block. On 375 the campaign board stacks above the next-action queue; the primary action becomes a full-width solid ink bar above the safe area and touch targets stay at least 44px. Maximum three UI colors hold across every block, border, text, hover and focus state; never introduce a fourth accent, tint or gradient color.
Material and motion: Weathered newsprint paper, black printing ink and one signal blue block; texture is most visible on the marketing hero and subtle in the product. Halftone dots and ink wear are decorative only; solid blocks stay crisp with hard edges and clear boundaries. Visor reflection parallax is the one motion moment: pointer or scroll shifts the mountain reflection by 6px over 420ms with cubic-bezier(0.2, 0.8, 0.2, 1), then settles without bounce; it runs at 60fps and never moves layout. Checking off a next action presses it 0.98 for 120ms, stamps it done and moves the next queue item into place over 200ms with no confetti or glow. Reduced-motion fallback removes parallax and stamp movement, keeps the final visor state and uses an instant check-off with text confirmation.
Sound: No audio by default; if a sound is added later it starts only after a user action, with mute first-class.
[style.pack] [style.tokens] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Browser static site: React 19, TypeScript 5 strict, Vite 6, no backend and no automatic email sending. Optional local JSON/CSV files bridge to the person's own folder.
- **local campaign desk shell and static build**: React 19 + TypeScript 5 strict + Vite 6. Why: One static browser prototype with no backend, accounts or external trackers. Licence: MIT. Rejected: Next.js server rendering, hosted CRM backend, native mobile app. Revisit: Revisit only if a team server or email provider is explicitly requested..
- **UI and local data state**: Zustand 5. Why: Small typed store for campaigns, queue, drafts and filters; all writes go through pure helpers. Licence: MIT. Rejected: Redux Toolkit. Revisit: None for version one..
- **persistence and folder handoff**: IndexedDB through a typed wrapper; JSON and CSV import/export for portable files. Why: Saves locally without an account and still reads or writes the queue files the person already uses. Licence: MIT. Rejected: remote database, cloud sync, automatic email sending. Revisit: Revisit if the person asks for a shared team workspace..
- **tests**: Vitest + Playwright. Why: Unit tests for dedupe, approval hash, follow-up cadence and browser flows at 1440 and 375. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
- **styling**: CSS variables and plain CSS modules. Why: The style pack tokens stay visible; solid blocks and clear boundaries need no UI kit. Licence: MIT. Rejected: Tailwind default, UI kit. Revisit: None for version one..
Rejected as defaults: Next.js server rendering for version one; hosted CRM backend; automatic email sending; cloud account requirement; UI kit default
Scaling label: single-user — no accounts, shared access, realtime or uploads cue; default local single-user app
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

## 13. File tree and module boundaries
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
src/lib/dedupe.ts  # Site key and person key normalization, duplicate detection and skip reasons.
src/lib/gtmImport.ts  # Parse local companies.csv, research/<slug>.json and state/outbox.json with validation.
src/lib/queueExport.ts  # Write deterministic queue.csv and queue.md plus the skip report.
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

## 14. Data storage, migration and privacy
Save after every meaningful action to IndexedDB through src/lib/data.ts. Import companies.csv, research/<slug>.json and state/outbox.json from local files; export out/queue.csv and out/queue.md plus a full JSON backup. Invalid imports keep the prior data untouched and show plain row errors. This is local-only: no accounts, no cloud sync and no automatic sending.



## 15. Local interfaces
- src/lib/dedupe.ts: normalizeSiteKey(site), normalizePersonKey(person), findDuplicate(prospect, existing), suppressed(prospect, suppression)
- src/lib/gtmImport.ts: parseCompaniesCsv(text), parseResearchJson(text), parseOutboxJson(text), buildQueue(input)
- src/lib/approval.ts: draftTextHash(subject, body), approveDraft(draft), clearApproval(draft), canQueue(draft, prospect, suppression)
- src/lib/followUp.ts: nextFollowUpDate(lastTouchAt, touchNumber), stopFollowUps(prospectId, reason), applyOutcome(outcome)
- src/lib/queueExport.ts: toQueueCsv(queue), toQueueMarkdown(queue, skips)

## 16. Accessibility
- Every action is a real DOM control in logical focus order with a visible focus ring; status is shown with text and icon, never colour alone.
- An aria-live="polite" region announces approval changes, duplicate skips, queue exports and stop-rule changes.
- At 375px the campaign board stacks into one status list and tables scroll or become cards without overlap; touch targets are at least 44px and text scales to 150 percent.

## 17. Performance budgets
- First screen under 2 seconds on a mid-tier phone connection, queue build for 500 prospects under 100ms locally, no layout shift when a check-off updates the list, bundle under 450 KB gzipped.

## 18. Edge cases and failure states
1. **Duplicate company site in import**: Two rows share one normalized domain; the second row is skipped with reason duplicate site and is listed in the skip report, never merged into the first person. Test: Import with two rows for the same host yields one prospect and one duplicate-site skip.
2. **Duplicate person across rows or campaigns**: A verified email or normalized name plus company matches an existing person key; the second row is skipped with reason duplicate person and the existing history stays intact. Test: Import two rows with the same verified email yields one prospect and one duplicate-person skip.
3. **Hand-edited outbox draft**: state/outbox.json holds an edited draft for a prospect; it wins over the generated draft, is marked hand-edited and clears any earlier approval hash. Test: Outbox text appears in queue output and approvedTextHash is empty until re-approved.
4. **Missing or empty research file**: A company row without research/<slug>.json stays in the queue as needing research; unknowns stay visible and no personalization is invented. Test: Row without research file gets an update_brief action and empty verified facts.
5. **Reply arrives after a follow-up was queued**: Logging a reply marks every scheduled follow-up for that prospect stopped with reason reply and removes future follow-up actions from the queue. Test: Queued follow-up stops and no later follow-up action appears after reply.
6. **Third touch reached**: After touch 3 is sent, no touch 4 is created; the prospect closes with reason max_touches unless a reply or outcome is logged. Test: Sending touch 3 leaves zero scheduled follow-ups and stopReason max_touches.
7. **Suppressed address, domain or person**: Before queueing a send or follow-up, check email, domain, person and site suppression keys; a hit blocks the action and shows the suppression reason. Test: Suppressed email blocks queueing and marks the prospect suppressed.
8. **Malformed CSV, JSON or outbox file**: Invalid files are rejected with a plain row or field error; prior data stays untouched and no partial silent import occurs. Test: Broken research JSON shows an error and leaves the current queue unchanged.
9. **Single-user label**: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
10. **Local store limit**: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

## 19. Acceptance tests
- [a1] Campaign board lists campaigns by status and selecting a campaign opens its detail panel. Command: `npm test` Expected: Board renders seven status groups and select updates the detail panel.
- [a2] Checking off the first next action marks it done, writes a timestamp and produces the next due action. Command: `npm test` Expected: Action status becomes done and a new or updated next action is visible.
- [a3] Importing two rows with the same site skips the second with a duplicate-site reason and never merges records. Command: `node scripts/check-queue.mjs` Expected: Output includes duplicate-site skip and exactly one kept prospect.
- [a4] Importing two rows with the same verified person key skips the second with a duplicate-person reason. Command: `node scripts/check-queue.mjs` Expected: Output includes duplicate-person skip and keeps the first prospect history.
- [a5] A hand-edited draft in state/outbox.json wins over the generated draft and is marked hand-edited with no approval hash. Command: `node scripts/check-queue.mjs` Expected: queue.md contains the outbox text and editedInOutbox true; hash is empty.
- [a6] Approving an exact draft stores its hash; editing one character clears approval and blocks the send queue. Command: `npm test` Expected: Approved draft queues; after edit queueAllowed is false until re-approved.
- [a7] A sent draft schedules a follow-up 4 business days later, the second 5 business days later, and caps the sequence at 3 touches. Command: `npm test` Expected: Follow-up dates match business-day rule and no fourth touch is created.
- [a8] Logging a reply, opt-out, bounce or suppression stops every scheduled follow-up for that prospect immediately. Command: `npm test` Expected: All future follow-ups are stopped with the matching stop reason.
- [a9] A company row without a research file gets a research action and shows unknown facts instead of invented personalization. Command: `npm test` Expected: Missing-research row has empty verified facts and an update-brief action.
- [a10] The static production build succeeds and the main flows work at 1440px and 375px with keyboard navigation. Command: `npm run build` Expected: Build exits 0 and Playwright checks pass at both widths.

## 20. Build slices
- **Data model and rules**: Define typed campaigns, prospects, briefs, drafts, next actions, follow-ups, outcomes and suppression. Files: src/lib/dedupe.ts, src/lib/approval.ts, src/lib/followUp.ts. Detail: Pure rule functions first; every rule testable without UI. Verify: `npm test`. Expected: Rule unit tests pass.
- **Local store and import**: Load, validate and save local data; import companies.csv, research JSON and outbox JSON. Files: src/store/campaignStore.ts, src/lib/data.ts, src/lib/gtmImport.ts. Detail: Bad files show plain errors and leave data intact. Verify: `npm test`. Expected: Import and persistence tests pass.
- **Campaign board and detail**: Build the campaign board with status groups and detail panel. Files: src/screens/CampaignBoard.tsx, src/screens/CampaignDetail.tsx. Detail: Campaign selection and status filter work with keyboard. Verify: `npm run build`. Expected: Static build succeeds.
- **Queue, research and draft approval**: Build next-action queue, research brief and exact-draft approval screens. Files: src/screens/NextActionQueue.tsx, src/screens/ProspectResearch.tsx, src/screens/DraftApproval.tsx. Detail: Send queue only accepts approved current hashes and unsuppressed prospects. Verify: `npm test`. Expected: Approval and queue tests pass.
- **Follow-ups, outcomes and queue export**: Build follow-up planner, replies/outcomes, suppression and queue.csv/queue.md export. Files: src/screens/FollowUpPlanner.tsx, src/screens/RepliesOutcomes.tsx, src/lib/queueExport.ts. Detail: Stop rules and outbox override work end to end. Verify: `node scripts/check-queue.mjs`. Expected: Check prints PASS with queue, skip and suppression counts.
- **Responsive and accessibility pass**: Check both widths, keyboard order, focus rings and reduced motion. Files: src/styles/app.css, tests/e2e/app.spec.ts. Detail: No overlap at 375px; all controls reachable by keyboard. Verify: `npm run build`. Expected: Build succeeds and screenshot checks pass.

## 21. Risks, open questions, editable assumptions
Risks:
- The gtm-outreach folder was not reachable in this environment, so real CSV columns, research JSON fields and outbox.json shape may differ from the labelled assumptions. Verify real files before importing.
- Person identity is only as reliable as the verified email or name plus company; two people with the same name at one company can collide and need a manual review action.
- A human can still send an edited or wrong message outside the app; the approval gate protects the queue, not the person's mail client.
- Local browser storage can be cleared; JSON backup is required before clearing site data.

Assumptions:
- assumption.campaign.gtm-folder (gtm-outreach folder shape is unverified, default / assumption): The gtm-outreach folder was not reachable in this environment. File names companies.csv, research/<slug>.json, state/outbox.json, out/queue.csv, out/queue.md and the run.py flow come from the user description and stay labelled assumptions until real files are checked.
- assumption.campaign.voice-profile (Voice profile default, default / assumption): Default voice profile is cold for strangers and formal for established contacts, with the Writer Skill rules as guardrails; editable per campaign and recipient.

Conflict resolutions:
- None. Precedence order: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste.

Clarifying questions from this compile:
- None.

## 22. Anti-slop and domain bans
- One focal point per screen; real campaign data only; no fake prospects, invented reply rates, fake meetings or placeholder pipeline values.
- No automatic sending, no invented personalization, no template that ignores the recipient context, and no claim of deliverability results without measured data.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375 and revise until the campaign board and next-action queue read clearly in two seconds.
- Style ban: Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product.
- Style ban: No purple, neon, gradient mesh, glassmorphism or soft rounded SaaS cards; no stock or AI-drawn rider portraits.
- Style ban: No low-resolution graphics or heavy weathered texture inside product data tables and body copy; those stay clean paper and ink.
- Style ban: No volume-cannon framing, fake urgency, invented metrics or auto-send promise in the visual product copy.

## 23. Inference provenance summary
Decision nodes: 66. Non-echo inference nodes: 64. Assumptions: 2. Bans: 8.
- intent.primary [intent] (explicit, high): Primary intent
- ban.filler [ban] (explicit, high): No filler ban
- ban.volume-cannons-no-200k-emails-mo [ban] (explicit, high): User ban: volume cannons: no 200k emails/mo
- ban.side-domains [ban] (explicit, high): User ban: side domains
- ban.autopilot [ban] (explicit, high): User ban: autopilot
- ban.invented-metrics [ban] (explicit, high): User ban: invented metrics
- ban.google-docs-with-cold-templates [ban] (explicit, high): User ban: Google Docs with cold templates
- ban.ai-slop-emails [ban] (explicit, high): User ban: AI-slop emails
- ban.sending-without-human-approval [ban] (explicit, high): User ban: sending without human approval
- ban.invented-personalization [ban] (explicit, high): User ban: invented personalization
- timebox.primary [constraint] (explicit, high): Timebox
- skill.level [constraint] (explicit, high): Builder skill level
- answer.user [intent] (explicit, high): Who it is for
- answer.success [intent] (explicit, high): Success as stated
- name.primary [constraint] (explicit, high): Product name
- look.avalanche-ink [style] (explicit, high): Explicit look: Avalanche black ink
- style.pack [design] (style-pack, avalanche-ink:aesthetic, high): Style pack
- style.tokens [design] (style-pack, avalanche-ink:tokens, high): Palette tokens
- style.contrast [design] (style-pack, avalanche-ink:contrast, high): Contrast pairs
- style.typography [design] (style-pack, avalanche-ink:typography, high): Typography roles
- style.layout [design] (style-pack, avalanche-ink:layout, high): Layout and targets
- style.rendering [design] (style-pack, avalanche-ink:rendering, high): Rendering and material
- style.motion [design] (style-pack, avalanche-ink:motion, high): Motion
- style.sound [design] (style-pack, avalanche-ink:sound, high): Sound
- style.bans [design] (style-pack, avalanche-ink:bans, high): Style bans
- scaling.label [constraint] (domain-pack, campaign-outreach:scaling, high): Scaling label
- system.campaign.dedupe-guard [system] (domain-pack, campaign-outreach:dedupe, high): Site and person dedupe guard
- system.campaign.queue-builder [system] (domain-pack, campaign-outreach:queue-builder, high): Import and queue builder
- system.campaign.approval-gate [system] (domain-pack, campaign-outreach:approval, high): Exact-draft approval gate
- system.campaign.follow-up-planner [system] (domain-pack, campaign-outreach:follow-ups, high): Follow-up and suppression planner
- system.campaign.outcome-tracker [system] (domain-pack, campaign-outreach:outcomes, high): Outcome and reply tracker
- algorithm.campaign.dedupe-key [algorithm] (domain-pack, campaign-outreach:dedupe, high): Dedupe key rule
- algorithm.campaign.outbox-override [algorithm] (domain-pack, campaign-outreach:queue-builder, high): Outbox override rule
- algorithm.campaign.follow-up-cadence [algorithm] (domain-pack, campaign-outreach:follow-ups, high): Follow-up cadence and stop rule
- algorithm.campaign.approval-hash [algorithm] (domain-pack, campaign-outreach:approval, high): Approval hash rule
- constraint.campaign.no-auto-send [constraint] (domain-pack, campaign-outreach:no-auto-send, high): No automatic sending
- constraint.campaign.sourced-personalization [constraint] (domain-pack, campaign-outreach:sourcing, high): Sourced personalization only
- constraint.campaign.campaign-isolation [constraint] (domain-pack, campaign-outreach:isolation, high): Campaign isolation
- constraint.campaign.local-only [constraint] (domain-pack, campaign-outreach:local-only, high): Local-only version one
- entity.campaign.campaign [entity] (domain-pack, campaign-outreach:entities, high): Campaign entity
- entity.campaign.prospect [entity] (domain-pack, campaign-outreach:entities, high): Prospect entity
- entity.campaign.research [entity] (domain-pack, campaign-outreach:entities, high): ResearchBrief entity
- entity.campaign.draft [entity] (domain-pack, campaign-outreach:entities, high): Draft entity
- entity.campaign.next-action [entity] (domain-pack, campaign-outreach:entities, high): NextAction entity
- entity.campaign.follow-up [entity] (domain-pack, campaign-outreach:entities, high): FollowUp entity
- entity.campaign.outcome [entity] (domain-pack, campaign-outreach:entities, high): Outcome entity
- entity.campaign.suppression [entity] (domain-pack, campaign-outreach:entities, high): Suppression entity
- screen.campaign-board [screen] (domain-pack, campaign-outreach:screens, high): Screen: Campaign board
- screen.next-action-queue [screen] (domain-pack, campaign-outreach:screens, high): Screen: Next-action queue
- screen.campaign-detail [screen] (domain-pack, campaign-outreach:screens, high): Screen: Campaign detail and plan
- screen.prospect-research [screen] (domain-pack, campaign-outreach:screens, high): Screen: Prospect and research brief
- screen.draft-approval [screen] (domain-pack, campaign-outreach:screens, high): Screen: Draft review and approval
- screen.follow-up-planner [screen] (domain-pack, campaign-outreach:screens, high): Screen: Follow-up planner
- screen.import-outbox [screen] (domain-pack, campaign-outreach:screens, high): Screen: Import lists and drafts
- screen.replies-outcomes [screen] (domain-pack, campaign-outreach:screens, high): Screen: Replies and outcomes
- edge.duplicate-site [requirement] (domain-pack, campaign-outreach:edge-1, high): Edge case: Duplicate company site in import
- edge.duplicate-person [requirement] (domain-pack, campaign-outreach:edge-2, high): Edge case: Duplicate person across rows or campaigns
- edge.outbox-override [requirement] (domain-pack, campaign-outreach:edge-3, high): Edge case: Hand-edited outbox draft
- edge.missing-research [requirement] (domain-pack, campaign-outreach:edge-4, high): Edge case: Missing or empty research file
- edge.reply-after-followup [requirement] (domain-pack, campaign-outreach:edge-5, high): Edge case: Reply arrives after a follow-up was queued
- edge.third-touch [requirement] (domain-pack, campaign-outreach:edge-6, high): Edge case: Third touch reached
- edge.suppression-hit [requirement] (domain-pack, campaign-outreach:edge-7, high): Edge case: Suppressed address, domain or person
- edge.malformed-import [requirement] (domain-pack, campaign-outreach:edge-8, high): Edge case: Malformed CSV, JSON or outbox file
- checkpoint.campaign.sequence [requirement] (domain-pack, campaign-outreach:checkpoints, high): Six campaign build checkpoints with verify commands
- assumption.campaign.gtm-folder [assumption] (default / assumption, campaign-outreach:gtm-import, low): gtm-outreach folder shape is unverified
- assumption.campaign.voice-profile [assumption] (default / assumption, campaign-outreach:voice, low): Voice profile default
