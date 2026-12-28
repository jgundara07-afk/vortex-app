# Gate 6 proof results (regenerated in turn 2)

Lane: off. **Built from Vortex rules. No model lane ran.**

Deterministic compiler output only. No model lane ran. No app was built, served or run as proof here. Both inputs are marked real briefs; no synthetic fixture is presented as live.

## Real brief gate results

| Real brief | Source | Domain / shape | Style | Scaling | Gates | Failed |
|---|---|---|---|---|---|---|
| avalanche-visual-prototype | real (docs/dogfood/avalanche/BRIEF.json; vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md) | campaign-outreach / tracker | avalanche-ink (#EDE6D6, #121212, #1B4D6B) | single-user | **PASS 28/28** | none |
| avalanche-outreach | real (vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md) | campaign-outreach / tracker | avalanche-ink (#EDE6D6, #121212, #1B4D6B) | single-user | **PASS 28/28** | none |

### avalanche-visual-prototype

- Name: Avalanche Visual Prototype (Gate 4 real brief, vault sources only)
- Packs: domain campaign-outreach; style avalanche-ink; generic fallback: false
- Gates: PASS 28/28; failed: none
- Label in prompt and architecture: present (Built from Vortex rules. No model lane ran.)
- Screens: Campaign board; Next-action queue; Campaign detail and plan; Prospect and research brief; Draft review and approval; Follow-up planner; Import lists and drafts; Replies and outcomes
- Has campaign board / next-action queue / follow-up planner / draft approval / import queue: true / true / true / true / true
- Style obedience: PASS — Avalanche black ink pack tokens, named fonts and style rules present in the prompt. Colour limit holds: maximum 3 UI colors (#EDE6D6, #121212, #1B4D6B).
- Directions: avalanche-ink, minimal-utility, editorial-paper; Pro axes: tokens, typography, layout, material, motion, effects, sound, bans, colour-limit, references; UI colour limit axis: Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B
- Hashes: prompt 5633c7429acb370a; architecture ea8e82e89fad0ced

### avalanche-outreach

- Name: Avalanche
- Packs: domain campaign-outreach; style avalanche-ink; generic fallback: false
- Gates: PASS 28/28; failed: none
- Label in prompt and architecture: present (Built from Vortex rules. No model lane ran.)
- Screens: Campaign board; Next-action queue; Campaign detail and plan; Prospect and research brief; Draft review and approval; Follow-up planner; Import lists and drafts; Replies and outcomes
- Has campaign board / next-action queue / follow-up planner / draft approval / import queue: true / true / true / true / true
- Style obedience: PASS — Avalanche black ink pack tokens, named fonts and style rules present in the prompt. Colour limit holds: maximum 3 UI colors (#EDE6D6, #121212, #1B4D6B).
- Directions: avalanche-ink, minimal-utility, editorial-paper; Pro axes: tokens, typography, layout, material, motion, effects, sound, bans, colour-limit, references; UI colour limit axis: Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B
- Hashes: prompt 5c522917fd3ae2c9; architecture 1276887a321ceb1b

## Fourth colour must fail style-obedience

- Prompt mutation adding #FF00FF: FAIL as required — Missing: none. Colour limit FAILED: maximum 3 UI colors, found 4: #EDE6D6, #121212, #1B4D6B, #FF00FF.
- Four-hex custom palette: FAIL as required — Missing: none. Colour limit FAILED: maximum 3 UI colors, found 5: #EDE6D6, #EEE8D8, #121212, #FF00FF, #B6B1A5.
- Guard works in both paths: yes

## Library lists and Pro axes

- Domain packs (5): learning-game, music-library, booking-service, campaign-outreach, generic-web-app
- Style packs (13): pixel-16bit, red-black-beige, analog-hardware, editorial-paper, dark-calm, bright-playful, brutalist, minimal-utility, cinematic, handmade, retro-computer, swiss-editorial, avalanche-ink; deep specs: 12
- CLI `vortex packs --json`: lane off; label Built from Vortex rules. No model lane ran.; campaign-outreach present: true; avalanche-ink present with 3-colour limit: true
- Pro axis on avalanche-ink: colour-limit shown (Maximum 3 UI colours: #EDE6D6, #121212, #1B4D6B); hidden on generic app: yes

## Campaign-outreach correction

- Real files attached and read as reference: companies.csv, run.py, state/outbox.json, out/queue.csv, research/<slug>.json.
- Checked: Real gtm-outreach files were read as read-only reference in Gate 6 turn 2. Their shapes were mirrored in campaign-outreach: companies.csv columns, research JSON fields, 10-point score and sort, site and person dedupe, hand-edited outbox precedence, dry-run, 20-column queue.csv and queue.md footer.
- Remaining assumption: profile/draft_template.md and profile/experience.md were not attached, so the mirrored shape and missing profile templates stay labelled assumption.campaign.gtm-shape. No real names, emails or drafts were copied.

## Not proven

- Gates are self-checks; a green gate is not proof that an app is good, buildable or useful.
- The compiler is not proven. Gate 0 still needs Jatin's Windows laptop.
