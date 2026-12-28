# Slice 4 independent verifier audit and repair rows

Verifier: `freebuff-auditor`, read-only audit of pushed checkpoint `af60cdb74feb9b8290ab571be3dc4bea9051fc58`.
Original audit scores: SPEC 7/10, DESIGN 5/10, CORRECTNESS 4/10, QUALITY 5/10.
Original audit commands: Slice 4 oracle 27/27 PASS, Slice 3 oracle 38/38 PASS, typecheck exit 0, focused tests 51/51, Slice 3 tests 9/9.
Slice 3 follow-ups confirmed intact: CSS trait contract + 3 rule-deletion probes, ranker duplicate paragraph absent, Gate 2 weight label `none`, S2-21 open.

## Findings folded into repair rows

| Row | Verifier finding | Status after repair | Evidence |
|---|---|---|---|
| R4-01 | `repairContrast` could return `ok:true` with a final pair failing (live: ink+accent locked, ink `#D8D2C6`, reported repaired while ink on ground was 1.29:1). | **Fixed** | Iterative solver revalidates all pairs after later changes and derives `ok` only from final `after`; regression test with ink+accent lock and 500-case invariant fuzz (100 presets × 5 lock combinations); oracle check; live probe `data-repair-ok=false`, ink `#D8D2C6` and accent unchanged, `ink-ground` pair `data-pass=false` at 1.28:1. |
| R4-02 | UI "Derive roles from edited anchors" passed all six hexes as anchors, so nothing derived. | **Fixed** | Panel tracks `editedAnchors`; passes only edited + locked roles as partial anchors; live probe ground edited to `#20242C` derived ink `#FAFAF7` and surface `#30333B`, note "Derived remaining roles from ground; locked roles stayed exact." |
| R4-03 | `paletteLimited` was stored as metadata only; compiler could emit six colours while claiming limited. | **Fixed** | Compiler runs `limitedPaletteMode(studioColors, 3, lockedRoles)`; when allowed it emits at most 3 distinct token colours and prompt says `limited on (at most 3 distinct colours)`; when locked roles force 4 it records `limited:false` and `limitNote` without changing locked colours. Unit + oracle checks. |
| R4-04 | Describe matched both "deep red" and "red" and skipped black ink. | **Fixed** | Non-overlapping phrase spans; `describePaletteText('warm paper with a deep red stamp and black ink')` now gives exactly `deep red, paper, black`, ink `#121212`, ground `#FAF8F2`, accent `#6E1111`. Test + oracle check. |
| R4-05 | `runDescribe` and `runExtractPixels` overwrote locked roles. | **Fixed** | `preserveLocks` merges current locked role colours and repairs with locks; live probe describe kept locked ink `#15161A`; extract kept locked ground `#F5EDE6`; notes say locked roles stayed exact. |
| R4-06 | Committed `slice4-evidence.json` had only initial-load metrics, not the interaction claims in the checkpoint. | **Fixed** | Live probe transcript now saved in `slice4-evidence.json` (repair regression, anchors derivation, locked describe/extract, upload, limited refusal/success/restore, CSS/JSON/Tailwind exports, apply) and validated by Slice 4 oracle check 27. |
| R4-07 | Disclosed limit said upload extract not exercised; verifier exercised it successfully. | **Fixed / stale limit removed** | Live probe uploaded `upload-sample.png`: `Extracted palette (upload-sample.png: 32 colour clusters); locked roles (ground) stayed exact.` Stale limit removed from checkpoint. |
| R4-08 | Two palette engines (`compiler/palette.ts` and `slice4Palettes.ts`) duplicate colour math/describe/extract; `PaletteStudioPanel` is a 480-line monolith (456 lines at original audit); UI tests are source-string checks without automated DOM suite. | **Partial — disclosed design debt, not renamed pass** | Functional repair rows above are fixed and live-probed, but the engines were not consolidated and no automated DOM/Playwright suite was added in this pass (browser probe evidence is recorded, not a CI test). Remains a disclosed quality/design gap. |

## Residual disclosed gaps after repair pass

- R4-08 remains partial: duplicated colour/math helpers across `compiler/palette.ts` and `designLibrary/slice4Palettes.ts`; `PaletteStudioPanel.tsx` remains a large stateful component; Slice 4 UI tests check hooks/source strings and the browser interaction transcript is recorded evidence, not an automated DOM contract.
- Slice 4 core fail-first timing limit remains open (core written before tests; initial 4 failures were wiring/missing component, not behavioral core proof).
- S2-21 remains open from Slice 3.
- Presets are authored procedural data, not user-tested taste; taste approval 0/50 pending.

## Post-repair checks

