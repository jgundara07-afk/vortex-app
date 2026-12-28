# Vortex architecture

File: .vortex/ARCHITECTURE.md

Product: Avalanche (explicit)
Domain pack: generic-web-app — generic-web-app pack (honest fallback): no specific domain pack matched; no domain specificity claimed
Shape: crud-app (confidence: low)
Fidelity: Built from Vortex rules. No model lane ran.

## 1. Product thesis and audience
Avalanche: a small, honest web app planned from the generic-web-app fallback pack because the matching domain pack is not shipped yet. No domain specificity claimed: domain rules come only from the answers as labelled assumptions. Quality bar: the main job works end to end at 1440 and 375 with saved data that survives reload. [intent.primary] [answer.user]

Primary audience: You first, then anyone who opens the exported data or shares the screen. Secondary: Anyone who opens the exported data file or a shared screen.

## 2. Core loop
1. Open the app
2. See the saved list or the empty state
3. Create or open one item
4. Edit and save
5. Find it again with search or sort



## 3. Scope by timebox
Timebox: design prototype; no build timebox stated. Skill: Prototype brief, no repo yet.

In version one:
- Five screens on one shell
- Create, read, edit and delete one item type
- Search, filter and deterministic sort
- Local save, export and import with validation
- Keyboard, reduced motion and 375px layout

Later:
- accounts
- cloud sync
- multiplayer
- payments
- native mobile apps

Never:
- fake sample data or placeholder rows
- silent data loss
- hard-coded demo numbers

[timebox.primary] [skill.level]

## 4. User journeys
### first-run
1. Open home
2. Read one-sentence purpose
3. Create first item
4. See it in the list
Failure: Save failure shows a plain retry message and keeps the typed values.
### returning
1. Open home
2. List restores saved items
3. Search or open detail
4. Edit and save
Failure: Corrupted data shows recovery with backup, never a silent wipe.
### export
1. Open settings
2. Export JSON
3. Import on another browser
4. Validation confirms data
Failure: Invalid file keeps the existing data and shows the reason.

## 5. Screens
- **Home** (home): One screen that explains A Precision Tool in plain words and shows the single primary action. Primary action: Open the main list or create the first item.. States: empty, loading, error, success. Empty state explains the first action; no filler blocks. [screen.home]
- **Main list** (list): Browse, search, filter and sort the saved items. Primary action: Select an item or create a new one.. States: empty, loading, error, success. Search and sort work on the whole saved set. [screen.list]
- **Detail** (detail): Show one item with every field, edit and delete with confirmation. Primary action: Edit or delete the item.. States: empty, loading, error, success. Long values wrap without overlap at 375px. [screen.detail]
- **Create or edit form** (form): Create or change an item with inline validation and a visible save state. Primary action: Save the item.. States: empty, loading, error, success. Invalid input shows a plain message next to the field and never saves. [screen.form]
- **Settings** (settings): Export data as JSON, import with validation, and reset with confirmation. Primary action: Export, import or reset data.. States: empty, loading, error, success. Import keeps a backup of the prior data before replacing it. [screen.settings]

## 6. Systems and responsibilities
- **Local data store** (data-store): Load, validate, save and migrate the A Precision Tool document. Every write bumps updatedAt and keeps schemaVersion. Inputs: AppData. Outputs: saved AppData, store events. [system.data-store]
- **Search, filter and sort** (search-filter): Filter items by text and tag, sort by title or updatedAt with deterministic tie-break by id. Inputs: items, query, filter, sort. Outputs: visible Item[]. [system.search-filter]
- **Validation and recovery** (validation): Validate items and imported JSON against the schema, keep a backup before replacement and preserve corrupted data under a backup key. Inputs: form input, import file. Outputs: plain-English errors, valid AppData. [system.validation]
- **Export and import** (export-import): Download one JSON file with schema version and checksum; import validates before replacing anything. Inputs: AppData, file. Outputs: download, merged AppData. [system.export-import]

## 7. Entities and fields
- **Item**: id: string (unique); title: string (required, max 120 chars); notes: string (optional); status: "active"|"done"|"archived"; tags: string[]; createdAt: string; updatedAt: string. Relationships: has many Tag. [entity.item]
- **Collection**: id: string (unique); name: string; itemIds: string[]; createdAt: string. Relationships: has many Item. 
- **Tag**: id: string; label: string (lowercase, trimmed); itemCount: integer. Relationships: belongs to many Item. 
- **SavedView**: id: string; name: string; query: string; sort: "title"|"updatedAt". Relationships: filters Item. 
- **AppSettings**: schemaVersion: integer; lastOpenedId: string?; reducedMotion: boolean; textScale: 100|125|150. Relationships: belongs to AppData. 
- **AppData**: schemaVersion: integer; items: Item[]; collections: Collection[]; tags: Tag[]; views: SavedView[]; settings: AppSettings. Relationships: root stored document. 

