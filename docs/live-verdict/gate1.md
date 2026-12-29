# Synthetic beginner gate 1 (local preview)

Run: 2026-12-29T09:28:24.776Z
Rows: 32, passed: 32, failed: 0

| Row | 1440x900 | 375x812 | Evidence |
| --- | --- | --- | --- |
| G1-01 | PASS | PASS | home one line, one focal action {"emptyLine":"No projects yet. Start a new build and it will show up here.","heroPrimary":1,"hasOldHistory":false,"diskOpen":false} |
| G1-02 | PASS | PASS | home start opens idea entry with one Start action |
| G1-03 | PASS | PASS | accept-all answered 9 visible questions (0 typed for empty, rest prefilled/accepted) |
| G1-04 | PASS | PASS | readback name "Private Galaxy Music Library suggested-accepted" |
| G1-05 | PASS | PASS | look shows three direction previews |
| G1-06 | PASS | PASS | look accept-all leads to plan |
| G1-07 | PASS | PASS | plan beginner view: no score theater, prompt stream first (first control v14-plan-stream-edit) |
| G1-08 | PASS | PASS | plan Pro tweaks collapsed (open=false), Pro numbers hidden for beginner=true |
| G1-09 | PASS | PASS | build start shows 4 provider cards with 1 default choice (start button present: false); real provider run is not exercised here |
| G1-10 | PASS | PASS | iteration before/after with 6 change markers, Keep/Send back/Undo present |
| G1-11 | PASS | PASS | iteration labels local preview and says live provider edit and undo are not proven in this build |
| G1-12 | PASS | PASS | iteration Keep added a history row (rows=2), Undo restored the previous record in the local preview |
| G1-13 | PASS | PASS | aesthetics: 50/50 previews render a real texture background |
| G1-14 | PASS | PASS | materials: 40/40 previews render a real texture background |
| G1-15 | PASS | PASS | paper grain preview shows paper-grain (url("http://127.0.0.1:5173/textures/paper-grain.png")); brushed metal shows brushed-metal |
| G1-16 | PASS | PASS | console and page errors: none |

Screens: docs/live-verdict/gate1/gate1-{1440,375}-{home,idea,question-first,question-skill,readback,look,plan,build,iteration,library-aesthetics,library-materials}.png

Not exercised here (needs Jatin's Windows machine): a real provider build start, a live provider edit turn, and live provider undo.