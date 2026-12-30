# Vortex design flow: fourth bounded packet report (stopped at stage zero)

Date: 2026-12-30 (UTC) · Repo: `jgundara07-afk/vortex-app` · Brief: `DELTA-DESIGN-FLOW-FOURTH-PACKET.md` (vault `919cdd0`) · Start head: `94326a0`
Scope: stage zero asset truth preflight only, in the order the brief sets. No V15. No Galaxy identity change. No interface, ranking, preview or compiler work was started.

## Status + completion

**Status: STOPPED at stage zero by the brief's stop rule.** Eligible software evidence is **10 of 71** pictures. Close application or catalogue evidence is insufficient for music, booking, learning, dashboard and editor shapes. The brief says to stop there, report exact counts, missing shapes, lawful sourcing options and the decision needed, and not fill gaps with marketing pages, procedural cards or slots counted as substance.

Completion scored against the brief's six stages: **17% (1 of 6 stages closed: stage zero preflight)**. Contact sheets for the six prompts, structured ranking, interface fixes, compiler agreement and mutations/walks are **0% and not started** because the stop rule fired before them. This is not a pass and no conditional pass is claimed.

## Exact counts by surface class (all 71 legacy records, classified by hand from the pictures)

| Surface class | Count | Main-slot eligible for an application prompt |
| --- | ---: | --- |
| close application screen | 4 | yes, shape-restricted |
| partial application crop | 0 | yes, shape-restricted |
| public catalogue | 6 | yes, shape-restricted |
| logged out product page | 0 | no, browse-only demoted |
| marketing landing page | 56 | no, browse-only demoted |
| store page | 1 | no, browse-only demoted |
| brand page | 4 | no, browse-only demoted |
| documentation | 0 | no |
| press image | 0 | no |
| app store image | 0 | no |
| unusable | 0 | no |
| **Total** | **71** | **10 eligible / 61 browse-only demoted** |

- Eligible close application screens (4): `apple-music`, `bluesky`, `tumblr`, `airbnb`.
- Eligible public catalogues (6): `steam`, `gog`, `itch`, `native-instruments`, `godly`, `its-nice-that`.
- Non-eligible (61): 56 marketing landing pages, 4 brand pages (`allbirds`, `glossier`, `patagonia`, `riot`), 1 store page (`gymshark`).
- Narrow portrait: 7 (`cash-app`, `flighty`, `wise`, `uber`, `airbnb`, `strava`, `headspace`), 860x1864; the other 64 are 1280x800.
- Seasonal or campaign flag: 6 (`ableton`, `allbirds`, `patagonia`, `playstation`, `apple-music`, `its-nice-that`).
- Duplicates: 0 of 71 (0%). No exact sha256 duplicate; minimum perceptual dHash Hamming distance 10; no pair at 6 or below.
- Rights: all 71 inspiration-only, `exportable: false`, 0 cleared for export. Recorded basis: public web page screenshot (2026-12-25, fresh logged-out browser context, cookie and promo bars dismissed), licence text "Inspiration and trait picking only. Never exported." No permission for in-product display, embedding or redistribution is documented.
- Auth state: all 71 logged out (fresh context, no session). Locale: browser context en-US for all; page markets noted where visible (patagonia Australia, native-instruments USD/EN, gog USD).
- Final redirected URL: not recorded at capture for any record (harvest stored the seed URL only).

Harvest intent against picture truth (`seedCategory` → surface classes actually found):

| Seed category | Surface classes found |
| --- | --- |
| dashboard (7) | marketing landing page 7 |
| booking (7) | marketing landing page 7 |
| tool (7) | marketing landing page 7 |
| music (8) | marketing landing page 6, close application screen 1, public catalogue 1 |
| commerce (7) | marketing landing page 3, brand page 3, store page 1 |
| social (7) | close application screen 2, marketing landing page 5 |
| game (7) | public catalogue 3, marketing landing page 3, brand page 1 |
| portfolio (6) | marketing landing page 5, public catalogue 2 |
| mobile (7) | marketing landing page 6, close application screen 1 |
| landing (7) | marketing landing page 7 |

