# Vortex design flow: third bounded packet report

Date: 2026-12-29 (Pacific) · Repo: `jgundara07-afk/vortex-app` · Delta: `DELTA-DESIGN-FLOW-THIRD-PACKET.md` (vault `26ea6a7`)
Scope: one third bounded packet for the Vortex design flow only. No V15. No Galaxy changes.

## Screenshot-first

All shots are 1440x900 and 375x812 from Chromium against the running app. Manifest: `docs/design-flow/screens-manifest.json` (106 entries; route, viewport, fixture, state, commit, timestamp, sha256, requirement row; 106 distinct hashes; every image loads).

| Required state | 1440x900 | 375x812 |
| --- | --- | --- |
| Recommended set first view with preview and Use this set | ![opening 1440](screens/design-flow-1440-look-open.png) | ![opening 375](screens/design-flow-375-look-open.png) |
| Change one part | ![change 1440](screens/design-flow-1440-p3-change.png) ![change why 1440](screens/design-flow-1440-p3-change-why.png) | ![change 375](screens/design-flow-375-p3-change.png) ![change why 375](screens/design-flow-375-p3-change-why.png) |
| See other sets | ![other 1440](screens/design-flow-1440-p3-other-sets.png) ![other why 1440](screens/design-flow-1440-p3-other-sets-why.png) | ![other 375](screens/design-flow-375-p3-other-sets.png) ![other why 375](screens/design-flow-375-p3-other-sets-why.png) |
| Start from scratch selectors | ![scratch 1440](screens/design-flow-1440-p3-scratch.png) | ![scratch 375](screens/design-flow-375-p3-scratch.png) |
| Galaxy preview end result | ![preview 1440](screens/design-flow-1440-p3-preview-end.png) | ![preview 375](screens/design-flow-375-p3-preview-end.png) |
| Five colours large together | ![colours 1440](screens/design-flow-1440-colors-open.png) | ![colours 375](screens/design-flow-375-colors-five.png) |
| Motion selector with animated previews | ![motion 1440](screens/design-flow-1440-motion-open.png) | ![motion 375](screens/design-flow-375-motion-open.png) |
| Category substance | ![typography](screens/design-flow-1440-category-typography.png) ![layout](screens/design-flow-1440-category-layout.png) ![components](screens/design-flow-1440-category-components.png) ![effects](screens/design-flow-1440-category-effects.png) ![material](screens/design-flow-1440-category-material.png) | ![typography](screens/design-flow-375-category-typography.png) ![layout](screens/design-flow-375-category-layout.png) ![components](screens/design-flow-375-category-components.png) ![effects](screens/design-flow-375-category-effects.png) ![material](screens/design-flow-375-category-material.png) |
| Browse software references (filters behind Browse more) | ![browse 1440](screens/design-flow-1440-software-browse.png) ![browse why 1440](screens/design-flow-1440-p3-browse-why.png) | ![browse 375](screens/design-flow-375-software-browse.png) ![browse why 375](screens/design-flow-375-p3-browse-why.png) |
| Plan, provider, folder and build start reachable | ![plan](screens/design-flow-1440-plan.png) ![build](screens/design-flow-1440-build.png) | ![plan](screens/design-flow-375-plan.png) ![build](screens/design-flow-375-build.png) |
| Library Palettes tab | ![library 1440](screens/design-flow-1440-library-palette.png) | ![library 375](screens/design-flow-375-library-palette.png) |

Before/after: second-packet opening showed six equal software cards, then twelve supplements, colours, motion and fine-tune, with repeated why lines and a floating phone preview button; third-packet opening shows one named recommended set, one large music-library preview beside it on desktop and directly under it on phone, and one large `Use this set`. The equal card lanes moved behind `See other sets`, `Change one part` and `Browse more`.

## Done

