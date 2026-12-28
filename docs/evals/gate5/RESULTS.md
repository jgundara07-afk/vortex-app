# Gate 5 50-brief eval results

Lane: off. Built from Vortex rules. No model lane ran.

Seed: 20261228. Two full runs. Run 1 hash: `0f4d681ce3748fb82a14d0e01a185839723657c941297335886b51dfa36b1f09`. Run 2 hash: `0f4d681ce3748fb82a14d0e01a185839723657c941297335886b51dfa36b1f09`. Identical: **yes**.

Score formula: `70 * (existing gates passed / existing gates total) + 30 * (judge rules passed / 6)`. Pass needs every existing gate and all six judge rules.

## Score distribution

Mean 100; min 100; max 100; pass 50/50; fail 0/50.

| Band | Briefs |
|---|---:|
| 100 | 50 |
| 95-99.9 | 0 |
| 90-94.9 | 0 |
| <90 | 0 |

Dev 40: pass 40/40, mean 100. Held-out 10: pass 10/10, mean 100.

## Every brief that fails a gate or judge rule

None. All 50 briefs pass every existing gate and all six judge rules in both runs.

## Held-out 10

| Brief | Source | Domain |Classification | Gates | Score | Pass | Failed gates | Failed rules |
|---|---|---|---|---:|---:|---|---|---|
| architecture-studio-portfolio | synthetic | portfolio | portfolio-content/crud-app -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |
| community-cookbook | synthetic | recipe box | creative-editor/editor -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |
| community-garden-supper | synthetic | non-software | non-software/non-software -> generic-web-app (fallback) | 18/18 | 100 | PASS | none | none |
| fantasy-series-tracker | synthetic | reading tracker | productivity-tracker/tracker -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |
| farm-produce-box | synthetic | marketplace | commerce-store/storefront -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |
| radio-station-library | synthetic | music library | music-library/player -> music-library | 28/28 | 100 | PASS | none | none |
| spelling-bee-game | synthetic | game | generic-web-app/crud-app -> generic-web-app (fallback) | 29/29 | 100 | PASS | none | none |
| tattoo-studio-booking | synthetic | booking | booking-service/workflow -> booking-service | 28/28 | 100 | PASS | none | none |
| volunteer-shift-board | synthetic | team board | productivity-tracker/tracker -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |
| wedding-rsvp | synthetic | event | productivity-tracker/tracker -> generic-web-app (fallback) | 28/28 | 100 | PASS | none | none |

Before/after details for the two turn 2 fixes are in `HELDOUT-BEFORE-AFTER.md`.

## Real briefs

