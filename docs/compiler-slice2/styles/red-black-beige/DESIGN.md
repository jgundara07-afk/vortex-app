# Vortex design

File: .vortex/DESIGN.md

Product: Build A Private Music (working-title)
Style pack: red-black-beige v1 — red-black-beige style pack (explicit look intent)

## Aesthetic
Red-black-beige reliquary. A museum reliquary on beige paper: one deep red seal, black ink, generous margins and serif display type. Sparse, reverent, object-first; colour is reserved for the one thing worth keeping.

## Palette tokens
- `--beige-ground: #EFE3CE` — page ground and paper field
- `--beige-surface: #F7EFDF` — cards, sleeves and raised paper
- `--ink: #171311` — primary text and rules
- `--soft: #4A3B31` — secondary text and captions
- `--red: #A11B1B` — seal, accent and primary action
- `--red-deep: #6E1111` — pressed and visited red states
- `--line: #C8B69A` — hairline dividers and borders
- `--cream: #FFF7E8` — text on red seals

## Contrast pairs
- ink on beige-ground: 14.55:1 — Body text on the beige page; target 7:1 or better.
- ink on beige-surface: 16.14:1 — Body text on raised paper; target 7:1 or better.
- soft on beige-surface: 9.37:1 — Captions and secondary text; target 4.5:1 or better.
- red on beige-surface: 6.83:1 — Accent labels and links; large text or icon weight below 4.5:1.
- cream on red: 7.34:1 — Primary button and seal label.
- ink on beige-ground: 14.55:1 — Rules and display type.

## Typography
- Display: Fraunces (SIL Open Font License). Titles and object names; weights 600 to 900, minimum 32px desktop, 28px phone; never body text. Fallback: Georgia, 'Times New Roman', serif.
- Body: Inter (SIL Open Font License). Body copy at 16px or larger, line height 1.55, maximum measure 62 characters. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Catalogue numbers, dates and small caps-like labels at 12px or larger; never below 12px. Fallback: ui-monospace, monospace.

## Layout
- Single centred relic column: max-width 1040px, 48px page margin desktop, 20px phone; one object per view with its label directly beneath.
- Catalogue header: small mono index at left, title in serif display, one red seal action at right. Nothing competes with the object.
- Hairline rules separate object, provenance and action; generous whitespace is the main material. No card grid.
- Touch targets at least 44px; on phone the seal action becomes a full-width bottom bar above safe area.

## Rendering and material
- Flat paper with a faint 2 percent fibre noise texture; no gradients, no glass, no drop shadows. Rules are 1px solid line.
- Images and media sit in a plain paper mat with a hairline border; no rounded corners beyond 2px.
- Uncoated beige paper, red sealing wax and black ink. Texture is almost invisible and never sits under small text.
- Seals and stamps have hard edges; pressed states darken to red-deep, never glow.

## Effects
- One red accent per screen and at most one seal mark; no decorative effect stack.
- Hairline rules and one archival stamp are the only ornaments.

## Motion
- Quiet fades and 6px upward settle, 160 to 220ms, cubic-bezier(.2,.8,.2,1). No bounce, no parallax.
- Red seal press scales 0.98 on press and back; reduced motion removes transforms and keeps the final state.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Museum reliquary labels and catalogue cards (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the object-label hierarchy, serif captions and hairline rules; do not copy a museum or collection. Do not clone: Do not copy any museum label, logo, object photograph or catalogue page.
- Antique wax seals and stamped archival paper (material) (style reference record, category material). Traits known: yes. Pack reference: adapt the seal mark and fibre paper feel; do not copy a crest or emblem. Do not clone: Do not copy any historic seal, coat of arms or stamp design.
- Editorial exhibition catalogue spreads with wide margins (layout) (style reference record, category print). Traits known: yes. Pack reference: adapt the generous margin and single-object page; do not copy any specific catalogue. Do not clone: Do not copy any catalogue layout, photograph or text.

## Bans
- No purple, no violet, no neon, no gradient meshes and no glassmorphism.
- No rounded pill buttons, no generic SaaS card grid, no stock illustration people.
- Red is never body text on beige and never a large background wash; it stays a seal or accent.

## Screenshot checks
- At 1440 and 375 the page is beige paper with black serif display, one red seal at most and visible hairline rules.
- No purple, no glass blur, no gradient, no pill buttons, no card grid.
- Body text is ink or soft on beige and measures 4.5:1 or better; 375 layout keeps body at 16px or larger.

## Compatibility conflicts
- Explicit colour ban on red, beige, black or cream: explicit ban wins, the pack token swaps to a neutral safe token and the wording is scrubbed.
- Requests for neon, cyberpunk, high-energy play or dense dashboards: style pack yields to an explicit conflicting look request; use pixel-16bit or bright-playful when the user names that look.
- Booking or commerce domains that ask for a bright transactional palette: domain keeps its functional screens; colour stays reliquary unless the user asks otherwise.

## Eval brief
- red-black-beige-music-reliquary: Build a private music library with the look of a red, black and beige museum reliquary: albums treated as objects, one red seal action, serif display, quiet catalogue labels.
- Expect: Beige paper ground, ink on beige body pairs, one red accent, Fraunces display, IBM Plex Mono labels, no purple or glass, library identity and playback intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Reliquary paper and seal (style pack)
- Colour: Reliquary red, black and beige
- Type: Fraunces + Inter + IBM Plex Mono
- Material: Uncoated beige paper and red wax seals

## Provenance
- look.red-black-beige: Red-black-beige reliquary: beige paper ground, single deep red seal, serif display, mono catalogue labels, wide margins, hairline rules. [explicit]
- style.pack: Red-black-beige reliquary: A museum reliquary on beige paper: one deep red seal, black ink, generous margins and serif display type. Sparse,… [style-pack, red-black-beige:aesthetic]
- style.tokens: beige-ground #EFE3CE, beige-surface #F7EFDF, ink #171311, soft #4A3B31, red #A11B1B, red-deep #6E1111, line #C8B69A, cream #FFF7E8 [style-pack, red-black-beige:tokens]
- style.contrast: ink on beige-ground 14.55:1; ink on beige-surface 16.14:1; soft on beige-surface 9.37:1; red on beige-surface 6.83:1; cream on red 7.34:1; i… [style-pack, red-black-beige:contrast]
- style.typography: Display: Fraunces (SIL Open Font License); Body: Inter (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, red-black-beige:typography]
- style.layout: Single centred relic column: max-width 1040px, 48px page margin desktop, 20px phone; one object per view with its label directly beneath. Ca… [style-pack, red-black-beige:layout]
- style.rendering: Flat paper with a faint 2 percent fibre noise texture; no gradients, no glass, no drop shadows. Rules are 1px solid line. Images and media s… [style-pack, red-black-beige:rendering]
- style.motion: Quiet fades and 6px upward settle, 160 to 220ms, cubic-bezier(.2,.8,.2,1). No bounce, no parallax. Red seal press scales 0.98 on press and b… [style-pack, red-black-beige:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, red-black-beige:sound]
- style.bans: No purple, no violet, no neon, no gradient meshes and no glassmorphism. No rounded pill buttons, no generic SaaS card grid, no stock illustr… [style-pack, red-black-beige:bans]