```
npm run typecheck                      exit 0
npx vitest run tests/slice4-palettes.test.ts   exit 0 (7/7)
npm test                               exit 0 (50 files, 504 tests)
node --experimental-strip-types scripts/design-library-slice4-oracle.mjs  exit 0 (30/30)
```

## Focused re-audit of repair commit `c0f6783` and second repair pass

Focused re-auditor verdict on `c0f6783`: **R4-01 through R4-07 fixed and reproduced; R4-08 honestly marked partial; no remaining correctness failure in the central repair/limited/anchor/describe flows exercised.** Re-auditor scores after first repair: SPEC 8/10, DESIGN 5/10, CORRECTNESS 7/10, QUALITY 5/10. Re-auditor ran typecheck 0, Slice 4+3 focused tests 16/16, full suite 504/504, Slice 4 oracle 30/30 at `c0f6783` (now 31/31 after the second repair), Slice 3 oracle 38/38, a 35,000-case repair fuzz with 0 false ok / 0 locked-role changes / 0 changedRoles mismatches, and live replay. It found two new gaps plus two documentation/reproducibility gaps, folded into the second repair pass:

| Row | Re-audit finding | Status after second repair | Evidence |
|---|---|---|---|
| R4-09 | Limited-mode UI state bug: enabling limited then editing accent left surface in the limited value, checkbox off, stale note; re-enabling/disabling did not restore the pre-limited surface. | **Fixed** | `leaveLimited()` clears snapshot/note on every edit or non-limited action and restores the pre-limited palette before applying an edit; live probe `limitedEditExit.expectedRestore=true` (surface returns `#FBF7F4`, checkbox false, note absent; second on/off cycle also restores). |
| R4-10 | Slice 3 oracle rewrote tracked evidence on every run because described reference ids used `Date.now()`. | **Fixed** | `handleUserReference` ids are deterministic per input + call order (`user-reference:described:6e55538:2`); Slice 3 oracle run twice over the same tree produced byte-identical `slice3-oracle.txt`; tracked evidence regenerated once. |
| R4-11 | Live evidence transcript was committed but the probe that produced it was not, so it was not rerunnable. | **Partial** | `scripts/slice4-live-probe.mjs` is now committed (syntax-checked; records all flows including `limitedEditExit`). It was **not executed through the CLI in this VM**: Playwright Chromium fails to launch there because `libglib-2.0.so.0` is missing. The transcript was produced through the same flow in the preview browser. |
| R4-12 | Verifier doc cited oracle check 26 instead of 27 for the interaction evidence check. | **Fixed** | `SLICE4-VERIFIER.md` now cites check 27. |
| R4-13 | Anchor derive button was hidden in `custom` mode, while editing a role hex in preset mode did not switch modes. | **Fixed (UX)** | `updateRole` switches to `custom` mode so the derive button and note appear immediately after a role edit. |
| R4-14 | Compiler limited refusal with locked roles forcing 4 colours returns the 4-colour palette with `limited:false` and `limitNote` rather than throwing. | **Disclosed choice, not a failure** | Constraints cannot be satisfied without changing locked roles; the compiler keeps locked colours exact, does not claim limited mode (`limited:false`), and records the reason in `limitNote` + prompt. Callers must read `paletteStudio.limited`/`limitNote`; disclosed in checkpoint. |
| R4-08 | Duplicate palette engines, 480-line panel, source-string UI tests, no automated DOM suite. | **Still partial — disclosed** | Not refactored in this pass; R4-09 is a symptom of the tangle. Browser transcript is recorded evidence; R4-11 script is committed but CLI-unverified in this VM. |

Post-second-repair checks: typecheck exit 0; `npx vitest run tests/slice4-palettes.test.ts tests/slice3-references.test.ts` 16/16; `npm test` 50 files / 504 tests; Slice 4 oracle **31/31**; Slice 3 oracle **38/38** and deterministic on repeat. `node --check scripts/slice4-live-probe.mjs` exit 0.

## Final focused verification of `3ca15d5`

Verifier result: **R4-09 PASS**, **R4-10 PASS**, **R4-13 PASS**, docs disclosure **PASS** (historical 30/30 and 456-line references clarified), **no new correctness regression in focused scope**. Live probe: surface `#FBF7F4` → limited `#F5EDE6` → editing accent restored `#FBF7F4`, checkbox false, note absent, mode `custom`; second on/off cycle restored again; 0 page errors. Slice 3 oracle exit 0 38/38 and byte-identical before/after run, workspace clean. Scores after final verification: SPEC 8/10, DESIGN 5/10, CORRECTNESS 7/10, QUALITY 5/10. Remaining disclosed gaps are R4-08 (duplicate engines, panel monolith, no automated DOM CI), R4-11 (probe committed but CLI-unverified in VM), and R4-14 (limited refusal is honest metadata at compile boundary).
