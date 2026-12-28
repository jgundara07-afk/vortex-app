# Slice 2 user simulation evidence

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Fixture: `a calm booking app for a barber shop`. Browser: preview browser (Chromium) driven through a Playwright/CDP session against the live Vite dev server on port 3006, viewport 1440x900 and 375x812. Machine-readable record: `slice2-simulation.json` (36 checks, all pass). Screenshots: `docs/shots/design-library-slice2/` (14 PNGs, recaptured after the verifier repair pass).

Local Playwright Chromium could not launch in this VM because `libglib-2.0.so.0` and other OS libraries are missing and the shell user has no root. The preview browser session was used instead. Its CDP `Emulation.setDeviceMetricsOverride` plus `Page.captureScreenshot` produced exact 1440x900 and 375x812 PNGs; plain `page.screenshot` gave the host window size (720x693), so every saved image uses the CDP clipping path.

## Browser flows checked

1. **Tabs and counts.** 12 tab buttons render: 10 category tabs plus `Material / effects picker` and `Sound / copy / accessibility`. Aesthetics header shows `50 options · showing 1–9`.
2. **Aesthetics search.** Query `pixel` returned 2 options, `Pixel Arcade` and `Retro Computer` (named in its trait: pixel icons), count `2 options · showing 1–2`. Clearing the query restored 50 options.
3. **Brief ranking, 7 briefs.** The brief dropdown showed the expected top direction for all 7 briefs and the top-three line had no banned direction:
   - pixel: Pixel Arcade (3.4) · Retro Computer (2.4) · Neon Arcade (2.2)
   - red-black-beige: Red Black Beige (5.8) · Brutalist Web (1.4) · Swiss Grid (1.4)
   - analog-synth: Analog Synth Hardware (8) · Retro Computer (2.4) · Industrial Safety (1.4)
   - calm-booking: Calm Booking (3.6) · Paper Ledger (2) · Healthcare Clear (1.2)
   - editorial: Editorial Broadsheet (6.2) · Newspaper Print (3.2) · Swiss Grid (2.4)
   - finance: Finance Terminal (3.8) · Dashboard Dense (1.6) · Data Sheet (1.4)
   - children-picture-book: Picture Book Storybook (6.8) · Children's Play (2.2) · Toy Block (1.2)
4. **Filters.** Layouts mood filter narrowed the 30 layout options (6 cards on page 1) to a non-empty subset. Layouts performance filter `low` narrowed 30 options to 24, count `24 options · showing 1–6`, and all visible badges were `low`.
5. **Select, lock, compile.** On Aesthetics, Select on Pixel Arcade gave `1 selected, 0 locked`; Lock gave `1 selected, 1 locked` and disabled the Select button. Clicking the Plan rail step showed the compiled Plan `Look` row `Library: Pixel Arcade (locked)`. Unit/property tests additionally verify the selection reaches `DesignGraph.selected/locked/provenance/librarySelections`, prompt, architecture and design output.
6. **Clear.** A fresh selection of Red Black Beige followed by `Clear selections` returned `0 selected, 0 locked` and removed all selection chips.
7. **Motion preview.** Motion tab opened on stage `motion:slide-up` in state `playing`. `Pause motion` changed state to `paused` and status to the paused final-frame text. `Reduced motion: on` changed state to `reduced`, showed `Reduced motion static equivalent: Card sits 16px lower, fully visible. Card rests in its final slot with no offset.` and computed `animation-name: none` on the stage card. The list showed 6 preview buttons; `Preview motion` on Quick Fade switched the stage to `motion:quick-fade` and state `playing`.
8. **Typography specimens.** First specimen text included `System fonts under OS licence; no bundled font files · Loading 0 KB; system fonts only (no web font download)`, a Display/Body/Label specimen (`data-specimen="display-body-label"`), nearest-neighbor line and computed font stacks. Display heading computed size was 40px (test asserts >= 28px). No web font name is loaded; all stacks are system/OS fonts.
9. **Picker and axes counts.** Picker rendered `Materials 40/40` (6 preview cards) and `Effects 30/30` (6 preview cards), count `70 matches in 2 categories`. Axes rendered `Sound 15/15`, `Copy voices 12/12`, `Accessibility 12/12`, count `39 matches in 3 categories`.
10. **Sound control.** `Play sample` on Soft Click wrote a sound recipe note in the card; `Silent default` button is disabled.
11. **Horizontal overflow.** For all 7 surfaces at 1440 and 375, document `scrollWidth <= innerWidth + 1` (desktop 1425/1440 or 360/375 with scrollbar; no page horizontal overflow).
12. **Look entry.** The Look screen shows `Open design library`, which opens the library screen.

## Repair-pass checks (after first verifier rejection)

- **Aesthetic palettes.** Neon Arcade inner card computed background `rgb(17, 6, 38)` (`#110626`), not beige. Red Black Beige computed `rgb(241, 228, 204)` (`#F1E4CC`).
- **Motion animation identity.** Slide Up computed animation-name `dlSlideUp` with an active transform matrix; Quick Fade computed `dlFade`, transform `none`, `data-motion-property=opacity`; Pause set `animation-name: none`; Card Flip animated `dlCardFlip` and its reduced static frame had `data-static-kind=back-face` with text `Back face / Chair & Comb / Beard trim · 2:30 PM`.
- **Layout previews.** Split Calendar computed `grid-template-areas: "head side" "head main" "action action"`; Single Task Column computed `"head" "side" "main" "action"`; first 6 layout cards had 6 distinct computed area sets (unit test covers all 30 CSS rules).
- **Effect animations.** Glow Pulse sample computed `dlEffectGlowPulse`; Parallax Layer sample computed `dlEffectParallax`.
- **Sound plan.** Bell Chime play note read `Playing sine 1320Hz plus partial 2640Hz for 220ms.` after the note display was fixed to show on the clicked sound card.
- **Archetype content in remaining previews.** Axes and library previews included `Chair & Comb` and `Beard trim` (case-insensitive check after CSS uppercased the brand label).
- **Locked typography compile.** Locked Editorial Georgia made the compiled Plan Look row read `Type Georgia`, `Library Editorial Georgia (locked)`; unit test also checks graph roles and prompt/architecture with the old display font gone.
- **Overflow after repairs.** All 7 surfaces at 1440 (`sw=1425`, `iw=1440`) and all 7 at 375 (`sw=360`, `iw=375`) report no horizontal overflow.

## Screenshot capture notes

- Desktop shots are top-of-page 1440x900 captures.
- Mobile shots are 375x812 captures scrolled to the relevant section heading or stage (so preview cards are visible despite the header/intro/brief block); they are not top-of-page captures.
- No before screenshots exist for Slice 2: the library screen did not exist at the base commit. The look-entry before state is the base-commit screen without the `Open design library` button.

## Not claimed

- No palette controls were tested or built; palettes stay 13 raw / 0 quality-gated for Slice 4.
- No references, components or imagery screens were built.
- No full unselected-option filtering; selected options are applied during compile, unselected options remain in the library but are not emitted as selected picks.
- No audio waveform output was captured; the sound check only confirms the sample control runs and writes its recipe note (headless audio output is not audible in the VM).
