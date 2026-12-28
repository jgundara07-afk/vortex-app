# Vortex design

File: .vortex/DESIGN.md

Product: Build A Landing Page (working-title)
Style pack: brutalist v1 — brutalist style pack (explicit look intent)

## Aesthetic
Brutalist poster. Raw structure exposed: heavy black rules, oversized sans display, concrete-grey ground and one screaming signal orange. Layout is a poster first and an interface second, yet every control remains plain and usable.

## Palette tokens
- `--ground: #EDE9DF` — concrete paper ground
- `--surface: #FAF7EF` — raw panels
- `--ink: #0E0E0E` — rules, display and body text
- `--soft: #333333` — secondary text
- `--signal: #FF3B00` — primary accent and warning-strong action
- `--blue: #1F3CFF` — links only
- `--line: #3A3A3A` — secondary structural rules and seams

## Contrast pairs
- ink on ground: 15.92:1 — Body text on concrete ground; target 7:1 or better.
- ink on surface: 18.03:1 — Body text on panels; target 7:1 or better.
- soft on surface: 11.80:1 — Secondary text; target 4.5:1 or better.
- signal on surface: 3.34:1 — Large display numbers and rules only; below 4.5:1 for body.
- blue on surface: 6.23:1 — Links; target 4.5:1 or better.

## Typography
- Display: Archivo Black (SIL Open Font License). Poster headlines, section numbers and oversized labels; minimum 36px desktop, 28px phone; never body text. Fallback: Impact, system-ui, sans-serif.
- Body: Archivo (SIL Open Font License). Body copy at 16px or larger, line height 1.45, strong left alignment. Fallback: system-ui, sans-serif.
- Label: JetBrains Mono (SIL Open Font License). Index numbers, timestamps and metadata at 12px or larger; uppercase. Fallback: ui-monospace, monospace.

## Layout
- Visible grid: 12 columns, 0 to 8px gutter, max-width 1280px, heavy 2px to 4px black rules separating regions.
- Headlines may run large and wrap hard at the grid edge; nothing floats over content and nothing is centred.
- Buttons are square with 2px black borders and 0px radius; primary action is signal on ink or ink on signal, one per screen.
- Phone layout keeps the heavy rules, stacks regions and keeps 48px targets; no horizontal scroll.

## Rendering and material
- Flat fills, hard rules and 1:1 flat surfaces; no shadows, no gradients, no rounded corners and no blur.
- Images are grayscale or duotone ink and signal with a hard border.
- Raw newsprint and concrete paper, black ink and sticker-flat orange. Texture is a faint 3 percent grain only.
- Overlaps are deliberate and aligned to the grid; no accidental clipping of interactive controls.

## Effects
- One signal orange block per screen at most; one oversized index number; no glow, no particles.

## Motion
- Almost none: 100ms instant show or hide and a 2px hard offset on press. No easing curves, no spring.
- Reduced motion changes nothing because no motion is required to understand state.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Brutalist architecture posters with exposed grids (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the exposed grid, heavy rules and oversized sans; do not copy any poster. Do not clone: Do not copy any poster layout, artist work, photograph or logo.
- Photocopied punk flyers with hard type blocks (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the raw black rules and square blocks; do not copy any flyer. Do not clone: Do not copy any flyer artwork, band logo or image.
- Concrete brutalist stairwells and structural seams (architecture) (style reference record, category architecture). Traits known: yes. Pack reference: adapt the grey concrete palette and heavy joints; do not copy any building photograph. Do not clone: Do not copy any building photograph or architect work.

## Bans
- No rounded cards, no soft drop shadows, no glassmorphism and no gradients.
- No purple, no pastel washes, no stock photography of people, no centred marketing prose.
- Signal orange is never body text and never used for success or calm states.

## Screenshot checks
- At 1440 and 375 the grid and heavy black rules are visible, headings are oversized and buttons are square.
- No rounded cards, no soft shadows, no glass, no gradients, no purple.
- Body text meets 4.5:1 or better; signal orange is only large or non-text.

## Compatibility conflicts
- Explicit ban on orange, black or grey: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for calm, luxury or soft friendliness: explicit look wins; choose minimal-utility, cinematic or editorial-paper.
- Pixel-16bit game intent: pixel-16bit wins for game art; brutalist applies to posters, tools and content sites only.

## Eval brief
- brutalist-poster-tool: Build a landing page for a local record fair in a brutalist poster look with exposed grid rules, oversized headlines and one signal orange block.
- Expect: Exposed grid, heavy rules, Archivo Black headlines, square buttons, no rounded corners or shadows, generic-web-app label intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Raw concrete poster (style pack)
- Colour: Concrete, black and signal orange
- Type: Archivo Black + Archivo + JetBrains Mono
- Material: Raw newsprint and flat ink blocks

## Provenance
- look.brutalist: Brutalist poster: exposed grid, heavy black rules, oversized Archivo Black, concrete ground, one signal orange block, zero radius. [explicit]
- style.pack: Brutalist poster: Raw structure exposed: heavy black rules, oversized sans display, concrete-grey ground and one screaming signal orange. La… [style-pack, brutalist:aesthetic]
- style.tokens: ground #EDE9DF, surface #FAF7EF, ink #0E0E0E, soft #333333, signal #FF3B00, blue #1F3CFF, line #3A3A3A [style-pack, brutalist:tokens]
- style.contrast: ink on ground 15.92:1; ink on surface 18.03:1; soft on surface 11.80:1; signal on surface 3.34:1; blue on surface 6.23:1 [style-pack, brutalist:contrast]
- style.typography: Display: Archivo Black (SIL Open Font License); Body: Archivo (SIL Open Font License); Label: JetBrains Mono (SIL Open Font License) [style-pack, brutalist:typography]
- style.layout: Visible grid: 12 columns, 0 to 8px gutter, max-width 1280px, heavy 2px to 4px black rules separating regions. Headlines may run large and wr… [style-pack, brutalist:layout]
- style.rendering: Flat fills, hard rules and 1:1 flat surfaces; no shadows, no gradients, no rounded corners and no blur. Images are grayscale or duotone ink … [style-pack, brutalist:rendering]
- style.motion: Almost none: 100ms instant show or hide and a 2px hard offset on press. No easing curves, no spring. Reduced motion changes nothing because … [style-pack, brutalist:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, brutalist:sound]
- style.bans: No rounded cards, no soft drop shadows, no glassmorphism and no gradients. No purple, no pastel washes, no stock photography of people, no c… [style-pack, brutalist:bans]
