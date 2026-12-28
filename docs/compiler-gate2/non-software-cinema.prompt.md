# ROLE AND MISSION-CRITICAL DIRECTIVE

FULL VORTEX PROMPT: Open A Neighbourhood Cinema

You are the builder of Open A Neighbourhood Cinema (working title, editable assumption because the user skipped the name question): Open A Neighbourhood Cinema: this is not a software idea. Vortex redirects it to a real-world plan and checklist and does not generate a fake app. No domain specificity claimed.

Roles on this build: practical planner. This is not a software idea. Do not build an app, do not invent screens, users, statistics or domain rules. Give the redirect block first, then the real-world plan and checklist. No domain specificity claimed.

REDIRECT BLOCK:
- This is not a software idea. Vortex will not pretend to build an app for it.
- Redirect: use a real-world plan and checklist for the thing itself. Do not generate app screens, fake data, accounts or invented users.
- Option A (default): a written plan with budget, checklist, timeline, roles and risks for the real-world activity.
- Option B (only if the person asks): a small software companion, such as a simple checklist or sign-up sheet, planned later under a fresh brief.
- No domain specificity claimed: no domain pack covers this activity, so every line comes from the answers as a labelled assumption.

# PHASE 0: GATEKEEPER / ASSUMPTIONS

Inspect the workspace first. If a non-empty project exists, preserve it, reuse its stack where compatible, and never overwrite files without listing them. Do not stop to ask questions: every item below is either a user answer, an inferred default, or a labeled editable assumption. Ask at most three questions only if an answer would change architecture, legality, cost, safety, or main usability. The user is a beginner and must never receive homework such as supplying tokens, assets, or a content corpus. This plan is built from deterministic Vortex rules; no model lane ran.

User answers, locked:
- What do you want to build? open a neighbourhood cinema night for my street
- Who is it for? me and three neighbours
- What are the main things it should do? pick two films, find a room, print a poster, plan snacks, invite people
- Look and feel: handmade, warm
- Done means: thirty people come and the room is free
- Never: no apps
- Skill: Beginner
- Time: one weekend
- What would you like the name to be? skipped; working title Open A Neighbourhood Cinema, slug open-a-neighbourhood-cinema (working-title provenance; prompt title FULL VORTEX PROMPT: Open A Neighbourhood Cinema; title screen Open A Neighbourhood Cinema logo; share title Open A Neighbourhood Cinema; folder open-a-neighbourhood-cinema)
- Optional specifics: Nothing else.

Inferred defaults, editable in readback:
1. No app is built: screens, systems and software stack stay empty.
2. The plan is a real-world checklist with owners, dates, budget lines and risks.
3. A small software companion is offered only as Option B and only if the person asks for it.

Editable assumptions, labeled with provenance, never presented as user intent:
- Working title (editable assumption) (default / assumption): Open A Neighbourhood Cinema
- No domain specificity claimed (default / assumption, rule generic-web-app:redirect): No domain pack covers this activity; every line is a labelled assumption. No domain specificity claimed.

Clarifying budget: at most three questions total across the whole flow. Everything unresolved in the answers is an editable assumption in readback, never a silent default presented as user intent.

# PRD

Problem: The person described a real-world activity or place, not a software product. Building an app here would invent screens and systems the person never asked for.

Users: Primary: me and three neighbours Secondary: Nobody else yet: no accounts, no public app and no invented audience.

Goal: Get one honest plan and checklist for the real-world activity, with a clear next action, and no fake software product. Domain note: generic-web-app honest fallback (non-software idea): no domain specificity claimed; redirect block, not an app. No domain specificity claimed.

Success: Done means the measurable checks below pass: The brief is classified as non-software and the output contains a redirect block. No app screens, systems or fake entities are generated; screens and systems stay empty. The generic fallback label says "no domain specificity claimed" in the prompt and in INFERENCE.json. The prompt never claims an app shell, multiple app screens, an account or a login.

