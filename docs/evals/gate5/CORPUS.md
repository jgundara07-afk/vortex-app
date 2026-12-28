# Gate 5 corpus: 50 briefs

Lane: off. Built from Vortex rules. No model lane ran.
Total: 50; real: 9; synthetic: 41. Unique IDs: 50. Unique idea lines: 50.

## Held-out 10 (never used to tune the compiler)

- tattoo-studio-booking
- radio-station-library
- spelling-bee-game
- volunteer-shift-board
- fantasy-series-tracker
- community-cookbook
- community-garden-supper
- architecture-studio-portfolio
- wedding-rsvp
- farm-produce-box

Rule: the ten IDs above were fixed in `tests/compiler-gate5.fixtures.ts` before the first run. Turn 2 fixes were driven by two dev-only regression briefs outside the 50; no compiler change was tuned directly to a held-out answer.

## Coverage

| Domain | Briefs | Pass | Mean score |
|---|---:|---:|---:|
| marketplace | 5 | 5 | 100 |
| booking | 4 | 4 | 100 |
| event | 4 | 4 | 100 |
| game | 4 | 4 | 100 |
| music library | 4 | 4 | 100 |
| non-software | 4 | 4 | 100 |
| portfolio | 4 | 4 | 100 |
| team board | 4 | 4 | 100 |
| reading tracker | 3 | 3 | 100 |
| recipe box | 3 | 3 | 100 |
| chat assistant | 2 | 2 | 100 |
| developer tool | 2 | 2 | 100 |
| finance | 2 | 2 | 100 |
| accessibility | 1 | 1 | 100 |
| health | 1 | 1 | 100 |
| job search | 1 | 1 | 100 |
| outreach | 1 | 1 | 100 |
| social community | 1 | 1 | 100 |

| Level | Briefs | Pass | Mean score |
|---|---:|---:|---:|
| Builder | 24 | 24 | 100 |
| Pro | 15 | 15 | 100 |
| Beginner | 11 | 11 | 100 |

| Users | Briefs | Pass | Mean score |
|---|---:|---:|---:|
| single-user | 27 | 27 | 100 |
| multi-user | 23 | 23 | 100 |

| Source | Briefs | Pass | Mean score |
|---|---:|---:|---:|
| synthetic | 41 | 41 | 100 |
| real | 9 | 9 | 100 |

## All 50 briefs