## 8. State machines
- **app**: states loading, empty, ready, error. Transitions: loading -> empty (no saved items); loading -> ready (saved items validated); empty -> ready (first item saved); ready -> error (storage failure); error -> ready (retry or recovery).

## 9. Algorithms and formulas
- **search-sort**: Filter items by case-insensitive text match on title, notes and tags, then sort by the chosen key with id as deterministic tie-break. Formula: `visible = items.filter(matches(query, tag)).sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))`. [algorithm.search-sort]
- **validation**: Item title is required and at most 120 characters; status is one of active, done, archived; tags are trimmed and lowercased; invalid forms never save. Formula: `valid = title.trim().length > 0 && title.length <= 120 && status in [active, done, archived]`. [algorithm.validation]
- **export-checksum**: Export adds schemaVersion and checksum; import verifies both before replacing anything and keeps the prior data as a backup. Formula: `checksum = hash(JSON.stringify(dataWithoutChecksum)); replace only when schemaVersion matches and checksum equals.`. [algorithm.export-checksum]

## 10. Content model and seed content
One local AppData document with items, collections, tags, saved views and settings. No server content.

- No sample rows ship. The empty state explains the first action in one sentence.

Authoring: Data is created in the app or imported as JSON. Import validates schema and checksum.

Correctness: Every saved item is user data; no invented statistics or fake progress exists.



## 11. Design translation
Style pack: default-clean — default-clean style pack (labelled default; no explicit style pack matched, following your picks)
Aesthetic: Default clean look from your picks (Galaxy Night). Galaxy Night palette with Space Grotesk + IBM Plex Mono type and solid panels. This is the labelled default style because the look answer did not name a shipped style pack.
Tokens: ground #0B0B10, surface #14121F, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738
Type: Display Space Grotesk; Label IBM Plex Mono, monospace; Body system-ui
Layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use radius 8px and a 1px line border. Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.
Material and motion: Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow. 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.
Sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class.
[style.pack] [style.tokens] [style.motion] [style.sound]

## 12. Stack and libraries
Runtime: Browser static site: Node 22 LTS for tooling, no backend
- **app shell and static build**: React 19 + TypeScript 5 strict + Vite 6. Why: Fast static build that runs on any static host with no backend. Licence: MIT. Rejected: Next.js server rendering. Revisit: Revisit only if server features become required..
- **state store**: Zustand 5. Why: Small store with one clear slice for data and one for UI state. Licence: MIT. Rejected: Redux Toolkit. Revisit: None for version one..
- **persistence**: IndexedDB through a typed wrapper; localStorage only for a version pointer. Why: Survives reloads and works offline with no account. Licence: MIT. Rejected: remote database, localStorage as the only store. Revisit: Revisit if sync is requested later..
- **tests**: Vitest + Playwright. Why: Unit rules plus a real browser flow at 1440 and 375. Licence: MIT. Rejected: Jest, Cypress. Revisit: None for version one..
- **styling**: CSS variables and plain CSS modules. Why: Tokens stay visible and small; no component library default. Licence: MIT. Rejected: Tailwind default, UI kit. Revisit: None for version one..
Rejected as defaults: Next.js server rendering for version one; remote database before sync is requested; UI kit default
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

## 14. Data storage, migration and privacy
Save after every meaningful action to IndexedDB through src/lib/data.ts. Export downloads one JSON file with schema version and checksum. Import validates before replacing, keeps a backup of the prior save and reports plainly what changed. Corrupted save keeps a backup copy and offers import or fresh start.



## 15. Local interfaces
- src/lib/data.ts: loadData, saveData, exportData, importData
- src/lib/validate.ts: validateItem(input), validateImport(json)
- src/lib/search.ts: filterAndSort(items, query, tag, sortKey)

## 16. Accessibility
- Every action is a real DOM control in logical focus order with a visible focus ring.
- An aria-live="polite" region announces saves, errors and list changes.
- Error states use text plus icon plus color, never color alone. Text scales to 150 percent at 375px. Touch targets at least 48px. Motion respects reduced motion.