Anti-vision: fake app screens; invented users or fake statistics; invented domain specificity; pretending an unshipped domain pack exists; apps

Journeys:
- redirect: Read the redirect block -> Pick Option A (plan) or ask for Option B (companion) in a fresh brief -> Use the checklist for the real-world activity. Failure path: If the person actually wants software, ask one clarifying question and compile a fresh app brief.
- first-week: Open the plan -> Pick the first task and owner -> Set the date -> Mark it done and pick the next. Failure path: No task depends on a fake app or a login.

Requirements:

Non-functional:
- Accessibility: Any plan document uses plain language, real headings and readable contrast; no text inside images.

Out:
- Later (out of this build): a small software companion only if the person asks for one in a fresh brief
- Never: fake app screens
- Never: invented users or fake statistics
- Never: invented domain specificity
- Never: pretending an unshipped domain pack exists

# 1. STRICT TECH STACK & DEPENDENCIES

- Runtime: No software stack for a non-software idea. No app is built.
- Rejected as a default: No web app, no static site, no database, no framework for this brief

# 2. HARD ENGINEERING EDGE CASES

1. The person actually wanted software: Ask one clarifying question and compile a fresh brief with the real software intent; never force an app into this redirect. Test: A brief with a software noun does not classify as non-software.
2. Vague non-software idea: List the unknowns as questions on the plan instead of inventing details. Test: Blank answers leave assumptions labelled and questions listed.
3. Mixed brief with an app word: If the brief names an app, website, tool or system, it is a software brief and goes to the generic or pilot pack, not this redirect. Test: A brief containing "app" is never shape non-software.
4. No invented audience: The plan never claims users, customers, reviews or statistics that the person did not give. Test: Prompt and INFERENCE.json contain no invented numbers or users.

# 3. COMPLETE FEATURE MATRIX

### Redirect: not a software idea
- This is not a software idea. Vortex will not pretend to build an app for it.
- Redirect: use a real-world plan and checklist for the thing itself. Do not generate app screens, fake data, accounts or invented users.
- Option A (default): a written plan with budget, checklist, timeline, roles and risks for the real-world activity.
- Option B (only if the person asks): a small software companion, such as a simple checklist or sign-up sheet, planned later under a fresh brief.
- No domain specificity claimed: no domain pack covers this activity, so every line comes from the answers as a labelled assumption.
### Real-world plan fields
- PlanTask (written plan section, not a database table): title: string; owner: string; done: boolean
- BudgetLine (written plan section, not a database table): label: string; amount: number; note: string
- Contact (written plan section, not a database table): name: string; role: string; note: string
- Risk (written plan section, not a database table): risk: string; mitigation: string
- redirect-check: The redirect block appears before any plan content; no section may claim an app shell, app screens or a software stack for a non-software idea.
- first-action: Pick the first checklist task as the one with the nearest date and no unmet dependency; ties break by list order.
- One redirect block, one short written plan, zero app screens, zero systems, zero invented data.
### No fake app
- App screens: 0. App systems: 0. Accounts: none. Software stack: none. No invented users, reviews or statistics.

# 4. DESIGN SYSTEM INTEGRATION