- **One obvious recommended set.** Opening shows `Calm Evening Library`, a complete human why sentence tied to the Galaxy prompt (Deezer layout + Starlit Landscape supplement), and a visual summary: main software screenshot, supplement picture, five big swatches, material tile, animated motion strip, type specimen and layout wireframe. First viewport contains the set, preview and `Use this set` (1440 button top 305px; 375 button top 416px, 58px tall, weight 700, 18px type).
- **Secondary actions.** `Change one part`, `See other sets`, `Start from scratch` sit below as smaller ghost buttons. `Undo` is small in the header. No equal software or supplement cards render at open.
- **Human text, no truncation.** Why lines are full sentences and card-specific for all 71 software cards, 12 supplements, 9 motion cards and 239 fine-tune options. Each names a concrete visible trait and why it fits this prompt; no shared opener and no sentence that works by swapping only the name. Example: `Deezer uses a dark streaming home with a playlist shelf beside a persistent play control and a narrow nav rail. That is the album-and-player shape a calm music library needs for evening listening. Good beside playlists.` Apple Music instead describes its editorial album cards, simple play button and lower charts; SoundCloud describes the waveform player above track rows and artist header. CSS line clamps are reset for card why/trait/feeling/meta, hero, parts and picks; no ellipsis in the checked hero, parts, preview and mode surfaces. Exact tokens, licences and provenance stay behind More/lightbox.
- **One-row why fix (same third packet, no new scope).** Replaced the repeated `You mentioned "music"...` template in `software.ts` and the shared supplement opener in `data.ts` with a new `src/designFlow/why.ts`: explicit per-card sentences for every software screen and supplement, plus concrete sentence plus short varied prompt clause for motion cards and all type/layout/component/material/effect/sound/copy/accessibility cards. Recommended set's own hero why is unchanged. Supplement and change-part cards now show the same card-specific why; fine-tune duplicates were trimmed so the why line is readable. Three new DOM gate rows per width (`DF-P3-CHANGE-WHYS`, `DF-P3-OTHER-WHYS`, `DF-P3-WHY-UNIQUE`) measure uniqueness, shared 5-word phrases and concrete-trait presence; one new verifier row checks 11 lanes (software 71, supplements 12, motion 9, fine-tune 239) and catches 5 injected probes (shared phrase, swapped-name template, supplement with no trait, repeated motion why, type why with no trait).
- **Phone with no overlap.** The floating preview button is now a normal-flow static button; preview sits directly under the recommended summary. Gate measures zero controls covering text, buttons or swatches and zero floating overlays; 375 opening shows the set, `Use this set` and the top of the preview.
- **Change one part / See other sets / Browse more.** Change one part opens only the chosen part (13 tabs: software, supplement, five colors, motion, material, typography, layout, components, effects, picture style, sound feel, copy voice, accessibility) with visual choices. See other sets shows three complete alternatives with pictures and swatches, then the full software and supplement lanes. Filters and search stay behind Browse more (8 software controls and 5 supplement controls, all reachable).
- **Preview is truthful and moves.** Galaxy preview reads as `GALAXY LIBRARY / Calm evenings` with licensed cover art, Play bar, now playing `Evening Tide`, tracks `Slow Orbit`, `Quiet Signal`, sound indicator and copy-voice line. Software top for Galaxy is a music library screen (Deezer, Audius, Apple Music, SoundCloud, BandLab, Native Instruments). Picks drive `data-layout`, `data-type`, `data-component`, `data-material`, `data-effect`, `data-sound`, `data-copy`, `data-access`, motion class and imagery src; gate and walk both saw the preview change for each.
- **Start from scratch.** Scratch hub visibly lists 13 selectors, each one tap: five colors (big swatches, lock, custom), software reference, style/aesthetic with real pictures, motion with animated cards, type, layout, components, material, effects, sound feel, copy voice, accessibility, picture style. Recommended choice appears first inside each category; custom value, lock, reject and mix remain. Full walk selects every axis and preview moved on all 10 tracked attributes.
- **Templates.** Custom colour template saved, reused (accent restored to `#E0A23C`), renamed, duplicated (2 rows) and deleted (1 row) in the flow walk. Custom aesthetic save, reuse, duplicate, rename and delete controls remain present in `DirectionStudioPanel` (see partial below).
- **Checks:** tsc clean; build pass; **Vitest 737/737**; browser gate **120/120** on 1440 and 375; verifier **60/60** with `gate reuse` tagged rows; **15/15 prior third-packet mutation probes plus 5/5 new why-line probes caught**; compiler samples lint **27/27 ×4**; default motion calm fade.

