# Slice 3 checkpoint — references (D2-06)

Built from Vortex rules. No model lane ran. Date: 2026-12-28.

## Status

**Slice 3 checkpoint: 200/200 image-backed references quality-gated; exportable 200/200 and inspiration-only 0/200 as separate denominators; legacy 87 audited 0 passed / 87 failed.** Four Delta Turn A carry-overs: CSS gate closed with three real rule-deletion probes; ranker copy duplication closed; Gate 2 label holds `none`; S2-21 remains open as a disclosed limit because 4 of 9 fail-first failures were not behavioral proof.

## Screenshots

1440x900 viewport first, then 375x812 (full-page captures beside them):

- `docs/design-library/screenshots/slice3-references-1440.png` (1440x900)
- `docs/design-library/screenshots/slice3-references-375.png` (375x812, scrolled to controls/cards)
- `docs/design-library/screenshots/slice3-references-1440-full.png` (1425x2724)
- `docs/design-library/screenshots/slice3-references-375-full.png` (360x7499)

Browser evidence in `slice3-evidence.json`: no page errors, no horizontal overflow (1440 viewport → 1425 scrollWidth; 375 viewport → 360 scrollWidth; both include scrollbar gutter), 12/12 loaded thumbnails on the first page, ledger text `200/200` / exportable `200/200` / inspiration-only `0/200`, base + accent role assignments update the pack preview. Link mode refused fetch; described mode added as token-only notes.

## Evidence

- 200 generated records in `src/designLibrary/referenceData.generated.ts`; 400 PNGs in `public/references/` (1.6 MB total); generator `scripts/generate-slice3-references.mjs`; all 200 preview hashes unique and verified against disk SHA-256 by the oracle.
- Rights ledger: all 200 records carry source, date `2026-12-28`, rights class `generated-procedural`, exportability, licence, allowed use, attribution and expiry note. Exportable 200/200; inspiration-only 0/200. No commercial screenshot or third-party image was acquired.
- Distribution: 80 software / 30 games / 30 editorial-print / 60 other non-software = 200.
- Legacy audit: 71 library images + 16 taste cards = 87; 0 passed, 87 failed, every row names blockers (unknown rights, no product-archetype preview, incomplete traits).
- Export pack sample written locally and forced into the checkpoint: `.vortex/references/{base,accent,font-specimen,palette,material}.png`, `.vortex/REFERENCES.md`, `.vortex/references.json`. Oracle re-hashed all 5 manifest image files against disk and checked the degraded token-only label.
- Compiler: `CompileInput.referenceSelections` → `DesignGraph.referenceSelections` + `referenceComposition` → prompt/design/inference; `referencesMd` / `referencesJson` outputs added. Role pairs are greppable; rejected reference is excluded from REFERENCES.md. No new code/data requires `aestheticId`.
- UI: References tab added to the library with ledger, search/distribution/role/exportable filters, 200-card paginated browser, detail traits/do-do-not/tokens/rights, base/accent/reject and all role assignments, local upload/link/paste/named/described modes, pack preview and downloads. Role selections flow into `Slice2App` compile input.
- Counts: current 538, quality-gated 489/679, integrated 489. References manifest: current 236 (200 image-backed + 36 text fixtures), quality-gated 200, breakdown imageBacked 200, exportable 200, inspirationOnly 0, legacyDisconnected 71.

## Repair rows from independent Slice 3 verifier (fixed before Slice 4)