| Brief | Source file / note | Score | Pass | Failed gates | Failed rules |
|---|---|---:|---|---|---|
| avalanche-outreach | vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md | 100 | PASS | none | none |
| dreamland-halloween | vault 02-PROJECTS-QUESTS/Dreamland Records/Dreamland Halloween 2026.md | 100 | PASS | none | none |
| galaxy-music-library | repo jgundara07-afk/galaxy-music-library at 908c548 (README.md, docs/DESIGN.md, server/db.mjs, package.json); vault Freebuff messages/Galaxy/* | 100 | PASS | none | none |
| iris-assistant | vault IRIS CODE DOCS/IRIS--main/ARCHITECTURE.md and README.md; 03-NOTES/I.R.I.S/IRIS Product Questions and Research.md | 100 | PASS | none | none |
| pipeline-job-search | vault 09-VAULT SYSTEM/AI CONTEXT/Pipeline Audit and Routing - Codex Handoff.md and 02-PROJECTS-QUESTS/Runway Product Internship — Pipeline Pitch.md | 100 | PASS | none | none |
| signal-classroom-access | repo jgundara07-afk/classroom-accessibility-promptathon at db334d1, research/signal-candidate-brief.md and research/product-strategy.md | 100 | PASS | none | none |
| vortex-compiler | vault Freebuff messages/Vortex/MASTER-PROMPT.md and 02-PROJECTS-QUESTS/Vortex; repo jgundara07-afk/vortex-app README.md | 100 | PASS | none | none |
| wii-portfolio | vault Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md and PROMPT.md | 100 | PASS | none | none |
| zotchella-planning | vault 00-INBOX/Dreamland Centralized Agentic Workflow.md, 01-ACTIONS/Tasks.md, 00-INBOX/Boardy Opportunities - Cross-Reference 2026-11-28.md, Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md | 100 | PASS | none | none |

## All 50 scores

| Brief | Source | Domain | Level | Users | Classification | Style | Score | Gates | Rules | Pass |
|---|---|---|---|---|---|---|---:|---:|---:|---|
| allotment-forum | synthetic | social community | Builder | multi-user | social-community/feed -> generic-web-app (fallback) | handmade | 100 | 29/29 | 6/6 | PASS |
| architecture-studio-portfolio | synthetic | portfolio | Pro | multi-user | portfolio-content/crud-app -> generic-web-app (fallback) | swiss-editorial | 100 | 28/28 | 6/6 | PASS |
| art-print-marketplace | synthetic | marketplace | Builder | multi-user | commerce-store/storefront -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| avalanche-outreach | real | outreach | Builder | single-user | generic-web-app/crud-app -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |
| bike-marketplace | synthetic | marketplace | Builder | multi-user | generic-web-app/crud-app -> generic-web-app (fallback) | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| book-club-tracker | synthetic | reading tracker | Builder | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| budget-expense-tracker | synthetic | finance | Beginner | single-user | finance/tracker -> generic-web-app (fallback) | minimal-utility | 100 | 29/29 | 6/6 | PASS |
| cafe-recipe-costing | synthetic | recipe box | Pro | single-user | commerce-store/storefront -> generic-web-app (fallback) | swiss-editorial | 100 | 28/28 | 6/6 | PASS |
| cassette-bootleg-archive | synthetic | music library | Builder | single-user | music-library/player -> music-library | default-clean | 100 | 27/27 | 6/6 | PASS |
| class-reading-log | synthetic | reading tracker | Pro | multi-user | dashboard-analytics/dashboard -> generic-web-app (fallback) | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| clinic-appointment-booking | synthetic | booking | Pro | multi-user | booking-service/workflow -> booking-service | dark-calm | 100 | 28/28 | 6/6 | PASS |
| community-cookbook | synthetic | recipe box | Builder | multi-user | creative-editor/editor -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| community-garden-supper | synthetic | non-software | Beginner | single-user | non-software/non-software -> generic-web-app (fallback) | handmade | 100 | 18/18 | 6/6 | PASS |
| conference-speaker-schedule | synthetic | event | Pro | multi-user | creative-editor/editor -> generic-web-app (fallback) | retro-computer | 100 | 28/28 | 6/6 | PASS |
| developer-portfolio | synthetic | portfolio | Builder | single-user | portfolio-content/crud-app -> generic-web-app (fallback) | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| docs-link-checker-cli | synthetic | developer tool | Builder | single-user | developer-tool/workflow -> generic-web-app (fallback) | retro-computer | 100 | 28/28 | 6/6 | PASS |
| dreamland-halloween | real | non-software | Builder | multi-user | non-software/non-software -> generic-web-app (fallback) | default-clean | 100 | 18/18 | 6/6 | PASS |
| family-record-shelf | synthetic | music library | Beginner | single-user | music-library/player -> music-library | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| fantasy-series-tracker | synthetic | reading tracker | Beginner | single-user | productivity-tracker/tracker -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| farm-produce-box | synthetic | marketplace | Builder | multi-user | commerce-store/storefront -> generic-web-app (fallback) | handmade | 100 | 28/28 | 6/6 | PASS |
| film-crew-call-sheet | synthetic | team board | Builder | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | cinematic | 100 | 28/28 | 6/6 | PASS |
| freelance-invoice-tool | synthetic | finance | Pro | single-user | finance/crud-app -> generic-web-app (fallback) | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| fun-run-registration | synthetic | event | Builder | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | bright-playful | 100 | 28/28 | 6/6 | PASS |
| galaxy-music-library | real | music library | Pro | single-user | music-library/player -> music-library | default-clean | 100 | 28/28 | 6/6 | PASS |
| hackathon-judging-board | synthetic | team board | Pro | multi-user | generic-web-app/crud-app -> generic-web-app (fallback) | swiss-editorial | 100 | 28/28 | 6/6 | PASS |
| history-timeline-quiz | synthetic | game | Pro | multi-user | learning-game/game -> learning-game | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| iris-assistant | real | chat assistant | Pro | single-user | generic-web-app/companion -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |
| jewelry-storefront | synthetic | marketplace | Pro | single-user | commerce-store/storefront -> generic-web-app (fallback) | editorial-paper | 100 | 29/29 | 6/6 | PASS |
| meal-prep-recipe-box | synthetic | recipe box | Beginner | single-user | health-fitness/crud-app -> generic-web-app (fallback) | handmade | 100 | 28/28 | 6/6 | PASS |
| notes-study-assistant | synthetic | chat assistant | Builder | single-user | productivity-tracker/tracker -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| photographer-portfolio | synthetic | portfolio | Beginner | single-user | portfolio-content/crud-app -> generic-web-app (fallback) | editorial-paper | 100 | 29/29 | 6/6 | PASS |
| pipeline-job-search | real | job search | Pro | single-user | generic-web-app/workflow -> generic-web-app (fallback) | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| quiz-biology-rounds | synthetic | game | Beginner | single-user | learning-game/game -> learning-game | bright-playful | 100 | 28/28 | 6/6 | PASS |
| radio-station-library | synthetic | music library | Pro | multi-user | music-library/player -> music-library | red-black-beige | 100 | 28/28 | 6/6 | PASS |
| repair-cafe | synthetic | non-software | Builder | multi-user | non-software/non-software -> generic-web-app (fallback) | handmade | 100 | 18/18 | 6/6 | PASS |
| robotics-team-board | synthetic | team board | Beginner | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | retro-computer | 100 | 28/28 | 6/6 | PASS |
| sign-language-vocab-game | synthetic | game | Builder | single-user | learning-game/game -> learning-game | bright-playful | 100 | 28/28 | 6/6 | PASS |
| signal-classroom-access | real | accessibility | Builder | single-user | productivity-tracker/tracker -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |
| spelling-bee-game | synthetic | game | Builder | single-user | generic-web-app/crud-app -> generic-web-app (fallback) | pixel-16bit | 100 | 29/29 | 6/6 | PASS |
| street-party | synthetic | non-software | Builder | single-user | non-software/non-software -> generic-web-app (fallback) | bright-playful | 100 | 18/18 | 6/6 | PASS |
| tattoo-studio-booking | synthetic | booking | Pro | single-user | booking-service/workflow -> booking-service | dark-calm | 100 | 28/28 | 6/6 | PASS |
| tennis-court-booking | synthetic | booking | Builder | multi-user | booking-service/workflow -> booking-service | minimal-utility | 100 | 28/28 | 6/6 | PASS |
| textbook-exchange | synthetic | marketplace | Beginner | multi-user | generic-web-app/crud-app -> generic-web-app (fallback) | bright-playful | 100 | 29/29 | 6/6 | PASS |
| tutoring-slot-booking | synthetic | booking | Builder | single-user | booking-service/workflow -> booking-service | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| volunteer-shift-board | synthetic | team board | Builder | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | bright-playful | 100 | 28/28 | 6/6 | PASS |
| vortex-compiler | real | developer tool | Pro | single-user | developer-tool/workflow -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |
| wedding-rsvp | synthetic | event | Beginner | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | editorial-paper | 100 | 28/28 | 6/6 | PASS |
| wii-portfolio | real | portfolio | Builder | single-user | portfolio-content/crud-app -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |
| workout-plan-log | synthetic | health | Beginner | single-user | health-fitness/crud-app -> generic-web-app (fallback) | bright-playful | 100 | 28/28 | 6/6 | PASS |
| zotchella-planning | real | event | Builder | multi-user | productivity-tracker/tracker -> generic-web-app (fallback) | default-clean | 100 | 27/27 | 6/6 | PASS |

## Honest limits

- All 50 outputs are deterministic compiler output with the model lane off.
- Synthetic briefs are written for this eval. They are never shown as live or as Jatin's real projects.
- Gate pass counts are the compiler's own rule checks. They do not prove a built app or real user value.
- Held-out briefs were fixed before running and were not used to tune the compiler.
- The rule judge cannot detect every semantic invented fact or synonym ban evasion; those limits are stated per rule in `CALIBRATION.md`.
- Gate 0 still needs Jatin's Windows laptop. The compiler is not proven.