## Synthetic beginner walks (`docs/design-flow/third-packet-walk.json`)

- **Recommended walk.** Opened from home with `a private galaxy music library for calm evenings`, read the first viewport, clicked `Use this set`, landed on the plan screen and reached provider cards, folder step and build start (`Build with OpenCode in galaxy-music`). Simulated accept latency from design open to plan: **704 ms** (limit 60 s). Explain-from-preview sentence recorded from the visible preview: Galaxy Library, Calm evenings, Evening Tide cover, Play, now playing, Slow Orbit, Quiet Signal.
- **First viewport word count (after):** 281 visible words at 1440x900; 115 at 375x812. Method: DOM visible-text nodes whose parent box intersects the first viewport (rect top < innerHeight, bottom > 0, display not none, visibility not hidden, opacity > 0); split on whitespace, count tokens containing a letter or digit; no sampling. Limit: excludes image alt text, aria-labels, clipped/offscreen text and pseudo-element content; repeated visible words count each time. **Before count was not measured** because the previous build is no longer running and no earlier harness recorded it; no before number is invented.
- **From-scratch walk.** `Start from scratch` → picked all five colours → software (SoundCloud) → style picture → motion (Snappy spring by watching) → material → type → layout → components → effects → sound feel → copy voice → accessibility → picture style → saved/reused/renamed/duplicated/deleted colour template → `Use this set` → plan → provider (4 cards) → folder `C:\Users\demo\Projects\galaxy-music` → build start. Simulated total **17.7 s**.

## Partial / not proven

- **Custom aesthetic lifecycle in the flow walk:** the save/apply/duplicate/rename/delete controls exist in `DirectionStudioPanel` (source-verified), but that panel lives outside `DesignFlow` and was not driven in this walk. The flow walk covered the custom colour template lifecycle only. Treat custom-aesthetic-in-flow as unproven here.
- **Windows and live provider:** not proven here.
- **Word count before:** not measured, as stated above.

## Verified reference inventory (unchanged denominators)

| Measure | Count |
| --- | --- |
| References quality-gated | 76 of 200 |
| Exportable references | 12 (Met CC0) |
| Legacy software screenshots inspiration only | 71 (64 wide + 7 narrow, reported separately) |
| Inspiration-only references | 64 |
| Library imagery real | 0 of 30 |
| Quality-gated design options | 555 of 679 (integrated 479/604) |
| Aesthetic worlds | 16 (12 exportable + 4 inspiration only) |
| Authored textures / Met artworks | 8 / 12 |
| Sourcing placeholder slots | 3, never counted |

Surfacing and layout changed only; no denominator increased. Design flow judgment is not raised by gate counts; overall V14 rows, taste, Windows proof and live provider proof stay separate.

## Built here / proven here / unproven on Jatin's Windows machine

- **Built here:** recommended-set hero, visual part summary, single primary `Use this set`, Change one part, See other sets, Search/Browse behind Browse more, scratch hub with 13 visible selectors, improved preview attributes and layout/type/component/effect/sound/copy/accessibility response, static phone preview button, card-specific unique why lines for software, supplements, motion and fine-tune choices, clamp removal, tests, gate, walk script, verifier, manifest, report.
- **Proven here (cloud Linux Chromium):** real-browser screenshots at both widths; gate 120/120; verifier 60/60; Vitest 737/737; tsc/build clean; sample lint 27/27 ×4; timed walk JSON.
- **Unproven on Jatin's Windows machine:** native Windows browser/fonts/DPR, live provider sign-in, live folder write and build run, human timing, and custom-aesthetic lifecycle inside the flow. No acceptance or conditional pass is claimed.

