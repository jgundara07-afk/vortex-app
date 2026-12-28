# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Team Task Board Where

You are the builder of Team Task Board Where (working title, editable assumption because the user skipped the name question): Team Task Board Where: a small, honest web app planned from the generic-web-app fallback pack because the matching domain pack is not shipped yet. No domain specificity claimed: domain rules come only from the answers as labelled assumptions. Quality bar: the main job works end to end at 1440 and 375 with saved data that survives reload.

Roles on this build: frontend engineer, product designer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a team task board where 500 people sign in and upload files with realtime comments
- Who is it for? our team of 500 people across three offices
- What are the main things it should do? Create tasks, assign owners, upload attachments, comment in realtime, filter by project and see an activity feed.
- Look and feel: minimal utility, calm and clear
- Done means: Fifty people use it at the same time and every task change appears for everyone within two seconds.
- Never: No ads, no tracking.
- Skill: Builder
- Time: one day
- What would you like the name to be? skipped; working title Team Task Board Where, slug team-task-board-where (working-title provenance; prompt title FULL VORTEX PROMPT: Team Task Board Where; title screen Team Task Board Where logo; share title Team Task Board Where; folder team-task-board-where)
- Optional specifics: Every person has an account; data is shared per workspace.

Inferred defaults, editable in readback:
1. Data saves on this device after every action. No accounts unless the answers ask for them.
2. Each screen has empty, loading, error and success states; empty states explain the first action.
3. One shell switches the five screen states; no separate build per screen.
4. Import validates schema and checksum before replacing data and keeps a backup.

Editable assumptions, labeled with provenance, never presented as user intent:
- Working title (editable assumption) (default / assumption): Team Task Board Where
- Generic domain fallback (no domain specificity claimed) (default / assumption, rule generic-web-app:fallback): No shipped pilot domain pack matched this idea, so generic-web-app supplies the structure. No domain specificity claimed: domain specifics come only from the answers as labelled assumptions.
- Product shape inferred from answers (default / assumption, rule generic-web-app:fallback): Product shape inferred as a small web app; editable in readback. No domain specificity claimed.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: The person has one repeated job to do and wants a clear, fast tool without filler or account friction.

Users: Primary: You first, then anyone who opens the exported data or shares the screen. Secondary: Anyone who opens the exported data file or a shared screen.

Goal: Open the app, finish the main job in a few clicks, and find the saved data again after a reload. Domain note: generic-web-app pack (honest fallback): the productivity-tracker domain pack is not shipped yet; no domain specificity claimed. No domain specificity claimed.

Success: Done means the measurable checks below pass: Create an item from the empty state and see it in the list after a reload. Edit and delete an item with confirmation; deleted items leave the list and do not return after reload. Search and sort are deterministic on the whole saved set. Invalid input shows a plain message and never saves.

Anti-vision: fake sample data or placeholder rows; silent data loss; hard-coded demo numbers; ads; tracking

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

- Runtime: Multi-user service: stateless Node 22 LTS API + PostgreSQL 16 + Redis 7 (cache and queue) + S3-compatible object storage; React + Vite client; auth with tenant isolation by workspaceId.
- app shell and static build: React 19 + TypeScript 5 strict + Vite 6. Why: Fast static build that runs on any static host with no backend. Licence: MIT. Rejected: Next.js server rendering. Revisit trigger: Revisit only if server features become required.
- state store: Zustand 5. Why: Small store with one clear slice for data and one for UI state. Licence: MIT. Rejected: Redux Toolkit. Revisit trigger: None for version one.
- tests: Vitest + Playwright. Why: Unit rules plus a real browser flow at 1440 and 375. Licence: MIT. Rejected: Jest, Cypress. Revisit trigger: None for version one.
- styling: CSS variables and plain CSS modules. Why: Tokens stay visible and small; no component library default. Licence: MIT. Rejected: Tailwind default, UI kit. Revisit trigger: None for version one.
- Multi-user server, shared database, cache, queue and uploads: Stateless Node 22 API + PostgreSQL 16 + Redis 7 (cache and queue) + S3-compatible object storage. Why: explicit multi-user cue: "team". PostgreSQL handles concurrent writes and tenant isolation; Redis serves cache keys with TTL and runs the background queue; object storage keeps uploads out of the API; every instance is stateless behind a load balancer. Licence: Node MIT; PostgreSQL License; Redis RSALv2/SSPLv1 or Valkey BSD; S3 SDK Apache-2.0. Rejected: Browser-only IndexedDB for shared data, Embedded file databases for concurrent network writers, In-process cache or queue on one instance, Session state stored in API memory. Revisit trigger: Re-evaluate Redis licence or move to Valkey if hosting terms change; revisit sharding only after load tests exceed the stated cost cap.
- Rejected as a default: Next.js server rendering for version one; remote database before sync is requested; UI kit default; Single-process in-memory store for shared data; Browser-local storage for shared records

