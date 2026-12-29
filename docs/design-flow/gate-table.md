# Design flow gate results (local preview, synthetic beginner)

Run: 2026-12-29T19:01:55.213Z
Rows: 80, passed: 80, failed: 0

| Row | 1440x900 | 375x812 | Evidence |
| --- | --- | --- | --- |
| DF-QUESTIONS-1440 | PASS | PASS | answered 9 visible questions in order |
| DF-IMAGES-1440 | PASS | PASS | 16/16 aesthetic cards load a real image (natural size > 0, not broken) |
| DF-WORLDS-1440 | PASS | PASS | 16 distinct worlds shown |
| DF-WORLDS-RIGHTS-1440 | PASS | PASS | 12 cards say Open licence, 4 say Inspiration only; all 4 software worlds say Inspiration only (world:studio-instrument-desk, world:soft-notebook-pages, world:dark-precision-console, world:open-workbench) |
| DF-CHOOSE-1440 | PASS | PASS | chosen world updates preview art (/references-real/cottier-stained-glass-window-thumb.jpg) |
| DF-LIGHTBOX-1440 | PASS | PASS | lightbox shows adapted traits, never-copy traits, rights and source |
| DF-REJECT-1440 | PASS | PASS | rejected trait from world:starlit-landscape; rejected list shown |
| DF-MOTION-DEFAULT-1440 | PASS | PASS | new idea starts on calm fade (shelf: Chosen, snappy says Choose; stage playing: true) |
| DF-MOTION-MOVES-1440 | PASS | PASS | snappy spring animates 3 tracks; transform changes matrix(0.990392, 0, 0, 0.990392, 0, 4.84998) -> matrix(1.02281, 0, 0, 1.02281, 0, -3.41596) / 375: snappy spring animates 3 tracks; transform changes matrix(0.990353, 0, 0, 0.990353, 0, 4.85992) -> matrix(1.02281, 0, 0, 1.02281, 0, -3.41648) |
| DF-MOTION-PAUSE-1440 | PASS | PASS | pause holds the stage ({"anims":["paused","paused","paused"],"paused":""}) |
| DF-MOTION-COMPARE-1440 | PASS | PASS | compare shows 2 motion stages on identical rows |
| DF-MOTION-REDUCED-1440 | PASS | PASS | reduced motion removes all animation (stage 0, preview 0) |
| DF-MOTION-LOCK-1440 | PASS | PASS | chosen playful bounce at intensity 65 after Less like this reduced it; tokens duration: 243mseasing: cubic-bezier(0.22, 0.61, 0.36, 1)distance: 8pxstagger: 40mstrigger: screen mount and list refresh |
| DF-COLORS-PROMINENT-1440 | PASS | PASS | five role fields, swatch heights ground:132px, surface:132px, ink:132px, accent:132px, soft:132px / 375: five role fields, swatch heights ground:104px, surface:104px, ink:104px, accent:104px, soft:104px |
| DF-COLORS-PICK-1440 | PASS | PASS | all five picked by hand; preview background rgb(16, 24, 32); hexes {"ground":"#101820","surface":"#18242E","ink":"#F4EFE6","accent":"#E0A23C","soft":"#C8D3DC"} |
| DF-COLORS-LOCK-REGEN-1440 | PASS | PASS | locked accent stayed #E0A23C; unlocked support regenerated (#7B8AAB) |
| DF-COLORS-RANDOM-1440 | PASS | PASS | surprise harmony keeps locked accent #E0A23C |
| DF-COLORS-SLIDER-1440 | PASS | PASS | hue slider changes accent #E0A23C -> #3C8EE0 |
| DF-COLORS-SWAP-1440 | PASS | PASS | swap accent<->support keeps both colours (#3C8EE0/#BDBCA8 -> #BDBCA8/#3C8EE0) / 375: swap accent<->support keeps both colours (#3C8EE0/#BBBDA8 -> #BBBDA8/#3C8EE0) |
| DF-COLORS-DESCRIBE-1440 | PASS | PASS | described words give a full scheme (ground #FAF8F2, accent #0E7490) |
| DF-COLORS-EXTRACT-1440 | PASS | PASS | extract uses recorded real image pixels and says so |
| DF-COLORS-SEARCH-1440 | PASS | PASS | palette repository search returned 11 full schemes and applied one |
| DF-COLORS-CONTRAST-FAIL-1440 | PASS | PASS | failing accent is named in plain words; repair offered (true) |
| DF-COLORS-REPAIR-1440 | PASS | PASS | repair changes ink to #8C8C8A and keeps locks |
| DF-COLORS-TEMPLATE-1440 | PASS | PASS | saved template picked again restores accent #B5532C -> #E0A23C |
| DF-COLORS-TEMPLATE-LIFECYCLE-1440 | PASS | PASS | template rename, duplicate and delete work (rows 2 -> 1) |
| DF-CUSTOMIZE-MIX-1440 | PASS | PASS | layout picked and locked (true), mix kept a layout pick |
| DF-IMAGERY-1440 | PASS | PASS | imagery: 12/12 real licensed images; chosen image shows in preview |
| DF-MATERIAL-1440 | PASS | PASS | material choice changes the preview texture (paper-grain.png) |
| DF-CUSTOMIZE-CUSTOM-1440 | PASS | PASS | custom category value kept and shown, not replaced by a preset |
| DF-PROTOTYPE-STATES-1440 | PASS | PASS | empty, loading, error and success states render in the same preview |
| DF-PROTOTYPE-COMPARE-1440 | PASS | PASS | before/after shows 2 panels on the same content |
| DF-PROTOTYPE-MARKERS-1440 | PASS | PASS | changed markers name: Changed from the starting look: aesthetic, colors, motion, imagery, material, saved template. |
| DF-PROTOTYPE-PHONE-1440 | PASS | PASS | phone shape is 298px wide inside the preview / 375: phone shape is 275px wide inside the preview |
| DF-FLOW-PLAN-1440 | PASS | PASS | Use this look keeps selections and reaches the plan |
| DF-FLOW-BUILD-1440 | PASS | PASS | providers (4) before folder; folder "C:\Users\demo\Projects\galaxy-music"; build start "Build with OpenCode in galaxy-music" (live run not exercised here; graph nodes and provenance appear on the real build progress screen, checked by lane-e-verifier E-10) |
| DF-LIBRARY-COLORS-1440 | PASS | PASS | old palettes link lands on Colors tab; shared selector has 5 roles; saved palette "Evening Glass Renamed" reachable=true; accent edit -> #E0A23C, locked=true; palettes tab removed=true |
| DF-TIME-1440 | PASS | PASS | beginner walk took 37s (limit 300s) / 375: beginner walk took 29s (limit 300s) |
| DF-ERRORS-1440 | PASS | PASS | console and page errors: none |
| GATE6-PIXELS | n/a | n/a | rendered pixels in the live preview: Calm evenings ink-ground 9.14:1; Evening mix on-accent 8.45:1; Play on-accent 8.45:1;  accent-ground 5.05:1; Evening Tide ink-surface 13.78:1; Now playing soft-surface 10.38:1; Slow Orbit ink-surface 13.78:1; 03:10 soft-surface 10.38:1; Quiet Signal ink-surface 13.78:1; 04:10 soft-surface 10.38:1 |
| CONTACT-SHEET | n/a | n/a | worlds-1440.png and worlds-375.png show 16 real images with no titles |

Screens: docs/design-flow/screens/design-flow-{1440,375}-<state>.png
Contact sheets: docs/design-flow/contact-sheets/worlds-{1440,375}.png
Pixel contrast: docs/design-flow/pixel-contrast.json