| ID | Project | Source | Source file / note | Domain | Difficulty | Level | Users | Held out |
|---|---|---|---|---|---|---|---|---|
| galaxy-music-library | Galaxy Music Library | real | repo jgundara07-afk/galaxy-music-library at 908c548 (README.md, docs/DESIGN.md, server/db.mjs, package.json); vault Freebuff messages/Galaxy/* | music library | hard | Pro | single-user | no |
| vortex-compiler | Vortex | real | vault Freebuff messages/Vortex/MASTER-PROMPT.md and 02-PROJECTS-QUESTS/Vortex; repo jgundara07-afk/vortex-app README.md | developer tool | hard | Pro | single-user | no |
| wii-portfolio | Wii UI Portfolio | real | vault Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md and PROMPT.md | portfolio | hard | Builder | single-user | no |
| avalanche-outreach | Avalanche | real | vault 00-INBOX/Avalanche Aesthetic.md, 02-PROJECTS-QUESTS/Avalanche Positioning.md, Avalanche Writer Skill.md, Freebuff messages/Avalanche Visual Prototype/PROMPT.md | outreach | medium | Builder | single-user | no |
| dreamland-halloween | Dreamland Halloween 2026 | real | vault 02-PROJECTS-QUESTS/Dreamland Records/Dreamland Halloween 2026.md | non-software | medium | Builder | multi-user | no |
| iris-assistant | I.R.I.S. | real | vault IRIS CODE DOCS/IRIS--main/ARCHITECTURE.md and README.md; 03-NOTES/I.R.I.S/IRIS Product Questions and Research.md | chat assistant | hard | Pro | single-user | no |
| pipeline-job-search | The Pipeline | real | vault 09-VAULT SYSTEM/AI CONTEXT/Pipeline Audit and Routing - Codex Handoff.md and 02-PROJECTS-QUESTS/Runway Product Internship — Pipeline Pitch.md | job search | hard | Pro | single-user | no |
| signal-classroom-access | Signal Classroom Access | real | repo jgundara07-afk/classroom-accessibility-promptathon at db334d1, research/signal-candidate-brief.md and research/product-strategy.md | accessibility | medium | Builder | single-user | no |
| zotchella-planning | Zotchella Planning Workspace | real | vault 00-INBOX/Dreamland Centralized Agentic Workflow.md, 01-ACTIONS/Tasks.md, 00-INBOX/Boardy Opportunities - Cross-Reference 2026-11-28.md, Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md | event | medium | Builder | multi-user | no |
| quiz-biology-rounds | Biology Revision Rounds | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | game | easy | Beginner | single-user | no |
| spelling-bee-game | Spelling Bee Practice | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | game | medium | Builder | single-user | yes |
| history-timeline-quiz | Timeline History Quiz | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | game | hard | Pro | multi-user | no |
| sign-language-vocab-game | Sign Vocabulary Game | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | game | medium | Builder | single-user | no |
| cassette-bootleg-archive | Cassette Bootleg Archive | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | music library | medium | Builder | single-user | no |
| radio-station-library | Radio Station Library | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | music library | hard | Pro | multi-user | yes |
| family-record-shelf | Family Record Shelf | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | music library | easy | Beginner | single-user | no |
| tutoring-slot-booking | Tutoring Slot Booking | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | booking | medium | Builder | single-user | no |
| tattoo-studio-booking | Tattoo Studio Booking | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | booking | hard | Pro | single-user | yes |
| tennis-court-booking | Tennis Court Booking | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | booking | medium | Builder | multi-user | no |
| clinic-appointment-booking | Clinic Appointment Booking | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | booking | hard | Pro | multi-user | no |
| robotics-team-board | Robotics Team Board | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | team board | easy | Beginner | multi-user | no |
| film-crew-call-sheet | Film Crew Call Sheet Board | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | team board | medium | Builder | multi-user | no |
| volunteer-shift-board | Volunteer Shift Board | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | team board | medium | Builder | multi-user | yes |
| hackathon-judging-board | Hackathon Judging Board | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | team board | hard | Pro | multi-user | no |
| fantasy-series-tracker | Fantasy Series Tracker | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | reading tracker | easy | Beginner | single-user | yes |
| book-club-tracker | Book Club Tracker | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | reading tracker | medium | Builder | multi-user | no |
| class-reading-log | Class Reading Log | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | reading tracker | hard | Pro | multi-user | no |
| meal-prep-recipe-box | Meal Prep Recipe Box | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | recipe box | easy | Beginner | single-user | no |
| community-cookbook | Community Cookbook | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | recipe box | medium | Builder | multi-user | yes |
| cafe-recipe-costing | Home Baking Recipe Costing | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | recipe box | hard | Pro | single-user | no |
| community-garden-supper | Community Garden Supper Club | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | non-software | easy | Beginner | single-user | yes |
| street-party | Street Party | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | non-software | medium | Builder | single-user | no |
| repair-cafe | Repair Cafe | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | non-software | medium | Builder | multi-user | no |
| photographer-portfolio | Photographer Portfolio | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | portfolio | easy | Beginner | single-user | no |
| developer-portfolio | Developer Portfolio | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | portfolio | medium | Builder | single-user | no |
| architecture-studio-portfolio | Architecture Studio Portfolio | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | portfolio | hard | Pro | multi-user | yes |
| wedding-rsvp | Wedding RSVP | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | event | easy | Beginner | multi-user | yes |
| conference-speaker-schedule | Conference Speaker Schedule | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | event | hard | Pro | multi-user | no |
| fun-run-registration | Charity Fun Run Registration | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | event | medium | Builder | multi-user | no |
| bike-marketplace | Used Bike Marketplace | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | marketplace | medium | Builder | multi-user | no |
| textbook-exchange | Campus Textbook Exchange | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | marketplace | medium | Beginner | multi-user | no |
| farm-produce-box | Farm Produce Box | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | marketplace | medium | Builder | multi-user | yes |
| jewelry-storefront | Silver Jewellery Storefront | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | marketplace | hard | Pro | single-user | no |
| art-print-marketplace | Art Print Marketplace | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | marketplace | medium | Builder | multi-user | no |
| budget-expense-tracker | Budget Expense Tracker | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | finance | easy | Beginner | single-user | no |
| workout-plan-log | Workout Plan Log | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | health | easy | Beginner | single-user | no |
| notes-study-assistant | Notes Study Assistant | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | chat assistant | medium | Builder | single-user | no |
| docs-link-checker-cli | Docs Link Checker CLI | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | developer tool | medium | Builder | single-user | no |
| allotment-forum | Allotment Forum | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | social community | medium | Builder | multi-user | no |
| freelance-invoice-tool | Freelance Invoice Tool | synthetic | Gate 5 eval corpus (synthetic; written for this eval) | finance | hard | Pro | single-user | no |

## Real brief notes

- Real briefs use only facts in the named repo or vault note. No metrics, users or shipped features were invented.
- Cloud 9 was not used as a real brief. It appears only as a title in `Freebuff messages/Wii UI Portfolio Site/MASTER-BRIEF-ONE-VERSION.md` and a permit-help mention in `02-PROJECTS-QUESTS/Avalanche/People Notes.md`; no brief exists, so none was invented.
- `classroom-accessibility-promptathon` is a candidate proposal (`research/signal-candidate-brief.md`), not a selected product; the brief says so.
- Galaxy uses the real Tauri 2 shell from the repo. The task wording said Electron; the repo does not.
- The synthetic 41 are marked synthetic in `source` and `sourceRef`, and each states difficulty and domain category.

## Dev-only regression briefs (outside the 50)

These two synthetic briefs were added in turn 2 to expose the two held-out gaps on dev evidence. They are not part of the 50, so the 9 real / 41 synthetic split and the held-out 10 stay unchanged.

| ID | Source | Bug shape | Expectation |
|---|---|---|---|
| birthday-rsvp-song-request | synthetic | An event RSVP brief with one incidental song request matched the music-library cue and got the music pack. | classification.domain is not music-library and domainPackIds[0] is not music-library. |
| street-supper-no-software | synthetic | A non-software brief that says "no software" and "no app" was read as a software brief because the check ignored the negation. | classification.shape is non-software, domainPackIds[0] is generic-web-app fallback, and the redirect block is present. |
