# Independent blind verifier record for Slice 2

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Verifier: separate auditor agent with read and command access. It was asked to reconstruct Slice 2 requirements from the user message and the tree, not from the assistant's claims, and to edit nothing.

## First verifier pass: rejected

Audited committed tree `8ae4ffd7ca95e9c44a44886883e45c20bdcdd903` (pushed to `origin/main`). It confirmed 462 tests pass, typecheck exit 0, screenshot oracle PASS (14 PNGs), manifest counts and compile-field plumbing. It rejected the slice for real preview and compile gaps:

1. **Aesthetic previews were wrong or duplicated.** The UI's `AESTHETIC_MOOD_PALETTES` map had 21 mood keys; 11 moods used by 14 aesthetics were missing, so those aesthetics silently fell back to beige `calm`. Neon Arcade computed beige `rgb(244,239,230)`. Only 34 rendered signatures were distinct; 27 options shared an identical preview (e.g. Glass Orbit / Neon Arcade / Holographic / Glass Garden; Finance Terminal / Dashboard Dense / Air Traffic).
2. **All motion previews used one keyframe.** `.dl-motion-demo.is-playing` always ran `dlDemoMotion` (translateY 14px + opacity). Quick Fade claimed opacity-only but computed a translateY transform; Card Flip, Text Typewriter and others could not show their named motion. Reduced mode only swapped status text and an outline.
3. **Locked selections were appended, not compiled.** A locked `typography:editorial-georgia` left `graph.design.typography` and the prompt at the default Space Grotesk typography and appended the locked pick as a second instruction.
4. **Layouts had duplicate CSS and no `split` rule.** Several structures shared identical rules; `split` had no selector.
5. **Sound synthesis ignored authored flavours.** The preview always played one fixed oscillator shape; claims such as two partials, pitch glide, rising chirp and noise burst were not implemented.
6. **Glow Pulse and Parallax Layer effects did not animate** because `animation` and CSS variables were dropped by the recipe parser.
7. **Copy, accessibility and library previews lacked calm-booking archetype content**, contradicting the checkpoint claim.
8. **Two of the eight mutation probes were tautologies** and the typography no-fallback contract test asserted the wrong thing; docs overstated probe strength.
9. **Docs overclaimed** that all previews used the shared archetype and counted 8 real probes.

## Repairs after the first pass

- Added `src/designLibrary/aestheticPalettes.ts` with 50 catalog-owned palettes. `buildAesthetics` emits `preview-bg/ink/soft/accent/line` tokens; `DesignLibraryPanel` reads tokens only (the mood map is removed). `slice2RuleFailures` validates palettes; `previewSignature` and `validateSlice2Catalog` reject duplicate signatures; test asserts 50 distinct signatures and Neon Arcade `#110626`. Browser confirms Neon Arcade `rgb(17, 6, 38)` and Red Black Beige `rgb(241, 228, 204)`.
- Added `motionPreviewSpec` with 35 unique animation names (34 CSS keyframes plus Instant Cut `none`), property-driven animates and 18 static frame kinds. The stage applies the named animation inline; reduced mode renders `StaticMotionFrame` for the option's kind. Browser confirms Slide Up `dlSlideUp`, Quick Fade `dlFade`/transform none, pause none, Card Flip `dlCardFlip` and reduced `back-face` frame.
- Added locked library typography override in `inference.ts`: it replaces display/body/label roles from `typographySpecimen` and drops the stale brief-typography node. Test and browser Plan row confirm Georgia and the locked pick; prompt/architecture now use Georgia.
- Replaced the 30 layout CSS rules with 30 unique grid declarations including `split`. Test parses the CSS and asserts 30 unique rules; browser confirms distinct computed area sets.
- Added `soundPlaybackPlan` (waveform/frequency/duration/gain plus noise, partial, chirp, bend) and rewired WebAudio preview; fixed note display to the clicked sound option. Test covers partial, glide, bend, noise and silent; browser Bell Chime note reads `Playing sine 1320Hz plus partial 2640Hz for 220ms.`
- Mapped Glow Pulse and Parallax Layer recipes to real keyframes (`dlEffectGlowPulse`, `dlEffectParallax`); browser computed animation names confirm both.
- Added fixed calm-booking content to copy, accessibility and library previews; browser checks confirm brand/service text.
- Replaced tautological probes with real mutations: 10 probes now include archetype mismatch via `slice2RuleFailures`, missing fallback, missing aesthetic palette and preview signature collision. The misnamed typography test now asserts real rule failures for no-fallback and no-licence mutations.
- Corrected docs and evidence counts: 467 full tests, 33 focused Slice 2 tests, 10 probes, 36 simulation checks, 14 recaptured PNGs, oracle PASS, coverage 91.58% all target lines / 98.01% designLibrary / 100% `slice2.ts` lines.

## Second verifier pass: PASS

Date: 2026-12-28. Re-checked committed tree `e378732baec40c5cbe0bf614f6904ba6979bc36b`; remote `origin/main` matched and the worktree was clean at inspection. The verifier ran focused tests 33/33, full suite 467/467 across 46 files and typecheck exit 0, and checked that the 14 oracle rows match current PNG hashes and 36 simulation checks pass.

Verdict: **PASS for declared Slice 2 scope, with disclosed limits.** It confirmed: 50 catalog-owned aesthetic palettes with 50/50 distinct signatures and Neon Arcade `#110626`; per-preset motion animation names, property targets and reduced static frames; locked typography replacing roles with Plan row `Type Georgia` / `Library Editorial Georgia (locked)`; 30 unique layout CSS selectors including `split`; `soundPlaybackPlan` using noise/partial/chirp/bend with Bell Chime note `plus partial 2640Hz`; Glow Pulse/Parallax animations; archetype content in copy/accessibility/library; and 10 real mutation probes.

Non-blocking findings it named:

- Aesthetic previews share one renderer template (palette + radius + texture), so most distinctness comes from palette.
- Some motion keyframes animate proxy visual properties rather than literal width/height/text/stroke.
- Locked overrides cover typography only; locked motion/material/effects/sound still append to `librarySelections` and prompt lines.
- `DesignLibraryPanel.tsx` and `slice2.ts` remain large, and preview definitions are duplicated between data, CSS and JSX.
- Parallax Scroll displayed token duration `0ms` while previewing for 1600ms; checkpoint line 62 still said 22 tests / 8 probes.

Follow-up repairs after this pass: Parallax Scroll now displays `1600ms preview` and status uses that shown duration; checkpoint line 62 now says 27 tests / 10 probes; this record is in the follow-up commit. The structural items (single preview registry/renderer split, literal keyframe properties, overrides for every locked axis) stay disclosed as later work, not Slice 2 blockers.

The verifier did not re-run browser flows in this pass; browser observations come from the recorded simulation and the earlier probe runs.

## Remaining disclosed limits

- Aesthetic previews are still palette + geometry radius + texture pattern, not 50 bespoke layout compositions; each has its own palette, trait, cues, geometry, texture and preview signature.
- Motion reduced static frames are grouped into 18 final-state kinds; some presets intentionally share the resting final card.
- Sound audio output is not audible in the headless VM; verification covers the plan, browser control, note text and token assertions.
- Palettes remain 13 raw / 0 quality-gated for Slice 4; references stay text-only for Slice 3; components and imagery stay 0 for Slice 6; legacy ledger stays 0/87 integrated.
- No before screenshots (library screen is new); delta file absent (S2-A1); local Playwright Chromium blocked, capture used preview-browser CDP.
