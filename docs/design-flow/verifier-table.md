# Design flow verifier

Run: 2026-12-29T19:40:29.766Z

Rows: 36/36 PASS, 0 FAIL

```
PASS G1 aesthetic worlds are real images on disk [independent (manifest, source, screenshot file or compiler run)] — 16 worlds; 16 image files, 0 missing, 0 under 8 KB; 12 exportable + 4 inspiration-only; min width 1200px
PASS G1 browser loaded every image on both sizes [reuses gate evidence] — DF-IMAGES-1440=true DF-IMAGES-375=true
PASS G1 world pick, lightbox, reject and more/less work [reuses gate evidence] — DF-WORLDS / DF-CHOOSE / DF-LIGHTBOX / DF-REJECT pass on 1440 and 375
PASS G1 cards show plain rights labels; software worlds stay inspiration only [reuses gate evidence] — 12 cards say Open licence, 4 say Inspiration only; all 4 software worlds say Inspiration only (world:studio-instrument-desk, world:soft-notebook-pages, world:dark-precision-console, world:open-workbench)
PASS G1 contact sheets exist with 16 untitled real images [reuses gate evidence] — worlds-1440.png 1898461 bytes; worlds-375.png 533807 bytes; gate=true
PASS G2 nine named motion families animate with real CSS keyframes [reuses gate evidence] — 9 families (calm-fade, snappy-spring, pixel-step, cinematic-drift, tactile-press, playful-bounce, brutal-cut, ambient-float, data-pulse); keyframes 9 (df-fade, df-spring, df-step, df-drift, df-press, df-bounce, df-cut, df-float, df-pulse); family rules 9/9
PASS G2 every family has a reduced-motion equivalent [independent (manifest, source, screenshot file or compiler run)] — toggle class rule + OS prefers-reduced-motion media rule with animation:none !important=true; per-family reduced text present for 9/9
PASS G2 motion gate rows pass on the real product shape [independent (manifest, source, screenshot file or compiler run)] — 12/12 DF-MOTION rows (move, pause, compare, reduced, lock, default × 2 sizes)
PASS G2 a new idea defaults to calm fade and one click changes it [reuses gate evidence] — new idea starts on calm fade (shelf: Chosen, snappy says Choose; stage playing: true); one click to snappy spring checked by DF-MOTION-MOVES
PASS G3 five primary colour roles with large tiles [reuses gate evidence] — 5 primary roles + line row; colour swatch height 132px; 5 role tiles with editable colour input; DF-COLORS-PROMINENT-1440=true / 375=true
PASS G3 pick, lock, regenerate, randomise, slider, swap, describe, extract, search, contrast fail + repair all work [independent (manifest, source, screenshot file or compiler run)] — 28/28 DF-COLORS rows
PASS G3 custom template save, rename, duplicate, delete and reapply work [reuses gate evidence] — DF-COLORS-TEMPLATE + DF-COLORS-TEMPLATE-LIFECYCLE pass on both sizes; savePaletteTemplate wired in the shared selector
PASS G3 library keeps its own Palettes tab; the shared selector stays in the flow only; saved schemes stay reachable [reuses gate evidence] — PaletteStudioPanel restored on the library's own palettes tab; ColorStudio only in DesignFlow; old color/palette links land on palettes; saved schemes block wired; gate true/true
PASS G4 every category customisable with per-category custom copy [reuses gate evidence] — 9 fine-tune categories; 8/8 DF-CUSTOMIZE / DF-IMAGERY / DF-MATERIAL rows (mix, imagery, material, custom copy × 2 sizes)
PASS G4 imagery options are real licensed images [independent (manifest, source, screenshot file or compiler run)] — 12 imagery options, all real files on disk; rights: CC0 1.0 (The Met Open Access, public domain)
PASS G5 live preview: same content, four states, compare, markers, phone shape [reuses gate evidence] — 8/8 DF-PROTOTYPE rows: states, compare, markers, phone × 2 sizes
PASS G5 rendered-pixel contrast measured from a screenshot [reuses gate evidence] — 10 text samples measured from real pixels; 0 below threshold; GATE6-PIXELS=true
PASS G6 ten questions in order, providers before folder, reachable build screen [reuses gate evidence] — 10/10 flow rows pass; DF-QUESTIONS covers the exact ten questions in order
PASS G6 beginner path (accept all, change one part, mix, lock, reject, more/less, undo, compare) [reuses gate evidence] — accept all → DF-FLOW-PLAN; more/less + reject → DF-REJECT; mix → DF-CUSTOMIZE-MIX; compare → DF-PROTOTYPE-COMPARE
PASS G7 DESIGN.md keeps every selection [independent (manifest, source, screenshot file or compiler run)] — all 7 tokens present (aesthetic, motion, template, accent, reference, reject, custom copy, lock)
PASS G7 ARCHITECTURE.md keeps every selection [independent (manifest, source, screenshot file or compiler run)] — all 7 tokens present (aesthetic, motion, template, accent, reference, reject, custom copy, lock)
PASS G7 VORTEX-PROMPT.md keeps every selection [independent (manifest, source, screenshot file or compiler run)] — all 7 tokens present (aesthetic, motion, template, accent, reference, reject, custom copy, lock)
PASS G7 INFERENCE.json keeps every selection [independent (manifest, source, screenshot file or compiler run)] — all 7 tokens present (aesthetic, motion, template, accent, reference, reject, custom copy, lock)
PASS G7 motion easing token agrees in DESIGN, prompt and INFERENCE [independent (manifest, source, screenshot file or compiler run)] — cubic-bezier(0.34, 1.4, 0.64, 1) in 3 outputs (ARCHITECTURE names the motion and duration)
PASS G7 references manifest names the chosen reference and exports no inspiration-only image [independent (manifest, source, screenshot file or compiler run)] — REFERENCES.json: chosen Met CC0 reference exportable; no inspiration-only entry in this exportable selection
PASS G7 inspiration-only world says "inspiration only" plainly and exportable: false lands [independent (manifest, source, screenshot file or compiler run)] — samples/inspiration-only: REFERENCES.json has real:legacy:notion with "exportable": false; REFERENCES.md, DESIGN.md and VORTEX-PROMPT.md say "inspiration only" plainly; tests/design-flow.test.ts also asserts this
PASS G8 inspectable evidence: compiled samples, screens, contact sheets, gate tables, verifier [independent (manifest, source, screenshot file or compiler run)] — samples: ARCHITECTURE.md, DESIGN.md, INFERENCE.json, REFERENCES.json, REFERENCES.md, VORTEX-PROMPT.md, inspiration-only, selection.json
PASS G9 build screen reachable after accepting the design [reuses gate evidence] — DF-FLOW-BUILD-1440/375 ok; graph nodes + provenance render on build progress (BuildFlow build-graph); a live run needs a real folder/lane and stays partial here
PASS G10 reference, imagery and design-library denominators unchanged [independent (manifest, source, screenshot file or compiler run)] — references 200 pilot / 76 quality-gated (12 exportable, 64 inspiration-only, 7 below standard); library imagery 30 with 0 real; design total 555/679
PASS G10 design flow imagery counted separately and honestly [independent (manifest, source, screenshot file or compiler run)] — 12 design-flow imagery options with real CC0 Met images (separate from the 30 library recipes, which stay at 0 real)
PASS G10 design flow gate has zero failures [independent (manifest, source, screenshot file or compiler run)] — 86/86 rows pass, 0 failed
PASS COMPILER compiled sample has one motion, one aesthetic identity, one closest starting point, reject choice carried, no empty field and no near-black extraction [independent (manifest, source, screenshot file or compiler run)] — issues: none; rejectedChoices=["Painted Trade Card","Tactile press"]; lockedAxes=aesthetics:Stained Glass Glow, motion:Snappy spring, layouts:Single Task Column
PASS COMPILER mutation probes fail on conflicting motion, canonical name, repeated start, missing reject, empty field and near-black extraction [independent (manifest, source, screenshot file or compiler run)] — 6/6 injected conflicts caught
PASS EVIDENCE-IND key changed-state screenshots exist and have distinct hashes [independent (manifest, source, screenshot file or compiler run)] — 11/11 files; 11 distinct hashes
PASS REPORT report headline separates design flow percent, V14 rows, slices complete, denominators, Windows partial and taste unrated [independent (manifest, source, screenshot file or compiler run)] — headline mentions: Design flow=true, V14=true, slices complete=true, denominator=true, Windows=true, taste unrated=true
PASS EVIDENCE screenshots exist at 1440x900 and 375x812 for every major state [independent (manifest, source, screenshot file or compiler run)] — 1440: 32 shots; 375: 34 shots; missing prefixes: none; files under docs/design-flow/screens/
```