## 17. Performance budgets
- First screen under 2 seconds on a mid-tier phone connection, no layout shift when saving, bundle under 400 KB gzipped, list renders 500 items without visible lag.

## 18. Edge cases and failure states
1. **Empty data**: First run shows a plain empty state with one create action and no fake sample rows. Test: Fresh storage shows empty state and create form.
2. **Corrupted storage**: Keep the corrupted copy under a backup key, explain plainly, offer import or fresh start, never silently wipe. Test: Invalid JSON keeps backup key and shows recovery copy.
3. **Very long text**: Long titles and notes wrap and truncate with a full view; no overlap at 375px. Test: 400-character title renders without overflow at 375px.
4. **Invalid import file**: Import validates schema and checksum before replacing anything and keeps a backup of the prior data. Test: Bad file shows plain error and leaves prior data intact.
5. **Rapid clicks and double submit**: Save button disables while saving; repeated clicks create one item only. Test: Double click on Save creates one record.
6. **Keyboard only**: Every action is reachable in logical focus order with a visible focus ring. Test: Keyboard-only script creates and deletes an item.
7. **Single-user label**: This is a single-user local app. It never claims accounts, shared teams, a cache server or a queue. Test: Prompt and INFERENCE.json contain single-user and do not claim multi-user scaling.
8. **Local store limit**: SQLite or the local browser store is the only store; a second writer on the same file is refused with a plain message. Test: Two local windows writing at once keep the last complete save and show a conflict note.

## 19. Acceptance tests
- [a1] Create an item from the empty state and see it in the list after a reload. Command: `npm run test:e2e` Expected: Item persists after page reload.
- [a2] Edit and delete an item with confirmation; deleted items leave the list and do not return after reload. Command: `npm run test:e2e` Expected: Edit persists and delete removes only the chosen item.
- [a3] Search and sort are deterministic on the whole saved set. Command: `npm test` Expected: tests/search.test.ts passes and ties break by id.
- [a4] Invalid input shows a plain message and never saves. Command: `npm test` Expected: Validation rejects empty title and overlong fields.
- [a5] Export then import round-trips all data; invalid import keeps prior data with a backup. Command: `npm test` Expected: Round trip equals original; bad import returns errors and keeps backup.
- [a6] Keyboard-only flow creates, edits and deletes an item. Command: `npm run test:e2e` Expected: Keyboard script completes the flow with visible focus.
- [a7] Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable text. Command: `npm run test:e2e` Expected: Screenshots in test-results/shots/ at 1440 x 900 and 375 x 812.
- [a8] No placeholder copy, fake rows or unfinished markers ship. Command: `npm test` Expected: Empty state shows no sample data; grep for unfinished markers is empty.