## Eligible evidence by acceptance shape

| Prompt shape | Eligible application screens | Eligible catalogues | Sufficient? |
| --- | --- | --- | --- |
| music library or player | 1 (`apple-music`, logged-out "New" editorial page with a bottom mini player) | 1 (`native-instruments`, audio product store — not a library) | **no** |
| booking flow | 0 | 0 | **no** |
| learning game or learning interface | 0 | 0 | **no** |
| dashboard or analytics | 0 | 0 | **no** |
| editor or canvas | 0 | 0 | **no** |
| commerce (store, product, cart, checkout) | 0 | 4 (`steam`, `gog`, `itch`, `native-instruments`) | **catalogue only**; 0 cart, checkout or product detail screens |

Notes: `airbnb` is a logged-out mobile travel stay browse and is not counted as a booking-flow screen. `its-nice-that` is an editorial article feed and is not counted as an editor. Every dashboard, editor, booking, point-of-sale and learning picture is a marketing landing page whose product UI appears only as hero art or a mockup.

What the current ranker shows today (snapshot only, not repaired):

| Prompt | Top five today (surface class) |
| --- | --- |
| music | deezer (marketing), apple-music (close app screen), soundcloud (marketing), bandlab (marketing), audius (marketing) |
| booking | cal, calendly, fresha, booksy, resy (all marketing) |
| learning | steam (catalogue), itch (catalogue), playstation (marketing), roblox (marketing), riot (brand) |
| dashboard | posthog, mixpanel, vercel, raycast, plausible (all marketing) |
| editor | airtable, github, obsidian, zed, vercel (all marketing) |
| commerce | patagonia (brand), shopify (marketing), allbirds (brand), gymshark (store), glossier (brand) |

## Missing shapes

- **music library or player**: 1 eligible application screen (Apple Music logged-out "New" page, holiday content, mini player only; no private library grid, queue or search results). Native Instruments is a product catalogue for audio software and hardware, not a music library.
- **booking flow**: 0 eligible. The seven booking sources (`cal`, `calendly`, `fresha`, `booksy`, `mindbody`, `resy`, `square-appointments`) are all marketing landing pages.
- **dashboard or analytics**: 0 eligible. `plausible`, `metabase`, `mixpanel`, `posthog`, `retool`, `ramp`, `airtable`, `linear` are all marketing landing pages with preview cards.
- **editor or canvas**: 0 eligible. `figma`, `framer`, `opencode`, `vscode`, `zed`, `obsidian`, `notion` are all marketing landing pages.
- **learning game or learning interface**: 0 eligible. `xbox`, `roblox`, `playstation` are marketing, `riot` is a brand page, and `steam`, `gog`, `itch` are commerce catalogues.
- **commerce**: 4 eligible catalogues; 0 application screens for cart, checkout, product detail or order tracking. `gymshark` is a store page (not main-slot eligible), `patagonia`, `allbirds`, `glossier` are brand pages.

## Lawful sourcing options

1. **Owned captures of open-source applications run in this workspace.** No access-control bypass and no private data. Examples: music library Navidrome, Jellyfin or Strawberry; booking Cal.com self-hosted; dashboard Grafana, Metabase or Apache Superset; editor Penpot, Excalidraw, tldraw or Code-OSS; learning game GCompris, Kolibri or Sugar Labs; commerce Medusa or Saleor demo store with cart and checkout. Rights basis per asset: own capture on own instance, project licence named on the record, no trademark use.
2. **User-supplied owned references from Jatin**: his own screenshots or account captures with written permission for in-product display and export.
3. **First-party press or media kits** that explicitly permit in-product embedding and redistribution (not editorial-only). None is in this repo today.
4. **Licensed screenshot or stock libraries with an explicit licence covering display in a product.** Mobbin, Refero, Cosmos, Awwwards and 60fps stay discovery and private research only and must not be harvested.
5. **Labelled sourcing slots** with `countsAsReal: false`; slots never count as real references.