# 2. HARD ENGINEERING EDGE CASES

1. Empty data: First run shows a plain empty state with one create action and no fake sample rows. Test: Fresh storage shows empty state and create form.
2. Corrupted storage: Keep the corrupted copy under a backup key, explain plainly, offer import or fresh start, never silently wipe. Test: Invalid JSON keeps backup key and shows recovery copy.
3. Very long text: Long titles and notes wrap and truncate with a full view; no overlap at 375px. Test: 400-character title renders without overflow at 375px.
4. Invalid import file: Import validates schema and checksum before replacing anything and keeps a backup of the prior data. Test: Bad file shows plain error and leaves prior data intact.
5. Rapid clicks and double submit: Save button disables while saving; repeated clicks create one item only. Test: Double click on Save creates one record.
6. Keyboard only: Every action is reachable in logical focus order with a visible focus ring. Test: Keyboard-only script creates and deletes an item.
7. Scaling: upload retried or double-clicked: The upload idempotency key returns the existing upload and one stored object; a second POST never duplicates the file. Test: Double POST with one idempotency key creates one upload row and one object.
8. Scaling: list query slow at 1000 users: Keyset pagination plus the (workspace_id, updated_at, id) index keeps list p95 under 300ms; the load test fails if it does not. Test: 1000-user load test records list p95 under 300ms.
9. Scaling: cross-tenant read: Every query filters by workspaceId from the session, never from the request body; a missing membership returns 404 not 403 with data. Test: User A cannot read a workspace or item id owned by workspace B.

# 3. COMPLETE FEATURE MATRIX

