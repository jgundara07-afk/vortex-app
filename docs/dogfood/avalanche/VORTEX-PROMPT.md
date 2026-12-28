# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Avalanche

You are the builder of Avalanche: Avalanche: a small, honest web app planned from the generic-web-app fallback pack because the matching domain pack is not shipped yet. No domain specificity claimed: domain rules come only from the answers as labelled assumptions. Quality bar: the main job works end to end at 1440 and 375 with saved data that survives reload.

Roles on this build: frontend engineer, product designer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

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
- Generic domain fallback (no domain specificity claimed) (default / assumption, rule generic-web-app:fallback): No shipped pilot domain pack matched this idea, so generic-web-app supplies the structure. No domain specificity claimed: domain specifics come only from the answers as labelled assumptions.
- Product shape inferred from answers (default / assumption, rule generic-web-app:fallback): Product shape inferred as a small web app; editable in readback. No domain specificity claimed.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: The person has one repeated job to do and wants a clear, fast tool without filler or account friction.

Users: Primary: You first, then anyone who opens the exported data or shares the screen. Secondary: Anyone who opens the exported data file or a shared screen.

Goal: Open the app, finish the main job in a few clicks, and find the saved data again after a reload. Domain note: generic-web-app pack (honest fallback): no specific domain pack matched; no domain specificity claimed. No domain specificity claimed.

Success: Done means the measurable checks below pass: Create an item from the empty state and see it in the list after a reload. Edit and delete an item with confirmation; deleted items leave the list and do not return after reload. Search and sort are deterministic on the whole saved set. Invalid input shows a plain message and never saves.

Anti-vision: fake sample data or placeholder rows; silent data loss; hard-coded demo numbers; volume cannons: no 200k emails/mo; side domains; autopilot; invented metrics; Google Docs with cold templates; AI-slop emails; sending without human approval; invented personalization

Journeys:
- first-run: Open home -> Read one-sentence purpose -> Create first item -> See it in the list. Failure path: Save failure shows a plain retry message and keeps the typed values.
- returning: Open home -> List restores saved items -> Search or open detail -> Edit and save. Failure path: Corrupted data shows recovery with backup, never a silent wipe.
- export: Open settings -> Export JSON -> Import on another browser -> Validation confirms data. Failure path: Invalid file keeps the existing data and shows the reason.

Requirements:
- Home (primary action: Open the main list or create the first item.)
- Main list (primary action: Select an item or create a new one.)
- Detail (primary action: Edit or delete the item.)
- Create or edit form (primary action: Save the item.)
- Settings (primary action: Export, import or reset data.)

Non-functional:
- Accessibility: Every action is a real DOM control in logical focus order with a visible focus ring.
- Accessibility: An aria-live="polite" region announces saves, errors and list changes.
- Accessibility: Error states use text plus icon plus color, never color alone. Text scales to 150 percent at 375px. Touch targets at least 48px. Motion respects reduced motion.
- Performance: First screen under 2 seconds on a mid-tier phone connection, no layout shift when saving, bundle under 400 KB gzipped, list renders 500 items without visible lag.

Out:
- Later (out of this build): accounts
- Later (out of this build): cloud sync
- Later (out of this build): multiplayer
- Later (out of this build): payments
- Later (out of this build): native mobile apps
- Never: fake sample data or placeholder rows
- Never: silent data loss
- Never: hard-coded demo numbers

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: Browser static site: Node 22 LTS for tooling, no backend
- app shell and static build: React 19 + TypeScript 5 strict + Vite 6. Why: Fast static build that runs on any static host with no backend. Licence: MIT. Rejected: Next.js server rendering. Revisit trigger: Revisit only if server features become required.
- state store: Zustand 5. Why: Small store with one clear slice for data and one for UI state. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- persistence: IndexedDB through a typed wrapper; localStorage only for a version pointer. Why: Survives reloads and works offline with no account. Licence: MIT. Rejected: remote database, localStorage as the only store. Revisit trigger: Revisit if sync is requested later.
- tests: Vitest + Playwright. Why: Unit rules plus a real browser flow at 1440 and 375. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: Tokens stay visible and small; no component library default. Licence: MIT. Rejected: Tailwind default, UI kit. Revisit trigger: None for version one.
- Rejected as a default: Next.js server rendering for version one; remote database before sync is requested; UI kit default

# 2. HARD ENGINEERING EDGE CASES

1. Empty data: First run shows a plain empty state with one create action and no fake sample rows. Test: Fresh storage shows empty state and create form.
2. Corrupted storage: Keep the corrupted copy under a backup key, explain plainly, offer import or fresh start, never silently wipe. Test: Invalid JSON keeps backup key and shows recovery copy.
3. Very long text: Long titles and notes wrap and truncate with a full view; no overlap at 375px. Test: 400-character title renders without overflow at 375px.
4. Invalid import file: Import validates schema and checksum before replacing anything and keeps a backup of the prior data. Test: Bad file shows plain error and leaves prior data intact.
5. Rapid clicks and double submit: Save button disables while saving; repeated clicks create one item only. Test: Double click on Save creates one record.
6. Keyboard only: Every action is reachable in logical focus order with a visible focus ring. Test: Keyboard-only script creates and deletes an item.
7. Single-user label: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
8. Local store limit: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

