# Slice 3 traceability (D2-06 references)

Built from Vortex rules. No model lane ran. Date: 2026-12-28.

## Scope matrix

| Delta requirement | Implementation | Contract / evidence | Status |
| --- | --- | --- | --- |
| Rights ledger first; source, date, rights class, exportability per record | `src/designLibrary/referenceData.generated.ts` (200 records), `referenceRightsLedger()` | `tests/slice3-references.test.ts` #2; oracle checks #1-#8 | Pass |
| Exportable and inspiration-only separate denominators, never merged | Ledger totals + manifest `currentBreakdown` | Manifest 200 image-backed; exportable 200/200; inspiration-only 0/200 as separate numbers | Pass, disclosed |
| 200 image-backed records with real preview, source/date, trait, do/do-not, tokens, provenance, roles | 400 local PNGs in `public/references/` (360x240 preview, 180x120 thumb, unique SHA-256), generator `scripts/generate-slice3-references.mjs` | Test #3; oracle verifies every PNG signature, size and SHA-256 matches `imageHash` | Pass 200/200 |
| Distribution limits: software max 80, games 30, editorial/film/print 30, other non-software 60 | Data generator quotas | Ledger counts: 80 / 30 / 30 / 60; test #3 + oracle | Pass |
| Roles feed section 16 composition; no `aestheticId` requirement in new code/data | `composeReferenceRoles()`; `DesignGraph.referenceSelections`, `referenceComposition`; prompt/DESIGN/pack role fields | Test #5, #6; oracle compiler checks; serialized data/result contain no `aestheticId` requirement | Pass |
| Base/accent/reject selection changes DesignGraph and prompt | `src/compiler/inference.ts`, `render.ts`; UI role assignment | Test #6; `INFERENCE.json` role pairs, prompt composition lines, UI selection bar + pack preview | Pass |
| No live scraping; commercial images stay inspiration-only unless rights clearly allow export | Procedural authored images only; user link mode returns not fetched; pack excludes non-exportable image files but keeps trait notes | Test #8 source scan; oracle restricted-pack check | Pass |
| Export pack `.vortex/references/*.png`, `.vortex/REFERENCES.md`, `.vortex/references.json`, vision instructions | `referencePack.ts` + `referencePackWriter.ts`; sample written by `scripts/export-slice3-reference-pack.mjs` | Test #7; oracle verifies on-disk manifest SHA-256 for 5 image files + REFERENCES.md; forced into checkpoint | Pass |
| Degraded cases labelled honestly, never padded | `visionAvailable:false` returns degraded token-only label; described mode token-only; link/named stay unknown/inspiration-only | Test #7, #8; oracle degraded + inspiration-only leak checks | Pass |
| Legacy 87 audited (71 library images + 16 taste cards); enter ledger only after rights, preview, trait checks | `auditLegacyReferences()` | Test #4; oracle 87 attempted = 71 + 16, 0 passed / 87 failed, every failure names blockers | Pass (0/87) |

## Four carry-overs from Delta Turn A

1. **CSS-level trait gate + deletion probes — CLOSED with probes.** `aestheticCssContract.ts` keys shipped rules in `slice2.css` to traits (pixel 8px background-size + zero radius; editorial columns grid + serif headline; brutalist zero radius + hard shadow; hardware panel + knobs). Oracle deletes each real rule and confirms trait-named failures: editorial columns grid, pixel 8px background-size, brutalist zero radius. 32/32 oracle checks.
2. **S2-21 — OPEN, disclosed.** Fail-first log `fail-first-slice3.txt` had 9/9 failing: 5 failed on behavior (rights ledger count 0 vs 200, records empty vs 200, legacy audit 0 vs 87, user mode upload returned false, CSS requirements empty). 4 were not behavioral proof: manifest contract hit a missing re-export (`buildCountManifest is not a function`), role-compose, compiler wiring and pack checks crashed on `undefined.id` because the 200-record dataset did not exist yet. Not renamed pass.
3. **Ranker duplicate summary paragraph — CLOSED.** Removed `<p data-rank-summary>` from `DesignLibraryPanel.tsx`; structured rows stay; source test + oracle assert `data-rank-summary` absent.
4. **Gate 2 weight label — HOLDS none.** `Slice2App.tsx` keeps `none (library ranker weights are local and not passed to Gate 2)`; reference panel repeats the honest note; test + oracle assert the wording.

## Compatibility and non-regression

- Pilot denominator stays 679; summary now 538 current / 489 quality-gated / 489 integrated (289 Slice 2 + 200 Slice 3 references). Palette, component and imagery entries stay as before (13 / 0 / 0 raw; 0 quality-gated).
- Legacy reference text fixtures stay 36 current but 0 quality-gated and are not counted as integrated; legacy disconnected remains 71 references + 16 libraries.
- No new palette presets were added in Slice 3; Slice 4 owns palettes.

## Lane A swarm repair (2026-12-29): archetype previews, structural gate, honest count
- Replaced the shared abstract cream-template preview generator with a shared archetype-first renderer (`scripts/reference-renderer.mjs`): music player (artwork, track list, transport), booking (calendar, slots, confirm), dashboard (metric row, charts, table), editorial (masthead, columns, pull quote), commerce (product grid, price, cart), game (play field, HUD, map nodes, sprite), plus the remaining named archetypes. Palette, type feel and material vary per system; skeleton is fixed per archetype.
- Structural gate: `src/designLibrary/referencePreviewGate.ts` requires image asset, known archetype, required structural elements (`referenceArchetypeRequirements.ts`) and unique structural signature. The old cream-template fixture fails; a planted duplicate signature fails.
- Blind pixel-only check (`scripts/reference-blind-check.mjs`, titles hidden): sample 20 previews across 80/30/30/60 distribution = **20/20**, all 200 = 176/200 (88%). Artifact: `docs/design-library/contact-sheets/lane-a/blind-check.json`.
- Contact sheets with 20 previews, titles hidden: `reference-contact-sheet-1440x900.png` and `reference-contact-sheet-375x812.png` in `docs/design-library/contact-sheets/lane-a/`, hash-unique, checked by oracle/test.
- R2 honest count after blind visual gate on `lane/r2-a`: the pixel-only blind check (titles hidden) passed the 20-preview sample 20/20 and 199/200 on the full set. One preview failed (`reference:software-social-feed-brutal-raw`, social-feed -> civic-wayfinding) and was reverted out of the quality-gated count. That R2 snapshot was references 199/200, total 678/679 (728 raw).
- R3 `lane/r3-a` closes the last reference: the shared renderer now draws `social-feed` as three feed rows, each with avatar, name, timestamp, body, one media block and an action row. `software-social-feed-brutal-raw` now passes the full pixel-only blind check; **full blind check 200/200 (sample 20/20, 0 failures)**, references **200/200 quality-gated**, total **679/679 quality-gated** (728 current raw). Manifest, UI, tests, oracles and docs derive 679 from the gates. Exportable vs inspiration-only stay separate: image-backed 200, exportable 200, inspiration-only 0. Prior 389/679, 589/679, 678/679 were pre-closure baselines.
