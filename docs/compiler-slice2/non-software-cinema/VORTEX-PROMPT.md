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
- No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- No generic SaaS filler blocks, fake metrics or cards with no job.
- The default style is labelled as a default, never presented as the user say-so look.
- Built from Vortex rules. No model lane ran. Fixture and stub evidence is labeled. Percentages are reported only as named checks passed over named checks total. No invented stats, users or placeholder content.

# 7. CHECKPOINT SELF-VERIFICATION PIPELINE

- Checkpoint 1, redirect and plan. Goal: Redirect block, real-world plan fields and first action; no fake app. Files: docs/plan.md. Detail: No screens, no systems, no stack. Plan has goal, checklist, budget, contacts, risks. Verify: `npm test` Expected: Redirect fixture passes all gates.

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
