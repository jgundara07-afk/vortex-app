# Vortex design

File: .vortex/DESIGN.md

Product: Build A Compact Public (working-title)
Style pack: swiss-editorial v1 — swiss-editorial style pack (explicit look intent)

## Aesthetic
Swiss editorial grid. An international typographic grid: white paper, black type, one red signal and strict left alignment. Headlines set tight, columns aligned to a visible grid, and every label does real work.

## Palette tokens
- `--ground: #F6F4EE` — clean white paper ground
- `--surface: #FFFFFF` — content sheets
- `--ink: #101010` — primary text and rules
- `--soft: #454545` — secondary text
- `--red: #D0021B` — signal accent and active section
- `--blue: #1453A8` — links only
- `--line: #D8D5CD` — grid lines and dividers

## Contrast pairs
- ink on ground: 17.30:1 — Body text on white paper; target 7:1 or better.
- ink on surface: 19.03:1 — Body text on sheets; target 7:1 or better.
- soft on surface: 9.59:1 — Secondary text; target 4.5:1 or better.
- red on surface: 5.67:1 — Signal accents and large numerals; target 4.5:1 or better.
- blue on surface: 7.41:1 — Links; target 4.5:1 or better.

## Typography
- Display: Archivo (SIL Open Font License). Headlines and large numerals; weights 700 to 900, tight tracking -0.02em, minimum 32px. Fallback: Helvetica, Arial, sans-serif.
- Body: Inter (SIL Open Font License). Body text at 16px or larger, line height 1.5, left aligned, measure 60 to 70 characters. Fallback: Helvetica, Arial, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Grid indices, section tags and captions at 12px or larger. Fallback: ui-monospace, monospace.

## Layout
- Visible 12-column grid: max-width 1240px, 24px gutter, 48px page margin desktop, 20px phone; everything left aligned.
- Headlines span 8 columns, body 5 to 6; a red rule or index marks the active section.
- No centred text, no decorative frames and no rounded cards; panels are defined by grid lines and whitespace.
- Phone collapses to one column with 16px gaps and keeps 48px targets; tables become stacked key-value rows.

## Rendering and material
- Flat white, black type and 1px grid lines; images align to the grid and get no rounded corners or shadows.
- No gradients, no glass and no background patterns; the grid itself is the visual system.
- Matte white paper, black ink and one red signal block. No texture, no shadow, no gloss.
- Buttons are rectangles with square corners; primary is ink with white text, active is red with white text.

## Effects
- One red signal block or rule per section; no glow, no particles, no illustration unless requested.

## Motion
- Minimal: 120ms underline reveal and 180ms section fade; no slide-ins from off-screen.
- Reduced motion removes the fade and underline reveal; state stays clear through colour and text.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- International Typographic Style posters with strict grids (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the strict grid, flush-left type and red signal; do not copy any poster or designer work. Do not clone: Do not copy any poster layout, typeface artwork or photograph.
- Swiss railway timetables and wayfinding grids (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the timetable alignment and mono numerals; do not copy any timetable or symbol. Do not clone: Do not copy any timetable, pictogram system or logo.
- Museum annual reports with grid-led data tables (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the grid-led table and section indices; do not copy any report. Do not clone: Do not copy any report layout, chart or text.

## Bans
- No purple, no gradients, no glassmorphism, no rounded cards and no drop shadows.
- No centred body copy, no decorative stock photography and no more than two accent colours.
- No justified body text with rivers and no all-caps paragraphs.

## Screenshot checks
- At 1440 and 375 text is flush-left on a visible grid with black rules and at most one red signal block.
- No purple, no rounded cards, no shadows, no glass, no gradients.
- Body text and links meet 4.5:1 or better; the grid collapses to one column at 375 without horizontal scroll.

## Compatibility conflicts
- Explicit ban on red, white or black: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for soft, handmade or dark atmospheric looks: explicit look wins; use handmade, cinematic or dark-calm.
- Playful game intent: swiss-editorial yields to pixel-16bit or bright-playful when the user names that look.

## Eval brief
- swiss-editorial-data-page: Build a compact public data page with a 12-column Swiss editorial grid, bold left-aligned headlines, one red signal and small mono captions.
- Expect: White paper, flush-left Archivo headlines, visible grid rules, one red accent, square buttons, no shadows or rounded cards.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Swiss grid white and red (style pack)
- Colour: Swiss white, black and red
- Type: Archivo + Inter + IBM Plex Mono
- Material: Matte white paper and flat red signal block

## Provenance
- look.swiss-editorial: Swiss editorial grid: 12-column grid, flush-left Archivo headlines, white paper, black rules, one red signal, mono grid indices. [explicit]
- style.pack: Swiss editorial grid: An international typographic grid: white paper, black type, one red signal and strict left alignment. Headlines set ti… [style-pack, swiss-editorial:aesthetic]
- style.tokens: ground #F6F4EE, surface #FFFFFF, ink #101010, soft #454545, red #D0021B, blue #1453A8, line #D8D5CD [style-pack, swiss-editorial:tokens]
- style.contrast: ink on ground 17.30:1; ink on surface 19.03:1; soft on surface 9.59:1; red on surface 5.67:1; blue on surface 7.41:1 [style-pack, swiss-editorial:contrast]
- style.typography: Display: Archivo (SIL Open Font License); Body: Inter (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, swiss-editorial:typography]
- style.layout: Visible 12-column grid: max-width 1240px, 24px gutter, 48px page margin desktop, 20px phone; everything left aligned. Headlines span 8 colum… [style-pack, swiss-editorial:layout]
- style.rendering: Flat white, black type and 1px grid lines; images align to the grid and get no rounded corners or shadows. No gradients, no glass and no bac… [style-pack, swiss-editorial:rendering]
- style.motion: Minimal: 120ms underline reveal and 180ms section fade; no slide-ins from off-screen. Reduced motion removes the fade and underline reveal; … [style-pack, swiss-editorial:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, swiss-editorial:sound]
- style.bans: No purple, no gradients, no glassmorphism, no rounded cards and no drop shadows. No centred body copy, no decorative stock photography and n… [style-pack, swiss-editorial:bans]