- **Preview distinctness:** generator now draws ten subject motifs (bars, staircase, concentric frames, dot grid, cross, diagonal, inset frame, checker, rings, header blocks) positioned and sized per record. Oracle decodes raw PNG bytes and confirms two same-system paper-calm previews differ by 3,414 raw bytes (not only a barcode stamp).
- **User upload pack export:** `handleUserReference` computes real SHA-256 over decoded bytes; `buildReferencePack` uses `dataUrl` bytes for `data:image` previews (no `publicdata:` source path); manifest omits unknown byte counts until the writer measures them; upload label now says data URL accepted and bytes hashed, magic bytes not verified. Oracle builds and writes a user-upload pack to a temp directory and verifies base.png SHA-256.
- **One base/accent owner:** UI assigning a new base or accent replaces the previous one; `composeReferenceRoles` and `buildReferencePack` both take the first base/accent. Browser probe measured `baseChips: 1` after a second base assignment; oracle checks two-base input resolves identically in composition and pack.
- **Architecture section 16:** `ARCHITECTURE.md` §16 now carries reference role composition fields and weights, in addition to prompt design system, DESIGN.md and the pack.
- **Direct browser evidence:** `slice3-evidence.json` is written from the same live `preview_playwright` run that captured the screenshots and measured `roleReplacementProbe`; it is no longer hand-transcribed.
- **Custom reference flow:** described upload/named/described records added in the UI flow through `CompileInput.customReferences` into compiled composition; oracle verifies a described custom base compiles into `referenceComposition.fields.colour`.

## Fail-first (S2-21 open)

`docs/design-library/fail-first-slice3.txt`: 9 failed / 9 before implementation.

- Behavioral failures (5): rights ledger returned 0 vs 200; records array empty vs 200; legacy audit 0 vs 87; upload mode returned `ok:false`; CSS trait requirements empty.
- Not behavioral proof (4): manifest contract failed on missing re-export; role-compose, compiler wiring and pack contract crashed at `base.id` because the 200-record dataset did not exist. S2-21 stays open; no rename to pass.

## Disclosed limits / strongest counterexample

- **Rights split:** 200/200 records are authored procedural studies, not real commercial screenshots, game art, poster or album scans. Exportable is 200/200 and inspiration-only is 0/200. This meets the image-backed target without pretending to have licensed external references; if real commercial references are added later, they must be inspiration-only unless rights clear export. The export pack's base/accent images are the procedurally generated previews, not screenshots of real products.
- **S2-21:** fail-first proof is mixed (5 behavioral / 4 not behavioral).
- **User custom references:** upload/named/described records are local only (no fetch). Once added in the panel they flow to the compiler through `CompileInput.customReferences`; an id selected before it exists is ignored. Links are never fetched, so a link-only reference stays unknown/inspiration-only.
- **Strongest counterexample:** the 200 image-backed references are procedural block/line studies, not real product screenshots. They meet image-backed rights, preview, trait, distribution and role requirements without taking third-party images; a build that needs real screenshot fidelity (actual app chrome, photography, game art) is not demonstrated by this pack. Also S2-21 remains open: 4 of 9 fail-first failures were not behavioral proof.
- **Taste approval:** 0/50 from Jatin; asynchronous, provisional, non-blocking; blank cells stay blank.
- **Vision:** builder vision is an instruction in the pack/prompt, not executed proof in this repo. No-vision mode is honestly labelled degraded token-only.
- **Reference images in UI:** thumbnails are 180x120 procedural previews; detail is 360x240. They are not screenshots of real product surfaces because no third-party screenshots are collected.

## Build receipt

Commands and results recorded in this turn and the verifier report (see `SLICE3-VERIFIER.md` once the independent verifier returns):

- `npx vitest run tests/slice3-references.test.ts` → 9 passed (9).
- `npm run typecheck` → exit 0.
- `npm test` → 49 files passed, 497 tests passed.
- `npm run design:manifest` → wrote `count-manifest.json` and `migration-plan.json`; current 538, quality-gated 489/679.
- `node --experimental-strip-types scripts/export-slice3-reference-pack.mjs` → wrote 7 pack files; all hashes verified.
- `node --experimental-strip-types scripts/design-library-slice3-oracle.mjs` → **SLICE3 ORACLE PASS 38/38** after repair (`slice3-oracle.json`, `slice3-oracle.txt`).
