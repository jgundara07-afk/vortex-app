# Vortex design

File: .vortex/DESIGN.md

Product: Build A Calm Booking (working-title)
Style pack: minimal-utility v1 — minimal-utility style pack (explicit look intent)

## Aesthetic
Minimal utility. Soft Scandinavian calm: an off-white canvas, quiet grey-green ink, one forest accent and precise spacing. Every element earns its place, and nothing decorative competes with the task.

## Palette tokens
- `--ground: #F5F6F3` — soft off-white ground
- `--surface: #FFFFFF` — cards and sheets
- `--ink: #1C2320` — primary text
- `--soft: #55605B` — secondary text
- `--accent: #2F6F5E` — primary accent and focus
- `--sand: #EDE7DB` — subtle warm highlight
- `--line: #DCE1DD` — borders and dividers

## Contrast pairs
- ink on ground: 14.77:1 — Body text on the off-white ground; target 7:1 or better.
- ink on surface: 16.02:1 — Body text on white sheets; target 7:1 or better.
- soft on surface: 6.54:1 — Secondary text; target 4.5:1 or better.
- accent on surface: 5.91:1 — Primary action and focus; target 4.5:1 or better.
- ink on sand: 13.01:1 — Text on warm highlight rows.

## Typography
- Display: Instrument Sans (SIL Open Font License). Page titles and section heads; weight 600, minimum 26px, tight tracking -0.01em. Fallback: system-ui, sans-serif.
- Body: Inter (SIL Open Font License). Body text at 16px or larger, line height 1.5, measure 65 characters. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Small metadata and shortcuts at 12px or larger; never decorative uppercase runs. Fallback: ui-monospace, monospace.

## Layout
- Quiet single column or two-column utility layout: max-width 1120px, 24px gutter, 40px section spacing.
- Cards use radius 10px, 1px line border and no shadow; one primary action per screen, secondary actions are plain text.
- Lists are airy rows with 12px vertical padding and a right-aligned action or status.
- Phone stacks cleanly with 20px margins, 16px body text and 48px targets.

## Rendering and material
- Flat surfaces, hairline borders and crisp text; no gradients, no glass, no shadows beyond one 1px inset on inputs.
- Icons are one 24px line family with 1.5px stroke.
- Matte paper and soft-touch white panels; one warm sand highlight and one forest accent.
- Selected states use a sand fill plus an accent left bar, not glow.

## Effects
- One forest accent and one sand highlight per screen; no glow, no texture on panels.

## Motion
- 150 to 220ms fades and 4px slides; no decorative loops.
- Reduced motion removes the slide and keeps an instant state change.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Scandinavian public-service forms and wayfinding (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the quiet hierarchy and clear spacing; do not copy any form or sign. Do not clone: Do not copy any agency form, sign system or logo.
- Japanese stationery planner layouts (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the airy rows and small mono notes; do not copy any planner. Do not clone: Do not copy any planner page, illustration or brand.
- Calm utility apps with borderless white sheets (software) (style reference record, category software). Traits known: yes. Pack reference: adapt the off-white canvas and single green action; do not copy any app. Do not clone: Do not copy any app screen or icon set.

## Bans
- No gradient buttons, no glassmorphism, no card shadow stacks and no purple.
- No decorative illustrations, no stock photos of people and no emoji as interface icons.
- No more than two font families visible on one screen.

## Screenshot checks
- At 1440 and 375 the canvas is off-white with white sheets, hairline borders and one forest green action.
- No gradients, no glass, no shadow stacks, no decorative illustration.
- Body text and the accent action both meet 4.5:1 or better; rows remain aligned at 375.

## Compatibility conflicts
- Explicit ban on green, white or grey: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for loud, brutalist, cinematic or playful looks: explicit look wins; use the named pack.
- Dense finance or data dashboards: utility layout holds, but raise density and keep mono numerals; do not add decorative visuals.

## Eval brief
- minimal-utility-booking-tool: Build a calm booking tool for a small clinic in a minimal utility look with white sheets and one forest green action.
- Expect: Off-white ground, white hairline cards, forest accent, Instrument Sans headings, sparse screen with one primary action, booking rules intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Quiet utility sheets (style pack)
- Colour: Calm utility paper and forest
- Type: Instrument Sans + Inter + IBM Plex Mono
- Material: Matte white sheets and sand highlight rows

## Provenance
- look.minimal-utility: Minimal utility: off-white canvas, white sheets with hairline borders, forest green action, Instrument Sans headings, airy list rows, sand h… [explicit]
- style.pack: Minimal utility: Soft Scandinavian calm: an off-white canvas, quiet grey-green ink, one forest accent and precise spacing. Every element ear… [style-pack, minimal-utility:aesthetic]
- style.tokens: ground #F5F6F3, surface #FFFFFF, ink #1C2320, soft #55605B, accent #2F6F5E, sand #EDE7DB, line #DCE1DD [style-pack, minimal-utility:tokens]
- style.contrast: ink on ground 14.77:1; ink on surface 16.02:1; soft on surface 6.54:1; accent on surface 5.91:1; ink on sand 13.01:1 [style-pack, minimal-utility:contrast]
- style.typography: Display: Instrument Sans (SIL Open Font License); Body: Inter (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, minimal-utility:typography]
- style.layout: Quiet single column or two-column utility layout: max-width 1120px, 24px gutter, 40px section spacing. Cards use radius 10px, 1px line borde… [style-pack, minimal-utility:layout]
- style.rendering: Flat surfaces, hairline borders and crisp text; no gradients, no glass, no shadows beyond one 1px inset on inputs. Icons are one 24px line f… [style-pack, minimal-utility:rendering]
- style.motion: 150 to 220ms fades and 4px slides; no decorative loops. Reduced motion removes the slide and keeps an instant state change. [style-pack, minimal-utility:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, minimal-utility:sound]
- style.bans: No gradient buttons, no glassmorphism, no card shadow stacks and no purple. No decorative illustrations, no stock photos of people and no em… [style-pack, minimal-utility:bans]