### Feature matrix
1. Home: One screen that explains A Team Task in plain words and shows the single primary action. Primary action: Open the main list or create the first item. Behaviour: Empty state explains the first action; no filler blocks. States: empty, loading, error, success.
2. Main list: Browse, search, filter and sort the saved items. Primary action: Select an item or create a new one. Behaviour: Search and sort work on the whole saved set. States: empty, loading, error, success.
3. Detail: Show one item with every field, edit and delete with confirmation. Primary action: Edit or delete the item. Behaviour: Long values wrap without overlap at 375px. States: empty, loading, error, success.
4. Create or edit form: Create or change an item with inline validation and a visible save state. Primary action: Save the item. Behaviour: Invalid input shows a plain message next to the field and never saves. States: empty, loading, error, success.
5. Settings: Export data as JSON, import with validation, and reset with confirmation. Primary action: Export, import or reset data. Behaviour: Import keeps a backup of the prior data before replacing it. States: empty, loading, error, success.
- Local data store: Read, validate and write shared data in PostgreSQL through the API with tenant isolation on every query; commit, then delete the affected Redis cache keys.
- Search, filter and sort: Filter items by text and tag, sort by title or updatedAt with deterministic tie-break by id.
- Validation and recovery: Validate items and imported JSON against the schema, keep a backup before replacement and preserve corrupted data under a backup key.
- Export and import: Download one JSON file with schema version and checksum; import validates before replacing anything.
- search-sort: Filter items by case-insensitive text match on title, notes and tags, then sort by the chosen key with id as deterministic tie-break. Formula: visible = items.filter(matches(query, tag)).sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))
- validation: Item title is required and at most 120 characters; status is one of active, done, archived; tags are trimmed and lowercased; invalid forms never save. Formula: valid = title.trim().length > 0 && title.length <= 120 && status in [active, done, archived]
- export-checksum: Export adds schemaVersion and checksum; import verifies both before replacing anything and keeps the prior data as a backup. Formula: checksum = hash(JSON.stringify(dataWithoutChecksum)); replace only when schemaVersion matches and checksum equals.
- Five screens on one shell, four systems, six entities, one local data document, one day scope. Later: accounts, sync, multiplayer, payments, native apps.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Minimal utility. Soft Scandinavian calm: an off-white canvas, quiet grey-green ink, one forest accent and precise spacing. Every element earns its place, and nothing decorative competes with the task.
Style pack: minimal-utility style pack (explicit look intent).
Palette tokens, exact hex: --ground: #F5F6F3 (soft off-white ground), --surface: #FFFFFF (cards and sheets), --ink: #1C2320 (primary text), --soft: #55605B (secondary text), --accent: #2F6F5E (primary accent and focus), --sand: #EDE7DB (subtle warm highlight), --line: #DCE1DD (borders and dividers).
Contrast pairs, verified:
- ink on ground 14.77:1: Body text on the off-white ground; target 7:1 or better.
- ink on surface 16.02:1: Body text on white sheets; target 7:1 or better.
- soft on surface 6.54:1: Secondary text; target 4.5:1 or better.
- accent on surface 5.91:1: Primary action and focus; target 4.5:1 or better.
- ink on sand 13.01:1: Text on warm highlight rows.
Typography, named fonts with licences:
- Display: Instrument Sans (SIL Open Font License). Page titles and section heads; weight 600, minimum 26px, tight tracking -0.01em. Fallback: system-ui, sans-serif.
- Body: Inter (SIL Open Font License). Body text at 16px or larger, line height 1.5, measure 65 characters. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Small metadata and shortcuts at 12px or larger; never decorative uppercase runs. Fallback: ui-monospace, monospace.
Layout:
- Quiet single column or two-column utility layout: max-width 1120px, 24px gutter, 40px section spacing.
- Cards use radius 10px, 1px line border and no shadow; one primary action per screen, secondary actions are plain text.
- Lists are airy rows with 12px vertical padding and a right-aligned action or status.
- Phone stacks cleanly with 20px margins, 16px body text and 48px targets.
Rendering and material:
- Flat surfaces, hairline borders and crisp text; no gradients, no glass, no shadows beyond one 1px inset on inputs.
- Icons are one 24px line family with 1.5px stroke.
- Matte paper and soft-touch white panels; one warm sand highlight and one forest accent.
- Selected states use a sand fill plus an accent left bar, not glow.
Effects:
- One forest accent and one sand highlight per screen; no glow, no texture on panels.
Motion:
- 150 to 220ms fades and 4px slides; no decorative loops.
- Reduced motion removes the slide and keeps an instant state change.
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.
References:
- Scandinavian public-service forms and wayfinding (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the quiet hierarchy and clear spacing; do not copy any form or sign.. Do-not-clone rule: Do not copy any agency form, sign system or logo.
- Japanese stationery planner layouts (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the airy rows and small mono notes; do not copy any planner.. Do-not-clone rule: Do not copy any planner page, illustration or brand.
- Calm utility apps with borderless white sheets (software): style reference record, category software. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the off-white canvas and single green action; do not copy any app.. Do-not-clone rule: Do not copy any app screen or icon set.
Design bans: No gradient buttons, no glassmorphism, no card shadow stacks and no purple. No decorative illustrations, no stock photos of people and no emoji as interface icons. No more than two font families visible on one screen.
Compatibility conflicts:
- Explicit ban on green, white or grey: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for loud, brutalist, cinematic or playful looks: explicit look wins; use the named pack.
- Dense finance or data dashboards: utility layout holds, but raise density and keep mono numerals; do not add decorative visuals.
Screenshot checks: At 1440 and 375 the canvas is off-white with white sheets, hairline borders and one forest green action. No gradients, no glass, no shadow stacks, no decorative illustration. Body text and the accent action both meet 4.5:1 or better; rows remain aligned at 375.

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
Storage: PostgreSQL 16 is the source of truth for shared data, with tenant isolation on every query. Redis holds cache keys with TTL and invalidation, and runs the background queue with retries and idempotency keys. Uploads live in S3-compatible object storage with signed URLs. See the Scaling and concurrency section for keys, indexes, pagination, limits, pooling, observability, load tests and cost caps.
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
src/lib/data.ts  # PostgreSQL repository through the server API, schema version, export/import and recovery.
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
- Hard ban ban.ads: Never include: ads.
- Hard ban ban.tracking: Never include: tracking.
Domain bans from the style pack:
- No gradient buttons, no glassmorphism, no card shadow stacks and no purple.
- No decorative illustrations, no stock photos of people and no emoji as interface icons.
- No more than two font families visible on one screen.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, working shell. Goal: Home, list, form and detail work end to end with local save. Files: src/App.tsx, src/screens/, src/store/appStore.ts. Detail: Create, edit and delete one item; reload keeps it. Verify: `npm run build && npm run test:e2e` Expected: Exit 0; Playwright completes create and edit.
- Checkpoint 2, rules and data safety. Goal: Validation, search/sort, export/import and corruption recovery. Files: src/lib/data.ts, src/lib/validate.ts, src/lib/search.ts. Detail: Import validates and backs up first; corrupted data is preserved. Verify: `npm test` Expected: Exit 0; store, search, validation and round-trip tests pass.
- Checkpoint 3, look and phone layout. Goal: Tokens, typography, 1440 and 375 layouts, focus rings, reduced motion. Files: src/styles/tokens.css, src/styles/app.css. Detail: One focal point per screen; no sideways scroll. Verify: `npm run test:e2e` Expected: Screenshots at 1440 and 375 without overlap.
- Checkpoint 4, final audit. Goal: Accessibility, empty/error states, no placeholder copy, report named checks. Files: tests/e2e/app.spec.ts. Detail: Report checks passed over total and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass.

# 8. SCALING AND CONCURRENCY

Scaling label: multi-user. Reason: explicit multi-user cue: "team".
This is a multi-user app: PostgreSQL for shared data, Redis for cache and queue, auth with tenant isolation, stateless API behind a load balancer. Local-only storage is replaced by this section.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: Assume 100 concurrent users at peak for the shared workspace; 1 for the local tool.
- What is the read/write ratio? Assumed: Assume 20 reads per write: users browse lists and open items far more than they save.
- What realtime needs exist? Assumed: Live updates are optional; poll every 15s unless the brief asks for realtime collaboration.
- What uploads are needed? Assumed: Assume uploads are on: images and PDF files up to 25 MB go to object storage.
- What auth and tenancy model? Assumed: Email magic-link sign-in with one personal workspace per user and team workspaces with role-checked membership; tenant isolation by workspaceId on every query.
- How much data per user? Assumed: About 20 MB of metadata per user per year plus uploaded objects.
Cache: Redis cache key items:{workspaceId}:page:{cursor}, TTL 15 seconds, invalidated on item create, update or delete.
Cache invalidation: Delete workspace page keys and item keys after the write commits; never hold a stale list past TTL.
Background queue: uploads queue for image resize, PDF text extraction and notification fan-out.
Job retries: 5 retries with exponential backoff 1s, 4s, 16s, 64s, 256s; dead-letter with a visible failed status.
Job idempotency: idempotencyKey upload:{uploadId} and job:{jobId} stored 24 hours so retries do not create duplicate items or files.
Index: items(workspace_id, updated_at DESC, id)
Index: uploads(user_id, created_at DESC)
Index: workspace_member(workspace_id, user_id) unique
Pagination: Keyset pagination by (updated_at, id), limit 50; search results use the same cursor, never OFFSET beyond 100.
Rate limit: Writes: 60 per minute per user; uploads: 20 per hour per user; reads: 300 per minute per user; login: 10 per minute per IP.
Connection pooling: Connection pool: max 10 connections per API instance, 5s acquire timeout, transactions released in finally.
Stateless API: every Node API instance keeps no session or upload state; sessions live in signed cookies or tokens, uploads go to object storage, and any instance can serve any request behind the load balancer.
Object storage: Object storage: S3-compatible bucket for uploads with signed URLs, 25 MB limit per file, content-type allowlist and virus scan job before serving.
Observability: Structured logs with request id, workspaceId and route; no file content in logs.
Observability: Metrics: request p95, error rate, queue depth, upload failures, cache hit rate, DB pool saturation.
Observability: Alerts: error rate above 2 percent for 5 minutes, queue depth above 200, pool saturation above 80 percent.
Load test: Load test at 10, 100 and 1000 concurrent users: default reads p95 under 300ms, writes under 500ms, upload job start under 2s, error rate under 1 percent.
Cost cap: Cost cap: $50 per month at 1000 active users; alert at 80 percent, pause non-essential jobs at 100 percent.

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