# 3. COMPLETE FEATURE MATRIX

### Feature matrix
1. Home: One screen that explains A Precision Tool in plain words and shows the single primary action. Primary action: Open the main list or create the first item. Behaviour: Empty state explains the first action; no filler blocks. States: empty, loading, error, success.
2. Main list: Browse, search, filter and sort the saved items. Primary action: Select an item or create a new one. Behaviour: Search and sort work on the whole saved set. States: empty, loading, error, success.
3. Detail: Show one item with every field, edit and delete with confirmation. Primary action: Edit or delete the item. Behaviour: Long values wrap without overlap at 375px. States: empty, loading, error, success.
4. Create or edit form: Create or change an item with inline validation and a visible save state. Primary action: Save the item. Behaviour: Invalid input shows a plain message next to the field and never saves. States: empty, loading, error, success.
5. Settings: Export data as JSON, import with validation, and reset with confirmation. Primary action: Export, import or reset data. Behaviour: Import keeps a backup of the prior data before replacing it. States: empty, loading, error, success.
- Local data store: Load, validate, save and migrate the A Precision Tool document. Every write bumps updatedAt and keeps schemaVersion.
- Search, filter and sort: Filter items by text and tag, sort by title or updatedAt with deterministic tie-break by id.
- Validation and recovery: Validate items and imported JSON against the schema, keep a backup before replacement and preserve corrupted data under a backup key.
- Export and import: Download one JSON file with schema version and checksum; import validates before replacing anything.
- search-sort: Filter items by case-insensitive text match on title, notes and tags, then sort by the chosen key with id as deterministic tie-break. Formula: visible = items.filter(matches(query, tag)).sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))
- validation: Item title is required and at most 120 characters; status is one of active, done, archived; tags are trimmed and lowercased; invalid forms never save. Formula: valid = title.trim().length > 0 && title.length <= 120 && status in [active, done, archived]
- export-checksum: Export adds schemaVersion and checksum; import verifies both before replacing anything and keeps the prior data as a backup. Formula: checksum = hash(JSON.stringify(dataWithoutChecksum)); replace only when schemaVersion matches and checksum equals.
- Five screens on one shell, four systems, six entities, one local data document, design prototype; no build timebox stated scope. Later: accounts, sync, multiplayer, payments, native apps.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Default clean look from your picks (Galaxy Night). Galaxy Night palette with Space Grotesk + IBM Plex Mono type and solid panels. This is the labelled default style because the look answer did not name a shipped style pack.
Style pack: default-clean style pack (labelled default; no explicit style pack matched, following your picks).
Palette tokens, exact hex: --ground: #0B0B10 (page ground), --surface: #14121F (panels and cards), --ink: #F2F0EA (primary text), --soft: #B7B3C2 (secondary text), --accent: #A855F7 (primary accent and focus), --line: #2A2738 (borders and dividers).
Contrast pairs, verified:
- ink on ground 17.23:1: Body text on the page ground; target 4.5:1 or better.
- ink on surface 16.22:1: Body text inside panels; target 4.5:1 or better.
- soft on surface 9.01:1: Secondary text; keep at 4.5:1 or better for body-sized text.
- accent on ground 4.96:1: Accent labels and focus ring; use large or icon weight below 4.5:1.
Typography, named fonts with licences:
- Display: Space Grotesk (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.
Layout:
- Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone.
- One primary action per screen. Panels use radius 8px and a 1px line border.
- Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.
Rendering and material:
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.
Effects:
- No decorative effect stack. One accent per screen. Focus ring visible on every control.
Motion:
- 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No raster art required. Any icons use one family and one stroke weight.
References:
- No named references in the answers. No invented references.
Design bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards with no job. The default style is labelled as a default, never presented as the user say-so look.
Screenshot checks: Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable body text. Palette hex values in the screenshot match the tokens above.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- Item { id: string (unique), title: string (required, max 120 chars), notes: string (optional), status: "active"|"done"|"archived", tags: string[], createdAt: string, updatedAt: string }. Relationships: has many Tag.
- Collection { id: string (unique), name: string, itemIds: string[], createdAt: string }. Relationships: has many Item.
- Tag { id: string, label: string (lowercase, trimmed), itemCount: integer }. Relationships: belongs to many Item.
- SavedView { id: string, name: string, query: string, sort: "title"|"updatedAt" }. Relationships: filters Item.
- AppSettings { schemaVersion: integer, lastOpenedId: string?, reducedMotion: boolean, textScale: 100|125|150 }. Relationships: belongs to AppData.
- AppData { schemaVersion: integer, items: Item[], collections: Collection[], tags: Tag[], views: SavedView[], settings: AppSettings }. Relationships: root stored document.
State machines:
- app: states loading, empty, ready, error. Transitions: loading -> empty (no saved items); loading -> ready (saved items validated); empty -> ready (first item saved); ready -> error (storage failure); error -> ready (retry or recovery).
Storage: Save after every meaningful action to IndexedDB through src/lib/data.ts. Export downloads one JSON file with schema version and checksum. Import validates before replacing, keeps a backup of the prior save and reports plainly what changed. Corrupted save keeps a backup copy and offers import or fresh start.
Local interfaces:
- src/lib/data.ts: loadData, saveData, exportData, importData
- src/lib/validate.ts: validateItem(input), validateImport(json)
- src/lib/search.ts: filterAndSort(items, query, tag, sortKey)
File tree:
```text
index.html  # Static entry document.
package.json  # Pinned versions and scripts: dev, test, build, preview, test:e2e.
vite.config.ts  # Static build and React plugin.
src/main.tsx  # React root.
src/App.tsx  # One shell switching the five screen states.
src/styles/tokens.css  # Colour, type, spacing, radius and motion tokens.
src/styles/app.css  # Shared layout, components and responsive rules.
src/store/appStore.ts  # Zustand store: data slice and UI slice.
src/lib/data.ts  # IndexedDB wrapper, schema version, export/import and recovery.
src/lib/search.ts  # Search, filter and deterministic sort.
src/lib/validate.ts  # Schema validation with plain-English errors.
src/screens/Home.tsx  # Home screen.
src/screens/List.tsx  # Main list screen.
src/screens/Detail.tsx  # Detail screen.
src/screens/Form.tsx  # Create and edit form screen.
src/screens/Settings.tsx  # Settings and export/import screen.
tests/store.test.ts  # Store, validation and export/import round trip.
tests/e2e/app.spec.ts  # Playwright flow and 1440/375 screenshots.
```
Commands, exact, with expected results:
- `npm install`: Installs pinned dependencies, exit 0.
- `npm run dev`: Serves the app locally with hot reload.
- `npm test`: Vitest passes store, validation, search/sort and export/import round-trip tests.
- `npm run build`: Produces dist/ static output, exit 0, bundle printed.
- `npm run test:e2e`: Playwright completes create, edit, search, delete and screenshots at 1440 and 375.
Performance budget: First screen under 2 seconds on a mid-tier phone connection, no layout shift when saving, bundle under 400 KB gzipped, list renders 500 items without visible lag.

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- One focal point per screen, no filler copy, no placeholder rows, no invented numbers or fake progress.
- Tokens are law: exact hex, named fonts, spacing and radius. No generic gradients, glassmorphism, glow, emoji icons or default SaaS cards.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375.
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
- No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- No generic SaaS filler blocks, fake metrics or cards with no job.
- The default style is labelled as a default, never presented as the user say-so look.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, working shell. Goal: Home, list, form and detail work end to end with local save. Files: src/App.tsx, src/screens/, src/store/appStore.ts. Detail: Create, edit and delete one item; reload keeps it. Verify: `npm run build && npm run test:e2e` Expected: Exit 0; Playwright completes create and edit.
- Checkpoint 2, rules and data safety. Goal: Validation, search/sort, export/import and corruption recovery. Files: src/lib/data.ts, src/lib/validate.ts, src/lib/search.ts. Detail: Import validates and backs up first; corrupted data is preserved. Verify: `npm test` Expected: Exit 0; store, search, validation and round-trip tests pass.
- Checkpoint 3, look and phone layout. Goal: Tokens, typography, 1440 and 375 layouts, focus rings, reduced motion. Files: src/styles/tokens.css, src/styles/app.css. Detail: One focal point per screen; no sideways scroll. Verify: `npm run test:e2e` Expected: Screenshots at 1440 and 375 without overlap.
- Checkpoint 4, final audit. Goal: Accessibility, empty/error states, no placeholder copy, report named checks. Files: tests/e2e/app.spec.ts. Detail: Report checks passed over total and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass.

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

- [a1] Create an item from the empty state and see it in the list after a reload. Verify: `npm run test:e2e` Expected: Item persists after page reload.
- [a2] Edit and delete an item with confirmation; deleted items leave the list and do not return after reload. Verify: `npm run test:e2e` Expected: Edit persists and delete removes only the chosen item.
- [a3] Search and sort are deterministic on the whole saved set. Verify: `npm test` Expected: tests/search.test.ts passes and ties break by id.
- [a4] Invalid input shows a plain message and never saves. Verify: `npm test` Expected: Validation rejects empty title and overlong fields.
- [a5] Export then import round-trips all data; invalid import keeps prior data with a backup. Verify: `npm test` Expected: Round trip equals original; bad import returns errors and keeps backup.
- [a6] Keyboard-only flow creates, edits and deletes an item. Verify: `npm run test:e2e` Expected: Keyboard script completes the flow with visible focus.
- [a7] Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable text. Verify: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.
- [a8] No placeholder copy, fake rows or unfinished markers ship. Verify: `npm test` Expected: Empty state shows no sample data; grep for unfinished markers is empty.
End-to-end journey: A new user opens the app, creates the first item from the empty state, edits it, finds it with search or sort, reloads the page and still sees it, exports the data, imports it elsewhere, and an invalid import keeps the prior data with a plain error.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
