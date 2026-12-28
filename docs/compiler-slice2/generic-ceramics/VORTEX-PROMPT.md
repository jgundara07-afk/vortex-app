# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Small Shop That Sells

You are the builder of Small Shop That Sells (working title, editable assumption because the user skipped the name question): Small Shop That Sells: a small, honest web app planned from the generic-web-app fallback pack because the matching domain pack is not shipped yet. No domain specificity claimed: domain rules come only from the answers as labelled assumptions. Quality bar: the main job works end to end at 1440 and 375 with saved data that survives reload.

Roles on this build: frontend engineer, product designer, accessible web engineer. Quality bar: the main job works end to end at 1440 and 375, saved data survives reload and export/import, and every error shows a plain recovery message. Zero placeholders, zero TODOs, full error handling and honest labels for fixtures and stubs. Every screen has empty, loading, error and success states.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? a small shop that sells handmade ceramics with a cart and pick-up
- Who is it for? me first, then local customers
- What are the main things it should do? show products, add to cart, choose pick-up day, export orders as JSON
- Look and feel: bright playful, warm
- Done means: ten orders round-trip and the list survives a reload
- Never: no ads, no filler
- Skill: Builder
- Time: one day
- What would you like the name to be? skipped; working title Small Shop That Sells, slug small-shop-that-sells (working-title provenance; prompt title FULL VORTEX PROMPT: Small Shop That Sells; title screen Small Shop That Sells logo; share title Small Shop That Sells; folder small-shop-that-sells)
- Optional specifics: phone first.

Inferred defaults, editable in readback:
1. Data saves on this device after every action. No accounts unless the answers ask for them.
2. Each screen has empty, loading, error and success states; empty states explain the first action.
3. One shell switches the five screen states; no separate build per screen.
4. Import validates schema and checksum before replacing data and keeps a backup.

Editable assumptions, labeled with provenance, never presented as user intent:
- Working title (editable assumption) (default / assumption): Small Shop That Sells
- Generic domain fallback (no domain specificity claimed) (default / assumption, rule generic-web-app:fallback): No shipped pilot domain pack matched this idea, so generic-web-app supplies the structure. No domain specificity claimed: domain specifics come only from the answers as labelled assumptions.
- Product shape inferred from answers (default / assumption, rule generic-web-app:fallback): Product shape inferred as a small web app; editable in readback. No domain specificity claimed.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: The person has one repeated job to do and wants a clear, fast tool without filler or account friction.

Users: Primary: You first, then anyone who opens the exported data or shares the screen. Secondary: Anyone who opens the exported data file or a shared screen.

Goal: Open the app, finish the main job in a few clicks, and find the saved data again after a reload. Domain note: generic-web-app pack (honest fallback): the commerce-store domain pack is not shipped yet; no domain specificity claimed. No domain specificity claimed.

Success: Done means the measurable checks below pass: Create an item from the empty state and see it in the list after a reload. Edit and delete an item with confirmation; deleted items leave the list and do not return after reload. Search and sort are deterministic on the whole saved set. Invalid input shows a plain message and never saves.

Anti-vision: fake sample data or placeholder rows; silent data loss; hard-coded demo numbers; ads; filler; no filler, no placeholder lessons or screens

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

# 3. COMPLETE FEATURE MATRIX