## Efficiency receipts

- Rows attempted/closed/partial: gate **120 / 120 / 0**; verifier **60 / 60**; custom-aesthetic-in-flow walk partial.
- Gate runs: **4** on this packet (prior runs 107/114, 114/114, 114/114; why-fix run 120/120; one transient material screenshot miss passed on rerun without source change). Full Vitest runs: 2 (734/737 then 737/737). Verifier: 4 (57/59, 59/59, then fixed why row 60/60). Builds: 2 pass.
- Wall clock: one bounded session; gate ~3.5–4 min per run; full Vitest ~1–2 min; verifier <2 s; walk script ~45 s.
- Idle cause: synchronous browser waits only; cache hit not measured. Verifier lag: two rows adjusted after code changes (keyframe filter, legacy gate-row name). Rework: fixed nested button warning; moved primary into hero; split parts below preview for phone order; reset motion after preview-change gate probe; updated legacy tests and lane-E E-08 for new opening; replaced templated why lines with card-specific lines; tightened concrete-trait regex to catch generic whys.
- Exact next rows only if Prime asks for another packet; Buffy stops after this packet.

## Violett Direction Playbook · Vortex Protocol Orchestrator Charter v2

- **Status:** Third bounded packet implemented and locally verified; held for Prime screenshot review in Muse. Completion **85%** (opening, text, preview, scratch selectors, card-specific why fix, gate, verifier, walks and evidence done; custom-aesthetic lifecycle inside flow, Windows/live provider and human review not done). Percent is judgment of this packet only, not derived from gate counts.
- **Done:** one recommended set first with `Use this set`; visual parts; human why; card-specific unique why lines for all 71 software cards, 12 supplements, 9 motion cards and 239 fine-tune options; no truncation; phone no-overlap; Change one part; See other sets; filters behind Browse more; truthful moving Galaxy preview; 13-selector scratch hub; full from-scratch walk with template lifecycle to build start; 120/120 gate; 60/60 verifier with 20 third-packet mutation probes; 737/737 tests; 106-shot manifest; report and walk JSON.
- **In progress:** none in code; awaiting review.
- **Blocked:** vault push 403 in prior turns (local copy only this turn); Windows/live provider; custom aesthetic lifecycle walk gap; old supplement filters still appear together with software filters behind Browse more.
- **Next:** Prime screenshot review in Muse; decide whether to collapse supplement filters into a second drawer; decide whether to surface custom-aesthetic save/reuse inside DesignFlow; then Jatin taste and Windows live pass.
- **Build Receipt:** repo branch `freebuff/f80f0d219326ef0c5b684ffa` → `main`; why-fix code commit `36b265c` (prior third-packet code `cf760ab`; this report is in the following docs commit); tests 737/737; gate 120/120; verifier 60/60; manifest 106 shots; samples lint 27/27 ×4; default motion calm fade.

## What changed and what is needed from Jatin

Why-fix summary: the repeated software template and shared supplement opener are gone; every software, supplement, motion and fine-tune card now explains a concrete visible trait and its fit to the prompt, and the verifier mutation probe fails on shared five-word phrases, swapped-name sentences or missing concrete traits. No why line remains generic.

Changed: opening now leads with one recommended set and one large `Use this set`, the Galaxy preview reads as a music library and moves with every part, why lines are full, card-specific and unique for software, supplements, motion and fine-tune choices, text is not clipped, phone has no floating button over content, and Start from scratch visibly exposes every selector and is walked end to end to plan/provider/folder/build start.

Needed from Jatin: (1) vault write access or push the local vault commit named in the final reply; (2) a quick look at the two decisions above; (3) real Windows pass with provider sign-in, folder build, and the custom-aesthetic lifecycle inside the flow. Stopping for Prime review in Muse.
