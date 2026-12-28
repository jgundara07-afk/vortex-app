# Vortex design

File: .vortex/DESIGN.md

Product: Build A Small Ceramics (working-title)
Style pack: handmade v1 — handmade style pack (explicit look intent)

## Aesthetic
Handmade craft paper. Warm craft paper, clay-red ink and slightly imperfect edges: an honest workshop table with serif display and soft pencil notes. Tactile without kitsch, with measured spacing and readable body text.

## Palette tokens
- `--ground: #F2E6D2` — craft paper ground
- `--surface: #FBF3E3` — cut paper cards
- `--ink: #34261B` — warm dark brown text
- `--soft: #5C4938` — pencil notes and secondary text
- `--clay: #A84F2C` — clay accent and primary action
- `--teal: #336B5E` — secondary accent and success
- `--line: #D8C3A5` — cut and torn edges

## Contrast pairs
- ink on ground: 11.83:1 — Body text on craft paper; target 7:1 or better.
- ink on surface: 13.22:1 — Body text on cut paper cards; target 7:1 or better.
- soft on surface: 7.72:1 — Secondary notes; target 4.5:1 or better.
- clay on surface: 4.98:1 — Accent labels and primary action; target 4.5:1 or better.
- ink on ground: 11.83:1 — Display and rules.

## Typography
- Display: Fraunces (SIL Open Font License). Workshop titles and item names; weights 600 to 700, soft-serif optical size, minimum 28px. Fallback: Georgia, 'Times New Roman', serif.
- Body: Nunito (SIL Open Font License). Body copy at 16px or larger, line height 1.55, weight 500. Fallback: 'Segoe UI', system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Batch numbers, prices and dates at 12px or larger; looks like a typed tag. Fallback: ui-monospace, monospace.

## Layout
- Workshop table layout: max-width 1120px, 16 to 24px gaps, cards on a 4px or 8px spacing scale with slight 1deg alternating tilt on tags only.
- Cards look like cut paper with 2px line borders and a short hard offset shadow; never more than one torn-edge element per screen.
- One clay primary action per screen; secondary actions are plain ink text with an underline.
- Phone stacks cards in one column with 20px margins and keeps tags level for readability.

## Rendering and material
- Warm paper grain at 3 percent on the ground only; CSS borders slightly uneven via 2px line and offset shadow, not blur.
- No photo collage or sticker spam; illustrations are single-colour line drawings if used.
- Uncoated craft paper, clay-red ink, a teal stamp and masking-tape tags. Depth is a 3px hard offset, never a soft blur.
- Pressed buttons sink 1px and lose the offset.

## Effects
- One torn-paper divider and one teal stamp at most per screen; paper grain and hard offset shadows are the only texture.

## Motion
- Gentle 180 to 260ms fades and 4px settles; a tag can rotate 1deg on hover and settle back.
- Reduced motion removes tilt and settle while keeping state changes.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Ceramic studio order tags and kraft-paper labels (material) (style reference record, category material). Traits known: yes. Pack reference: adapt the tag shape, typed labels and clay ink; do not copy any studio brand. Do not clone: Do not copy any studio logo, tag design or photograph.
- Risograph zine spreads with one warm ink (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the warm paper and single clay accent; do not copy any zine. Do not clone: Do not copy any zine layout, illustration or text.
- Artisan workshop price cards with hard offset shadows (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the cut-paper card and offset edge; do not copy any card. Do not clone: Do not copy any shop sign, illustration or logo.

## Bans
- No glossy plastic, no glassmorphism, no neon and no purple.
- No fake handwriting fonts for body copy, no scribble overload and no stock craft photos.
- No drop shadows with blur above 2px and no more than three rotated elements per screen.

## Screenshot checks
- At 1440 and 375 the screen is warm craft paper with cut-paper cards, clay accent and typed tags.
- No glossy plastic, no glass, no neon or purple, no blurred heavy shadows.
- Body text meets 4.5:1 or better and tilted elements never reduce legibility at 375.

## Compatibility conflicts
- Explicit ban on brown, beige, clay or warm colours: explicit ban wins; tokens swap and wording is scrubbed.
- Requests for precise tech, finance or brutalist looks: explicit look wins; use analog-hardware, minimal-utility or brutalist.
- Payment screens: keep the craft frame but never make payment status look like a hand-written receipt; use plain status text with icon.

## Eval brief
- handmade-ceramics-shop: Build a small ceramics shop with product cards and pick-up orders in a warm handmade craft-paper look with clay-red accents.
- Expect: Craft paper ground, cut-paper cards, clay accent, Fraunces display, typed mono tags, readable body, generic-web-app label intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Craft paper and clay (style pack)
- Colour: Craft paper and clay
- Type: Fraunces + Nunito + IBM Plex Mono
- Material: Craft paper, clay ink and tape tags

## Provenance
- look.handmade: Handmade craft paper: craft paper ground, clay red accent, cut-paper cards, hard offset shadows, Fraunces display, typed mono tags. [explicit]
- style.pack: Handmade craft paper: Warm craft paper, clay-red ink and slightly imperfect edges: an honest workshop table with serif display and soft penc… [style-pack, handmade:aesthetic]
- style.tokens: ground #F2E6D2, surface #FBF3E3, ink #34261B, soft #5C4938, clay #A84F2C, teal #336B5E, line #D8C3A5 [style-pack, handmade:tokens]
- style.contrast: ink on ground 11.83:1; ink on surface 13.22:1; soft on surface 7.72:1; clay on surface 4.98:1; ink on ground 11.83:1 [style-pack, handmade:contrast]
- style.typography: Display: Fraunces (SIL Open Font License); Body: Nunito (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, handmade:typography]
- style.layout: Workshop table layout: max-width 1120px, 16 to 24px gaps, cards on a 4px or 8px spacing scale with slight 1deg alternating tilt on tags only… [style-pack, handmade:layout]
- style.rendering: Warm paper grain at 3 percent on the ground only; CSS borders slightly uneven via 2px line and offset shadow, not blur. No photo collage or … [style-pack, handmade:rendering]
- style.motion: Gentle 180 to 260ms fades and 4px settles; a tag can rotate 1deg on hover and settle back. Reduced motion removes tilt and settle while keep… [style-pack, handmade:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, handmade:sound]
- style.bans: No glossy plastic, no glassmorphism, no neon and no purple. No fake handwriting fonts for body copy, no scribble overload and no stock craft… [style-pack, handmade:bans]
