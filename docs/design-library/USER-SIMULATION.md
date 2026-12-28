# Slice 1 user simulation evidence

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Browser: Playwright against the live Vite dev server through the preview URL, viewport 1440x900 and 375x812. Starting state: `?screen=question&idea=a private galaxy music library&demo=1` (demo answers prefill fields; no test hooks change the UI flow).

## Flow A: skip name, dump specifics with a conflict, revert, rename explicitly

1. Next through Q3..Q7 until Q9.
   - Q9 text: `What would you like the name to be?`
   - Progress: `Question 9 of 10`.
   - Suggestions: `Private Galaxy Music Library (recommended)`, `Private Galaxy Music`, `Galaxy Music Library`.
   - Skip control: `Skip name`.
2. Click Next with an empty name (skip path).
   - Q10 text: `Anything else specific to add?`, progress `Question 10 of 10`.
   - Next label: `See readback`.
3. Enter: `Windows desktop first. Local files only for v1. Add a login wall and ads. Must import FLAC and MP3. No filler.`
   - Preview read: 5 typed items, 1 parked assumption, 1 conflict after the duplicate-row repair.
   - No raw dump echo in the preview.
4. Click `See readback`.
   - Name readback: `Private Galaxy Music Library working title`, provenance attribute `skipped`, slug `private-galaxy-music-library`.
   - Detail: working title because the name question was skipped.
   - Specifics summary: 5 typed items, 1 parked assumption, 1 conflict; raw dump not echoed; conflict diff has a `Revert this specific line` button.
   - No question appears after specifics.
5. Click the conflict revert button.
   - Conflicts: 1 to 0.
   - Typed items: 5 to 4.
   - Parked assumptions: 1 to 0.
   - Raw dump still not echoed.
6. Type `Vaultwave` in the readback name field.
   - Name readback: `Vaultwave explicit`, provenance attribute `explicit`.
   - Detail: name reaches prompt title, title screen text, share title and folder slug `vaultwave`.
   - Slug: `vaultwave`.

## Flow B: accept a suggestion

1. Reload and Next to Q9.
2. Click `Private Galaxy Music Library (recommended)`.
   - Lands on Q10 `Anything else specific to add?` (`Question 10 of 10`, next label `See readback`).
3. Click `See readback`.
   - Name readback: `Private Galaxy Music Library suggested-accepted`, provenance attribute `suggested-accepted`, slug `private-galaxy-music-library`.

## Flow D: live locked-palette conflict

1. Open `?screen=question&idea=a bright paper-and-ink barber booking app&demo=1` (default palette `paper-ink`).
2. Next to Q9, click `Skip name`, then enter `Use a purple gradient hero. Add a settings screen.`
   - Preview: `Specifics dump preview: 2 typed items, 1 parked assumption, 1 conflict. Raw text is not echoed in the prompt.`
   - Conflict diff: `Locked Palette: Paper and Ink versus “Use a purple gradient hero”. Locked Palette (Paper and Ink) stays. The incoming specific item is parked, not added.`
   - Parked item: `Use a purple gradient hero` with the same locked-palette resolution.
3. Click `See readback`.
   - Summary: `Transformed into 2 typed items and 1 parked assumption; 1 conflict. Raw dump is not echoed in the prompt.`
   - One conflict diff with `Revert this specific line` appears in the readback.

This confirms both conflict sources work in the live UI: earlier bans and locked palette picks.

## Flow C: click Skip name button

1. Reload and Next to Q9.
2. Click `Skip name`.
   - Lands on Q10 (`Question 10 of 10`, next label `See readback`).
3. Click `See readback`.
   - Name readback: `Private Galaxy Music Library working title`, provenance `skipped`, detail says working title because the name question was skipped.

## Layout observations

- 1440 viewport: document clientWidth = scrollWidth (1440 on name, 1425 with scrollbar on other surfaces).
- 375 viewport: document clientWidth = scrollWidth (375 on name, 360 with scrollbar on other surfaces).
- No page horizontal overflow on any captured surface.
- Visual review found the duplicate conflict row; the duplicate was collapsed and all affected screenshots were recaptured.
