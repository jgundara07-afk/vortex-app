# Slice 4 / D2-09 traceability

| Requirement | Implementation | Contract / evidence |
|---|---|---|
| 100 presets plus custom | `paletteData.generated.ts`, `mapPresets` in `slice4Palettes.ts`, `PaletteStudioPanel` custom mode + role hex/anchors | `tests/slice4-palettes.test.ts` preset test; oracle checks 1–4, 19–22; manifest 113/100 |
| Search and filters | `filterPalettePresets`, `PaletteStudioPanel` search/family/lightness/temperature/harmony filters | oracle search/filter check; live probe `brass` → 10; screenshots |
| Swatches on a real product surface | `PaletteStudioPanel` Chair & Comb booking surface using all 6 roles + 6 swatches | oracle hooks + live evidence swatches 6; browser observed surface bg changes with preset |
| Custom anchors | `customAnchorsPalette`; `palette-anchor-*` role inputs and Derive anchors | oracle custom-anchor + invalid-anchor checks; oracle hook check |
| Describe / extract / mix modes | `describePaletteText`, `extractPalette`, `mixPalettes`; mode buttons and controls | oracle describe/extract/mix checks; live probe labels observed; limit 4 (sample only) |
| Harmony variants | `buildHarmonyVariants` (5 variants, rotates accent, locked accent/ground preserved) | oracle harmony checks (5 variants, locked-preserved, contrast-safe); UI `palette-harmony` + Apply harmony |
| Contrast repair never silently changes locked colours | `repairContrast` iterative final-revalidation solver; `applyPaletteColors`/studio inference uses repair before tokens | tests contract + 500-case fuzz; oracle locked repair, compiler limited/custom checks; live probe ink+accent locked `data-repair-ok=false`, unresolved pair, hexes unchanged |
| Role assignment | `assignPaletteRole`, `togglePaletteLock`, `paletteStateFromColors`; role rows in UI | oracle role/lock check; `palette-lock-*` and hex inputs |
| Token export | `exportPaletteTokens` CSS/JSON/Tailwind; export buttons and output pre | oracle export check; `slice4-evidence.json` exports CSS root/6 JSON colours/Tailwind; unit test |
| Limited palette mode | `limitedPaletteMode`; checkbox; restores full palette when switched off; refuses impossible locked limits | oracle limited checks; tests; live probe fail (surface locked, nothing changed) and success/restore |
| Compiler tokens and prompt | `compiler/palette.ts` `applyPaletteColors`, `inference.ts` studio block, `render.ts` prompt line, `types.ts` inputs | oracle preset/custom/default compiler checks; unit test; live Apply to build observed pill (Plan readback wired) |
| Library manifest | `buildPaletteOptions` unique preview asset; `current.ts`; manifest regenerated | oracle manifest check 113/100, summary 638/589/679; Slice 1/2 tests updated; Slice 3 oracle 38/38 |
| Shared quality gate | `validateOptionCatalog` | oracle options check: pass, 0 duplicate ids, 0 near-duplicates |
| UI wired and responsive | `DesignLibraryPanel` Palettes tab, `Slice2App` `studioPalette`, `main.tsx` imports `slice4.css` | oracle wiring/hook checks; screenshots + evidence no overflow, 0 errors |
| Fail-first log | `docs/design-library/fail-first-slice4.txt` | oracle fail-first log check; timing limit disclosed (core written before tests) |
| Independent verification | `docs/design-library/SLICE4-VERIFIER.md` | audit of `af60cdb`; R4-01..R4-07 fixed, R4-08 partial disclosed; repair commit recheck requested |