Aesthetic: Handmade craft paper. Warm craft paper, clay-red ink and slightly imperfect edges: an honest workshop table with serif display and soft pencil notes. Tactile without kitsch, with measured spacing and readable body text.
Style pack: handmade style pack (explicit look intent).
Palette tokens, exact hex: --ground: #F2E6D2 (craft paper ground), --surface: #FBF3E3 (cut paper cards), --ink: #34261B (warm dark brown text), --soft: #5C4938 (pencil notes and secondary text), --clay: #A84F2C (clay accent and primary action), --teal: #336B5E (secondary accent and success), --line: #D8C3A5 (cut and torn edges).
Contrast pairs, verified:
- ink on ground 11.83:1: Body text on craft paper; target 7:1 or better.
- ink on surface 13.22:1: Body text on cut paper cards; target 7:1 or better.
- soft on surface 7.72:1: Secondary notes; target 4.5:1 or better.
- clay on surface 4.98:1: Accent labels and primary action; target 4.5:1 or better.
- ink on ground 11.83:1: Display and rules.
Typography, named fonts with licences:
- Display: Fraunces (SIL Open Font License). Workshop titles and item names; weights 600 to 700, soft-serif optical size, minimum 28px. Fallback: Georgia, 'Times New Roman', serif.
- Body: Nunito (SIL Open Font License). Body copy at 16px or larger, line height 1.55, weight 500. Fallback: 'Segoe UI', system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Batch numbers, prices and dates at 12px or larger; looks like a typed tag. Fallback: ui-monospace, monospace.
Layout:
- Workshop table layout: max-width 1120px, 16 to 24px gaps, cards on a 4px or 8px spacing scale with slight 1deg alternating tilt on tags only.
- Cards look like cut paper with 2px line borders and a short hard offset shadow; never more than one torn-edge element per screen.
- One clay primary action per screen; secondary actions are plain ink text with an underline.
- Phone stacks cards in one column with 20px margins and keeps tags level for readability.
Rendering and material:
- Warm paper grain at 3 percent on the ground only; CSS borders slightly uneven via 2px line and offset shadow, not blur.
- No photo collage or sticker spam; illustrations are single-colour line drawings if used.
- Uncoated craft paper, clay-red ink, a teal stamp and masking-tape tags. Depth is a 3px hard offset, never a soft blur.
- Pressed buttons sink 1px and lose the offset.
Effects:
- One torn-paper divider and one teal stamp at most per screen; paper grain and hard offset shadows are the only texture.
Motion:
- Gentle 180 to 260ms fades and 4px settles; a tag can rotate 1deg on hover and settle back.
- Reduced motion removes tilt and settle while keeping state changes.
Sound:
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.
Asset pipeline, exact:
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.
References:
- Ceramic studio order tags and kraft-paper labels (material): style reference record, category material. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the tag shape, typed labels and clay ink; do not copy any studio brand.. Do-not-clone rule: Do not copy any studio logo, tag design or photograph.
- Risograph zine spreads with one warm ink (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the warm paper and single clay accent; do not copy any zine.. Do-not-clone rule: Do not copy any zine layout, illustration or text.
- Artisan workshop price cards with hard offset shadows (print): style reference record, category print. Traits known: yes, from the user. Editable assumption: Pack reference: adapt the cut-paper card and offset edge; do not copy any card.. Do-not-clone rule: Do not copy any shop sign, illustration or logo.
Design bans: No glossy plastic, no glassmorphism, no neon and no purple. No fake handwriting fonts for body copy, no scribble overload and no stock craft photos. No drop shadows with blur above 2px and no more than three rotated elements per screen.
Compatibility conflicts:
- Explicit ban on brown, beige, clay or warm colours: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for precise tech, finance or brutalist looks: explicit look wins; use analog-hardware, minimal-utility or brutalist.
- Payment screens: keep the craft frame but never make payment status look like a hand-written receipt; use plain status text with icon.
Screenshot checks: At 1440 and 375 the screen is warm craft paper with cut-paper cards, clay accent and typed tags. No glossy plastic, no glass, no neon or purple, no blurred heavy shadows. Body text meets 4.5:1 or better and tilted elements never reduce legibility at 375.

# 5. DATA, STATE, FILES, COMMANDS

Entities and fields:
- PlanTask { title: string (max 100 chars), owner: string (one person), done: boolean (default false) }. Relationships: part of the written plan, not a database table.
- BudgetLine { label: string (required), amount: number (min 0), note: string (optional) }. Relationships: part of the written plan, not a database table.
- Contact { name: string (required), role: string (helper, venue, guest), note: string (optional) }. Relationships: someone to call, never a user account.
- Risk { risk: string (required), mitigation: string (required) }. Relationships: one line in the plan.
State machines:
Storage: No data is stored because no app is built. The plan can be copied or downloaded as plain text by the person.
Local interfaces:
File tree:
```text
```
Commands, exact, with expected results:

# 6. ANTI-SLOP AND QUALITY BAR

Reference first, adapt never clone.
- No fake app, no invented screens, no fake users, fake reviews or fake statistics.
- No jargon and no invented domain rules; the plan uses plain words and the person's own goal.
- Hard ban ban.filler: No filler, no placeholder lessons or screens, no invented stats or fake progress. Every line earns its place.
- Hard ban ban.apps: Never include: apps.
Domain bans from the style pack:
- No glossy plastic, no glassmorphism, no neon and no purple.
- No fake handwriting fonts for body copy, no scribble overload and no stock craft photos.
- No drop shadows with blur above 2px and no more than three rotated elements per screen.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, redirect and plan. Goal: Redirect block, real-world plan fields and first action; no fake app. Files: docs/plan.md. Detail: No screens, no systems, no stack. Plan has goal, checklist, budget, contacts, risks. Verify: `npm test` Expected: Redirect fixture passes all gates.

# 8. SCALING AND CONCURRENCY

Scaling label: single-user. Reason: non-software redirect: no server, cache, queue or database is planned.
This is a single-user local app: local storage (SQLite file, or IndexedDB in the browser-only golden game) is correct. Do not add accounts, shared cache, a queue or cloud hosting.
Scalability questions (answered or assumed; edit if wrong):
- How many concurrent users? Assumed: None: this is not a software build.
Scaling: not applicable to a non-software redirect. No cache, queue or server is planned.
Scaling: no background jobs; real-world steps are listed in the redirect block.
Scaling: no database indexes.
Scaling: no pagination.
Scaling: no API rate limits.
Scaling: no connection pool.
Scaling: no API.
Scaling: no object storage.
Scaling: no server metrics; track the plan in one plain checklist.
Scaling: no load test.
Cost cap: $0 software hosting; the real-world budget is listed in the redirect block.

# ACCEPTANCE TEST AND REPORT

- [a1] The brief is classified as non-software and the output contains a redirect block. Verify: `npm test` Expected: Classification shape is non-software and prompt contains "Redirect:" and "not a software idea".
- [a2] No app screens, systems or fake entities are generated; screens and systems stay empty. Verify: `npm test` Expected: architecture.screens.length === 0 and architecture.systems.length === 0.
- [a3] The generic fallback label says "no domain specificity claimed" in the prompt and in INFERENCE.json. Verify: `npm test` Expected: Both outputs contain the exact phrase.
- [a4] The prompt never claims an app shell, multiple app screens, an account or a login. Verify: `npm test` Expected: Prompt has no app-shell claim and no invented user or revenue numbers.
- [a5] Option A is a real-world plan and Option B is a software companion the person must ask for. Verify: `npm test` Expected: Redirect lists Option A and Option B with Option B conditional.
- [a6] A brief with a software noun is never classified as non-software. Verify: `npm test` Expected: Held-out software briefs never get shape non-software.
- [a7] Every non-software line has a labelled source; nothing is presented as user intent without a quote. Verify: `npm test` Expected: Provenance audit on the redirect graph returns no problems.
- [a8] The redirect graph passes its own lint gates with no fake-app failures. Verify: `npm test` Expected: lintCompiled passes for the redirect fixture.
End-to-end journey: the plan shows the redirect block first, keeps zero app screens and zero app systems, gives one written plan with a first action, and lists a software companion only as a conditional option the person must ask for. No fake app, no invented users and no invented numbers appear in any output.

At the end of each checkpoint, stop and wait for approval before the next checkpoint.
Report named checks passed over total, blocked items, decisions needed, test results and screenshot paths.
Stop at the checkpoint and wait for approval. Never report a percentage without the named checks behind it.