## Decision needed from Jatin

1. **Sourcing route** for the missing shapes: owned open-source captures in this cloud Linux workspace (fastest, no third-party permission needed), Jatin user-supplied captures, or first-party press-kit permissions.
2. **Minimum evidence per shape** for a re-run: proposed at least 3 close application screens each for music, booking, dashboard, editor and learning, plus 2 cart or checkout screens for commerce.
3. **Fate of the 61 non-eligible pictures**: keep them in the software lane as browse-only, honestly labelled and demoted references, or remove them from the design flow until replaced.
4. **Rights question**: the recorded licence says trait picking only; in-product display (bundled display) of these 71 public-page screenshots is not documented. Keep them as inspiration-only display, or replace with owned captures.

## Done

- **Stage zero preflight complete.** All 71 legacy software records classified by hand from the actual pictures, with all 25 required fields per record in `docs/design-flow/preflight-asset-truth.json`: surface class, visible elements, label, why line, trait role, trait scope, source URL, final redirected URL (null with note), capture date, viewport, authentication state, locale, width, height, aspect ratio, focal crop, approved crop ratios, seasonal or campaign flag, duplicate cluster, rights tier, exportable boolean, rights basis, freshness review date, recommendation eligibility, closest match gap language.
- **Exact counts by surface class published** (table above), with eligibility rule: close application screen, partial application crop and public catalogue may fill a main slot only for their pictured shape; marketing landing pages, store pages, brand pages and other presentation classes are browse-only demoted and can never fill an application main slot.
- **Content-truth extras per record**: `pictureSupportsRole` (whether the picture contains the trait the flow's group assigns to it) and `seedCategory` (harvest intent) with a seed-category-against-picture table. Of the 71 records, 61 have `pictureSupportsRole: false`.
- **Contact sheets** for Prime: `docs/design-flow/contact-sheets/preflight-1.jpg` to `preflight-6.jpg` (all 71 tiles with slug, size, surface class, eligibility, campaign flag) and `preflight-eligible.jpg` (the 10 eligible pictures together). Seven files, seven distinct hashes.
- **Independent oracle** `scripts/design-flow-preflight-oracle.mjs`: **12/12 PASS**, re-reads the JSON, the 71 JPEG files, `library-seed.mjs` and `referenceReal.generated.ts` without importing the generator; recomputes class counts, eligibility rule, JPEG dimensions, seed URL and label match, duplicates (sha256 plus Pillow dHash), shape sufficiency and stop rule, why-line uniqueness, rights fields, table completeness and contact sheets; 3 injected negative probes caught (marketing page flagged main-slot eligible, corrupted picture height, emptied why line).
- **Machine-readable outputs**: `preflight-asset-truth.json`, `preflight-results.json`, `preflight-table.md`.
- **Not touched**: no change to `src/`, `public/`, ranking, interface, preview, compiler, gate, verifier, or screenshots; no new screenshot pass; no fifth packet started.

## In progress

- None. Work is stopped at the stage zero gate as the brief requires.

## Blocked

- **Stage zero stop rule is active**: music, booking, learning, dashboard and editor shapes lack eligible software evidence. Contact sheet gate, structured ranking, interface fixes, compiler agreement, mutations and walks are blocked until Jatin decides the sourcing route and evidence minimum.
- **Rights for in-product display** of the existing 71 public-page screenshots is not documented by the recorded licence (trait picking only); decision needed.
- **Windows live proof and live provider**: out of scope for this packet, unchanged.
- **Final redirected URLs**: not recorded at capture and not re-fetched here.

## Next

1. Jatin decides the sourcing route (owned open-source captures in this workspace recommended as first step), minimum pictures per shape, and what happens to the 61 non-eligible pictures.
2. If approved, capture owned screens for the missing shapes first, re-run the same preflight oracle, and only then start the contact sheet gate for the six prompts and the random sample of 30.
3. Do not start interface repair, ranking or compiler work before the preflight and contact sheet gates pass.

## Build Receipt

- **Repo**: `jgundara07-afk/vortex-app`, branch `main`; start head `94326a0`; this stage-zero work is in the commit that adds this report and the preflight files.
- **Gate**: not rerun; unchanged at 120/120 per width from `94326a0` (no application code changed).
- **Verifier**: not rerun; unchanged at 60/60 from `94326a0` (no application code changed).
- **Preflight oracle**: **12/12 PASS**; negative probes **3/3 caught** (`docs/design-flow/preflight-results.json`).
- **Running totals unchanged**: references 76 of 200 quality gated, 12 exportable, 64 inspiration only, 7 narrow; library imagery 0 of 30 real; quality-gated design options 555 of 679; design flow 85%; V14 55% by rows (11 PASS / 5 PARTIAL / 0 FAIL of 16; 0 of 7 slices); taste unrated; Windows and live provider unproven.
- **Screenshots**: 0 new app screenshots (stop before interface work); prior 106-shot manifest unchanged. Preflight contact sheets: 7 files, 7 distinct hashes (`preflight-1..6.jpg`, `preflight-eligible.jpg`).
- **Wall clock**: one bounded session, about 35 minutes; preflight generator ~1 s, contact sheets ~2 s, oracle ~1.5 s; no gate or full test run.
- **Idle cause**: none; work stopped on the brief's gate. Rework: corrected one missing record (`flighty`), one seed label lookup (double-quoted name), one shape-match regex (`editorial` wrongly counted as editor), one campaign flag (`its-nice-that`), one oracle probe definition.

## What Prime should look at

1. `docs/design-flow/contact-sheets/preflight-eligible.jpg` — the only 10 pictures that can stand in a main slot today.
2. `docs/design-flow/contact-sheets/preflight-1.jpg` to `preflight-6.jpg` — all 71 tiles with the surface class written under each picture, to check the classification against the picture.
3. `docs/design-flow/preflight-table.md` — counts, shape table, ranker snapshot, sources, decisions.
4. `docs/design-flow/preflight-asset-truth.json` — all 25 fields for all 71 records.

## Violett Direction Playbook · Vortex Protocol Orchestrator Charter v2

- **Status:** Fourth bounded packet stopped at stage zero by the brief's stop rule. Completion **17%** of the packet (1 of 6 stages closed: stage zero preflight 12/12 oracle; contact sheets, ranking, interface, compiler and mutations/walks 0% and not started). Percent is judgment against the brief's stages, not derived from the oracle count.
- **Done:** all 71 legacy records classified from the pictures with all 25 fields; exact surface-class counts (4 close app screens, 6 public catalogues, 56 marketing landing pages, 1 store page, 4 brand pages, 0 others); eligibility 10 / 61; duplicate rate 0; exact shape evidence showing music, booking, learning, dashboard and editor insufficient and commerce catalogue-only; six sourcing options and four decisions; contact sheets for all 71 and the 10 eligible; independent oracle 12/12 with 3/3 probes caught; report and counts updated; pushed to main.
- **In progress:** none; stopped as required.
- **Blocked:** insufficient eligible software evidence for five of six acceptance shapes; rights basis for in-product display undocumented; Windows and live provider out of scope.
- **Next:** Jatin decides sourcing route, minimum pictures per shape and the fate of the 61 non-eligible pictures; then owned captures and re-run preflight before any interface work.
- **Build Receipt:** commit on `main` (stage zero files and report); preflight oracle 12/12; negative probes 3/3 caught; contact sheets 7 files / 7 distinct hashes; 0 new app screenshots; gate and verifier unchanged at 120/120 and 60/60 from `94326a0`; no denominators changed.