## 20. Build slices
- **Checkpoint 1, working shell**: Home, list, form and detail work end to end with local save. Files: src/App.tsx, src/screens/, src/store/appStore.ts. Detail: Create, edit and delete one item; reload keeps it. Verify: `npm run build && npm run test:e2e`. Expected: Exit 0; Playwright completes create and edit.
- **Checkpoint 2, rules and data safety**: Validation, search/sort, export/import and corruption recovery. Files: src/lib/data.ts, src/lib/validate.ts, src/lib/search.ts. Detail: Import validates and backs up first; corrupted data is preserved. Verify: `npm test`. Expected: Exit 0; store, search, validation and round-trip tests pass.
- **Checkpoint 3, look and phone layout**: Tokens, typography, 1440 and 375 layouts, focus rings, reduced motion. Files: src/styles/tokens.css, src/styles/app.css. Detail: One focal point per screen; no sideways scroll. Verify: `npm run test:e2e`. Expected: Screenshots at 1440 and 375 without overlap.
- **Checkpoint 4, final audit**: Accessibility, empty/error states, no placeholder copy, report named checks. Files: tests/e2e/app.spec.ts. Detail: Report checks passed over total and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e`. Expected: All pass.

## 21. Risks, open questions, editable assumptions
Risks:
- The domain pack for this idea is not shipped yet, so domain-specific systems come only from the answers as labelled assumptions.
- Imported data can be malformed; validation and backup are required before replacement.

Assumptions:
- assumption.domain-fallback (Generic domain fallback (no domain specificity claimed), default / assumption): No shipped pilot domain pack matched this idea, so generic-web-app supplies the structure. No domain specificity claimed: domain specifics come only from the answers as labelled assumptions.
- assumption.shape (Product shape inferred from answers, default / assumption): Product shape inferred as a small web app; editable in readback. No domain specificity claimed.

Conflict resolutions:
- None. Precedence order: safety and legal, explicit bans, explicit wants, timebox, domain pack, style pack, model, taste.

Clarifying questions from this compile:
- None.

## 22. Anti-slop and domain bans
- One focal point per screen, no filler copy, no placeholder rows, no invented numbers or fake progress.
- Tokens are law: exact hex, named fonts, spacing and radius. No generic gradients, glassmorphism, glow, emoji icons or default SaaS cards.
- Every screen has empty, loading, error and success states. Screenshot at 1440 and 375.
- Style ban: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- Style ban: No generic SaaS filler blocks, fake metrics or cards with no job.
- Style ban: The default style is labelled as a default, never presented as the user say-so look.

## 23. Inference provenance summary
Decision nodes: 51. Non-echo inference nodes: 49. Assumptions: 2. Bans: 8.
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
- style.pack [design] (default, default-clean:aesthetic, high): Style pack
- style.tokens [design] (default, default-clean:tokens, high): Palette tokens
- style.contrast [design] (default, default-clean:contrast, high): Contrast pairs
- style.typography [design] (default, default-clean:typography, high): Typography roles
- style.layout [design] (default, default-clean:layout, high): Layout and targets
- style.rendering [design] (default, default-clean:rendering, high): Rendering and material
- style.motion [design] (default, default-clean:motion, high): Motion
- style.sound [design] (default, default-clean:sound, high): Sound
- style.bans [design] (default, default-clean:bans, high): Style bans
- scaling.label [constraint] (domain-pack, generic-web-app:scaling, high): Scaling label
- system.data-store [system] (domain-pack, generic-web-app:data-store, high): Local data store
- system.search-filter [system] (domain-pack, generic-web-app:search-sort, high): Search, filter and sort
- system.validation [system] (domain-pack, generic-web-app:validation, high): Validation and recovery
- system.export-import [system] (domain-pack, generic-web-app:export-import, high): Export and import
- algorithm.search-sort [algorithm] (domain-pack, generic-web-app:search-sort, high): Deterministic search and sort
- algorithm.validation [algorithm] (domain-pack, generic-web-app:validation, high): Item validation rule
- algorithm.export-checksum [algorithm] (domain-pack, generic-web-app:export-import, high): Export checksum rule
- entity.app-data [entity] (domain-pack, generic-web-app:entities, high): AppData entity
- entity.item [entity] (domain-pack, generic-web-app:entities, high): Item entity
- constraint.local-first [constraint] (domain-pack, generic-web-app:local-first, high): Local-first data
- constraint.no-placeholder-data [constraint] (domain-pack, generic-web-app:no-placeholder, high): No placeholder rows
- constraint.timebox-scope [constraint] (domain-pack, generic-web-app:scope, high): Timebox scope (design prototype; no build timebox stated)
- screen.home [screen] (domain-pack, generic-web-app:screens, high): Screen: Home
- screen.list [screen] (domain-pack, generic-web-app:screens, high): Screen: Main list
- screen.detail [screen] (domain-pack, generic-web-app:screens, high): Screen: Detail
- screen.form [screen] (domain-pack, generic-web-app:screens, high): Screen: Create or edit form
- screen.settings [screen] (domain-pack, generic-web-app:screens, high): Screen: Settings
- edge.empty [requirement] (domain-pack, generic-web-app:edge-1, high): Edge case: Empty data
- edge.corrupt-storage [requirement] (domain-pack, generic-web-app:edge-2, high): Edge case: Corrupted storage
- edge.long-text [requirement] (domain-pack, generic-web-app:edge-3, high): Edge case: Very long text
- edge.bad-import [requirement] (domain-pack, generic-web-app:edge-4, high): Edge case: Invalid import file
- edge.rapid-clicks [requirement] (domain-pack, generic-web-app:edge-5, high): Edge case: Rapid clicks and double submit
- edge.keyboard [requirement] (domain-pack, generic-web-app:edge-6, high): Edge case: Keyboard only
- checkpoint.sequence [requirement] (domain-pack, generic-web-app:checkpoints, high): Four build checkpoints with verify commands
- assumption.domain-fallback [assumption] (default / assumption, generic-web-app:fallback, low): Generic domain fallback (no domain specificity claimed)
- assumption.shape [assumption] (default / assumption, generic-web-app:fallback, low): Product shape inferred from answers