### Feature matrix
1. Home: One screen that explains A Small Shop in plain words and shows the single primary action. Primary action: Open the main list or create the first item. Behaviour: Empty state explains the first action; no filler blocks. States: empty, loading, error, success.
2. Main list: Browse, search, filter and sort the saved items. Primary action: Select an item or create a new one. Behaviour: Search and sort work on the whole saved set. States: empty, loading, error, success.
3. Detail: Show one item with every field, edit and delete with confirmation. Primary action: Edit or delete the item. Behaviour: Long values wrap without overlap at 375px. States: empty, loading, error, success.
4. Create or edit form: Create or change an item with inline validation and a visible save state. Primary action: Save the item. Behaviour: Invalid input shows a plain message next to the field and never saves. States: empty, loading, error, success.
5. Settings: Export data as JSON, import with validation, and reset with confirmation. Primary action: Export, import or reset data. Behaviour: Import keeps a backup of the prior data before replacing it. States: empty, loading, error, success.
- Local data store: Load, validate, save and migrate the A Small Shop document. Every write bumps updatedAt and keeps schemaVersion.
- Search, filter and sort: Filter items by text and tag, sort by title or updatedAt with deterministic tie-break by id.
- Validation and recovery: Validate items and imported JSON against the schema, keep a backup before replacement and preserve corrupted data under a backup key.
- Export and import: Download one JSON file with schema version and checksum; import validates before replacing anything.
- search-sort: Filter items by case-insensitive text match on title, notes and tags, then sort by the chosen key with id as deterministic tie-break. Formula: visible = items.filter(matches(query, tag)).sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id))
- validation: Item title is required and at most 120 characters; status is one of active, done, archived; tags are trimmed and lowercased; invalid forms never save. Formula: valid = title.trim().length > 0 && title.length <= 120 && status in [active, done, archived]
- export-checksum: Export adds schemaVersion and checksum; import verifies both before replacing anything and keeps the prior data as a backup. Formula: checksum = hash(JSON.stringify(dataWithoutChecksum)); replace only when schemaVersion matches and checksum equals.
- Five screens on one shell, four systems, six entities, one local data document, one day scope. Later: accounts, sync, multiplayer, payments, native apps.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Bright playful. A sunny, friendly surface with rounded shapes, one saturated coral action and soft supporting colours. Encouraging and clear, built so a first-time visitor sees the next action in two seconds.
Style pack: bright-playful style pack (explicit look intent).
Palette tokens, exact hex: --ground: #FFF6E5 (warm cream page ground), --surface: #FFFFFF (cards and panels), --ink: #2B1B3D (primary text), --soft: #5C4A70 (secondary text), --coral: #D6336C (primary action and accent), --sun: #FFC857 (reward highlights and badges), --teal: #0E9F8E (secondary accent and success), --line: #F0D9B5 (borders and dividers).
Contrast pairs, verified:
- ink on ground 14.75:1: Body text on the warm ground; target 7:1 or better.
- ink on surface 15.83:1: Body text on white panels; target 7:1 or better.
- soft on surface 7.87:1: Secondary text; target 4.5:1 or better.
- coral on surface 4.62:1: Primary action and links; target 4.5:1 or better.
- ink on sun 10.29:1: Text on reward badges.
- ink on teal 4.80:1: Dark text on teal chips only if needed; prefer white labels below.
Typography, named fonts with licences:
- Display: Nunito (SIL Open Font License). Titles and big friendly numbers; weights 800 and 900, minimum 28px. Fallback: 'Segoe UI', system-ui, sans-serif.
- Body: Nunito (SIL Open Font License). Body text weight 500 to 700 at 16px or larger, line height 1.5. Fallback: 'Segoe UI', system-ui, sans-serif.
- Label: Archivo (SIL Open Font License). Buttons, tabs and chips; weight 700, 14px or larger, sentence case. Fallback: system-ui, sans-serif.
Layout:
- Friendly single column: max-width 1080px, 24px gutter; cards use radius 20px and a 2px line border, never a heavy shadow.
- One big rounded primary button per screen; secondary actions are text or outline pills.
- Rewards and progress use sun badges and a simple progress bar; no confetti wall.
- Phone layout keeps 48px targets, 16px body text and stacks cards with 16px gaps.
Rendering and material:
- Flat bright fills with a 2px ink border on cards and a small offset 3px shadow; no gradients, no glass.
- Illustration is simple geometric shapes with rounded ends; no stock people, no 3D blobs.
- Soft-touch rounded cards, sticker-like badges and matte colour blocks. Shadows are hard and short.
- Hover lifts a card by 2px only; press pushes it back.
Effects:
- One sun highlight and one coral action per screen; no glow, no particles beyond a single badge pop.
Motion:
- Springy but short: 160 to 260ms cubic-bezier(.2,.8,.2,1); badge pop scales 1 to 1.06 and back.
- Reduced motion removes pops and lifts while keeping colour and text state changes.
Sound:
- Optional soft synthesized chime under 200ms on success only, off by default, starts after user action, mute reachable.
- Never play sound on errors or autoplay.
Asset pipeline, exact:
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.
References:
- Children’s activity-book spreads with rounded shapes (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the friendly geometry and bright primary colour; do not copy any book or character.. Do-not-clone rule: Do not copy any book illustration, character, mascot or logo.
- Toy packaging panels with sun and sky accents (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the cheerful colour blocking and badge shapes; do not copy any package or brand.. Do-not-clone rule: Do not copy any packaging, logo, mascot or product art.
- Beginner learning apps with one clear action per screen (software): style reference record, category software. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the large friendly primary button and progress badges; do not copy any app.. Do-not-clone rule: Do not copy any app screen, icon or character.
Design bans: No purple SaaS gradients, no glassmorphism, no dark heavy chrome and no anxiety-red error states. No stock illustration people, no 3D blobs and no more than two accent colours per screen. No all-caps paragraphs and no tiny low-contrast labels on yellow.
Compatibility conflicts:
- Explicit ban on pink, coral, yellow or bright colours: explicit ban wins; tokens swap and wording is scrubbed.
- Explicit dark, cinematic or brutalist look: explicit look wins; use the named pack.
- Serious safety-critical domains (payments, medical): playful accents yield to clear neutral status colours; keep the layout but reduce motion and colour count.
Screenshot checks: At 1440 and 375 the screen is warm cream with white cards, one coral action and a sun badge where relevant. No purple gradient, no glass blur, no dark chrome, no stock illustration people. All text meets 4.5:1 or better and body stays 16px or larger at 375.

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
- Hard ban ban.ads: Never include: ads.
Domain bans from the style pack:
- No purple SaaS gradients, no glassmorphism, no dark heavy chrome and no anxiety-red error states.
- No stock illustration people, no 3D blobs and no more than two accent colours per screen.
- No all-caps paragraphs and no tiny low-contrast labels on yellow.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, working shell. Goal: Home, list, form and detail work end to end with local save. Files: src/App.tsx, src/screens/, src/store/appStore.ts. Detail: Create, edit and delete one item; reload keeps it. Verify: `npm run build && npm run test:e2e` Expected: Exit 0; Playwright completes create and edit.
- Checkpoint 2, rules and data safety. Goal: Validation, search/sort, export/import and corruption recovery. Files: src/lib/data.ts, src/lib/validate.ts, src/lib/search.ts. Detail: Import validates and backs up first; corrupted data is preserved. Verify: `npm test` Expected: Exit 0; store, search, validation and round-trip tests pass.
- Checkpoint 3, look and phone layout. Goal: Tokens, typography, 1440 and 375 layouts, focus rings, reduced motion. Files: src/styles/tokens.css, src/styles/app.css. Detail: One focal point per screen; no sideways scroll. Verify: `npm run test:e2e` Expected: Screenshots at 1440 and 375 without overlap.
- Checkpoint 4, final audit. Goal: Accessibility, empty/error states, no placeholder copy, report named checks. Files: tests/e2e/app.spec.ts. Detail: Report checks passed over total and screenshot paths. Verify: `npm test && npm run build && npm run test:e2e` Expected: All pass.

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
