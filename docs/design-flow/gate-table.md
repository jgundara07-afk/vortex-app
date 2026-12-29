# Design flow gate results (local preview, synthetic beginner)

Run: 2026-12-29T21:05:39.923Z
Rows: 104, passed: 104, failed: 0

| Row | 1440x900 | 375x812 | Evidence |
| --- | --- | --- | --- |
| DF-QUESTIONS-1440 | PASS | PASS | all 10 questions in order: 1=idea "What do you want to build?"; 2=who "Who is it for?"; 3=features "What are the main things it should do?"; 4=look "What should it look and feel like?"; 5=success "What would make this successful?"; 6=not "What should this absolutely not be?"; 7=skill "How technical are you?"; 8=time "How much time do you want to spend building?"; 9=name "What would you like the name to be?"; 10=specifics "Anything else specific to add?" |
| DF-FIRST-VIEW-1440 | PASS | PASS | 6 complete software cards in first view (software:deezer, software:audius, software:apple-music, software:soundcloud, software:bandlab, software:native-instruments); image 120px vs text block 102px; software before supplements=true; filters hidden=true / 375: 0 complete software cards in first view (software:deezer, software:audius, software:apple-music, software:soundcloud, software:bandlab, software:native-instruments); image 0px vs text block 0px; software before supplements=true; filters hidden=true |
| DF-SOFTWARE-MAIN-1440 | PASS | PASS | leading software suggestions for Galaxy prompt: software:deezer, software:audius, software:apple-music; main=Deezer web page (software:deezer); why=""music": layout and player placement."; meta="Deezer. music library. Inspiration only."; image loaded=true; standard width=true |
| DF-SOFTWARE-BROWSE-1440 | PASS | PASS | search music=8; shape booking=7; company Apple Music=software:apple-music; selected SoundCloud main then Audius accent role=accent; rejected BandLab shown=true; full set after one reject: 70 (63 wide + 7 narrow labelled=true); inventory="All 71 recovered software references: 64 wide at 1200px and up, 7 narrow below the standard" |
| DF-IMAGES-1440 | PASS | PASS | 18/18 software and supplement cards load a real image (natural size > 0, not broken) |
| DF-WORLDS-1440 | PASS | PASS | 18 distinct cards shown |
| DF-WORLDS-RIGHTS-1440 | PASS | PASS | 12 supplement cards say Open licence; all 6 visible software main cards are Design lane and say Inspiration only; software examples: Deezer. music library. Inspiration only. / Audius. music library. Inspiration only. |
| DF-LANE-LABELS-1440 | PASS | PASS | inspiration supplements 12; every supplement has a signal why line; armor label fixed (Inspiration. Armor and craft. Open licence); lane mismatch=none |
| DF-CHOOSE-1440 | PASS | PASS | chosen world updates preview art (/references-real/cottier-stained-glass-window-thumb.jpg) |
| DF-LIGHTBOX-1440 | PASS | PASS | lightbox shows adapted traits, never-copy traits, rights and source |
| DF-REJECT-1440 | PASS | PASS | rejected trait from world:starlit-landscape; rejected list shown |
| DF-MOTION-DEFAULT-1440 | PASS | PASS | new idea starts on calm fade (shelf: Chosen, snappy says Choose; stage playing: true) |
| DF-MOTION-MOVES-1440 | PASS | PASS | snappy spring animates 3 tracks; transform changes matrix(0.990388, 0, 0, 0.990388, 0, 4.85111) -> matrix(1.02281, 0, 0, 1.02281, 0, -3.41602) / 375: snappy spring animates 3 tracks; transform changes matrix(0.990358, 0, 0, 0.990358, 0, 4.85878) -> matrix(1.02281, 0, 0, 1.02281, 0, -3.41639) |
| DF-MOTION-PAUSE-1440 | PASS | PASS | pause holds the stage ({"anims":["paused","paused","paused"],"paused":""}) |
| DF-MOTION-COMPARE-1440 | PASS | PASS | compare shows 2 motion stages on identical rows |
| DF-MOTION-REDUCED-1440 | PASS | PASS | reduced motion removes all animation (stage 0, preview 0) |
| DF-MOTION-LOCK-1440 | PASS | PASS | chosen playful bounce at intensity 65 after Less like this reduced it; tokens duration: 243mseasing: cubic-bezier(0.22, 0.61, 0.36, 1)distance: 8pxstagger: 40mstrigger: screen mount and list refresh |
| DF-COLORS-PROMINENT-1440 | PASS | PASS | five role fields, swatch size ground:124x132px, surface:124x132px, ink:124x132px, accent:124x132px, soft:124x132px / 375: five role fields, swatch size ground:92x74px, surface:92x74px, ink:92x74px, accent:92x108px, soft:92x74px |
| DF-COLORS-LABELS-1440 | PASS | PASS | five fields ground Background #10151C trunc false, surface Surface #1A2430 trunc false, ink Ink #F5EFE0 trunc false, accent Accent #E0A23C trunc false, soft Support #C8D3DC trunc false; 1440 preview=true; 375: all five in view=true, inline preview in view=false, above roles=true, FAB overlaps a control=false / 375: five fields ground Background #10151C trunc false, surface Surface #1A2430 trunc false, ink Ink #F5EFE0 trunc false, accent Accent #E0A23C trunc false, soft Support #C8D3DC trunc false; 1440 preview=true; 375: all five in view=true, inline preview in view=true, above roles=true, FAB overlaps a control=false |
| DF-TRAIT-SEPARATION-1440 | PASS | PASS | custom colors survive choosing a new supplement and software main: {"ground":"#F4E9D8","surface":"#FFFBF3","ink":"#1C2A2E","accent":"#C24B2A","soft":"#5C6B6E"}; recommended template strip=1; recipe main="Main software Apple Music web page (base)"; supplement="Supplement Woven Pattern Cloth (accent)" |
| DF-PATH-SCRATCH-1440 | PASS | PASS | from scratch is active, no preset world selected, colors and locks kept (#C24B2A); From scratch: no preset world is chosen. Pick only what you want, or leave parts blank for Vortex to suggest. |
| DF-PATH-RECOMMENDED-1440 | PASS | PASS | moving back to Recommended keeps locks, rejects and custom colors (accent #C24B2A, locked true) |
| DF-COLORS-PICK-1440 | PASS | PASS | all five picked by hand; preview background rgb(16, 24, 32); hexes {"ground":"#101820","surface":"#18242E","ink":"#F4EFE6","accent":"#E0A23C","soft":"#C8D3DC"} |
| DF-COLORS-LOCK-REGEN-1440 | PASS | PASS | locked accent stayed #E0A23C; unlocked support regenerated (#7B8AAB) |
| DF-COLORS-RANDOM-1440 | PASS | PASS | surprise harmony keeps locked accent #E0A23C |
| DF-COLORS-SLIDER-1440 | PASS | PASS | hue slider changes accent #E0A23C -> #3C8EE0 |
| DF-COLORS-SWAP-1440 | PASS | PASS | swap accent<->support keeps both colours (#3C8EE0/#A8ADBD -> #A8ADBD/#3C8EE0) / 375: swap accent<->support keeps both colours (#3C8EE0/#A8ABBD -> #A8ABBD/#3C8EE0) |
| DF-COLORS-DESCRIBE-1440 | PASS | PASS | described words give a full scheme (ground #FAF8F2, accent #0E7490) |
| DF-COLORS-EXTRACT-1440 | PASS | PASS | extract uses recorded real image pixels and says so |
| DF-COLORS-SEARCH-1440 | PASS | PASS | palette repository search returned 11 full schemes and applied one |
| DF-COLORS-CONTRAST-FAIL-1440 | PASS | PASS | failing accent is named in plain words; repair offered (true) |
| DF-COLORS-REPAIR-1440 | PASS | PASS | repair changes ink to #8C8C8A and keeps locks |
| DF-COLORS-TEMPLATE-1440 | PASS | PASS | saved template picked again restores accent #B5532C -> #E0A23C |
| DF-COLORS-TEMPLATE-LIFECYCLE-1440 | PASS | PASS | template rename, duplicate and delete work (rows 2 -> 1) |
| DF-CUSTOMIZE-MIX-1440 | PASS | PASS | layout picked and locked (true), mix kept a layout pick |
| DF-IMAGERY-1440 | PASS | PASS | imagery: 12/12 real licensed images; chosen image shows in preview |
| DF-CATEGORY-VISUALS-1440 | PASS | PASS | real visual specimens: typography=12, layout=12, components=12, effects=12, material=12 |
| DF-MATERIAL-1440 | PASS | PASS | material choice changes the preview texture (paper-grain.png) |
| DF-CUSTOMIZE-CUSTOM-1440 | PASS | PASS | custom category value kept and shown, not replaced by a preset |
| DF-PROTOTYPE-STATES-1440 | PASS | PASS | empty, loading, error and success states render in the same preview |
| DF-PROTOTYPE-COMPARE-1440 | PASS | PASS | before/after shows 2 panels on the same content |
| DF-PROTOTYPE-MARKERS-1440 | PASS | PASS | changed markers name: Changed from the starting look: colors, motion, imagery, material, saved template. |
| DF-PROTOTYPE-PHONE-1440 | PASS | PASS | phone shape is 250px wide inside the preview / 375: phone shape is 275px wide inside the preview |
| DF-FLOW-PLAN-1440 | PASS | PASS | Use this look keeps selections and reaches the plan |
| DF-FLOW-BUILD-1440 | PASS | PASS | providers (4) before folder; folder "C:\Users\demo\Projects\galaxy-music"; build start "Build with OpenCode in galaxy-music" (live run not exercised here; graph nodes and provenance appear on the real build progress screen, checked by lane-e-verifier E-10) |
| DF-LIBRARY-CLEAN-1440 | PASS | PASS | Exact numbers drawer=true; dot separators in palettes panel=0; count text="100 shown"; internal words=none |
| DF-LIBRARY-PALETTE-1440 | PASS | PASS | old palettes link lands on the library's own Palettes tab=palettes; palettes tab=true; shared flow selector absent in library=true; palette maker=true; saved schemes block wired=true |
| DF-LIBRARY-ALIAS-1440 | PASS | PASS | old colors alias opens Palettes tab instead of a dead link (palettes) |
| DF-SCREEN-HASHES-1440 | PASS | PASS | 35 screenshots, 35 distinct hashes / 375: 37 screenshots, 37 distinct hashes |
| DF-TIME-1440 | PASS | PASS | beginner walk took 60s (limit 300s) / 375: beginner walk took 84s (limit 300s) |
| DF-ERRORS-1440 | PASS | PASS | console and page errors: none |
| GATE6-PIXELS | n/a | n/a | rendered pixels in the live preview: Calm evenings ink-ground 9.14:1; Evening mix on-accent 8.45:1; Play on-accent 8.45:1;  accent-ground 5.05:1; Evening Tide ink-surface 13.78:1; Now playing soft-surface 10.38:1; Slow Orbit ink-surface 13.78:1; 03:10 soft-surface 10.38:1; Quiet Signal ink-surface 13.78:1; 04:10 soft-surface 10.38:1 |
| CONTACT-SHEET | n/a | n/a | worlds-1440.png and worlds-375.png show 18 real images with no titles |

Screens: docs/design-flow/screens/design-flow-{1440,375}-<state>.png
Contact sheets: docs/design-flow/contact-sheets/worlds-{1440,375}.png
Pixel contrast: docs/design-flow/pixel-contrast.json
