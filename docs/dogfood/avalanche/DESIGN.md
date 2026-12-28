# Vortex design

File: .vortex/DESIGN.md

Product: Avalanche (explicit)
Style pack: avalanche-ink v1 — avalanche-ink style pack (explicit look intent)

## Aesthetic
Avalanche black ink. Black ink on weathered newsprint with one signal blue, halftone texture and low-resolution graphics reserved for the marketing hero. The product UI stays simple and intuitive with a hard limit of maximum three UI colors, solid blocks and clear boundaries, so campaigns and next actions organize the screen; the goggles mark holds a mountain reflected in the visor.

## Palette tokens
- `--paper: #EDE6D6` — weathered newsprint ground and solid product blocks
- `--ink: #121212` — black ink type, outlines and solid blocks
- `--signal: #1B4D6B` — single signal blue for active state, links and primary actions

## Contrast pairs
- ink on paper: 15.07:1 — Body text and rules on the printed paper ground; target 7:1 or better.
- signal on paper: 7.28:1 — Links, focus and primary action labels on paper; target 4.5:1 or better.
- paper on ink: 15.07:1 — Inverse text on solid ink blocks and primary buttons; target 7:1 or better.
- paper on signal: 7.28:1 — Inverse text on the signal blue block; target 4.5:1 or better.

## Typography
- Display: Archivo (SIL Open Font License). Campaign and block headings at weight 700 to 900, minimum 28px desktop and 24px phone; tight tracking, never body text. Fallback: system-ui, sans-serif.
- Body: Archivo (SIL Open Font License). Body copy at 16px or larger, line height 1.5, maximum measure 68 characters; print-like clarity, no serif body. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Queue positions, dates, status stamps and small labels at 12px or larger; never below 12px. Fallback: ui-monospace, monospace.

## Layout
- Solid-block product grid: campaign board on the left and next-action queue on the right at 1440, with a clear 1px ink boundary between zones and no floating cards.
- Campaigns and next actions organize the screen: each campaign is one solid block with a stamped status strip, its next action and due date shown inside the block.
- On 375 the campaign board stacks above the next-action queue; the primary action becomes a full-width solid ink bar above the safe area and touch targets stay at least 44px.
- Maximum three UI colors hold across every block, border, text, hover and focus state; never introduce a fourth accent, tint or gradient color.

## Rendering and material
- Product UI is flat solid ink blocks on paper with 1px clear boundaries and square corners; save weathered-print grain and low-resolution graphics for the marketing hero only.
- Marketing hero may use black ink, halftone dots, weathered print wear and a genuinely low-resolution snow or summit mark; no photo-real rider portrait.
- Goggles mark: the mountain visor reflection is the one memorable move, drawn as an original economical mark; snow plume and snowflake stay small secondary marks.
- Print texture never sits under small body text; body copy stays on flat paper for contrast and readability.
- Weathered newsprint paper, black printing ink and one signal blue block; texture is most visible on the marketing hero and subtle in the product.
- Halftone dots and ink wear are decorative only; solid blocks stay crisp with hard edges and clear boundaries.

## Effects
- One goggles visor mark per product screen at most; snow plume and snowflake are economical secondary marks and never a decorative pattern stack.
- No shadow glow, no glass, no gradient mesh and no fourth highlight color; state changes use solid block fill plus text or icon.

## Motion
- Visor reflection parallax is the one motion moment: pointer or scroll shifts the mountain reflection by 6px over 420ms with cubic-bezier(0.2, 0.8, 0.2, 1), then settles without bounce; it runs at 60fps and never moves layout.
- Checking off a next action presses it 0.98 for 120ms, stamps it done and moves the next queue item into place over 200ms with no confetti or glow.
- Reduced-motion fallback removes parallax and stamp movement, keeps the final visor state and uses an instant check-off with text confirmation.

## Sound
- No audio by default; if a sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Avalanche vault brand direction (00-INBOX/Avalanche Aesthetic.md, 2026-12-03) (brand reference record; goggles visor mountain, snow plume and snowflake marks, black ink, max three UI colors). Traits known: yes. Pack reference: adapt the goggles visor mountain, economical snow marks, solid blocks and three-color limit; do not copy any image file, logo or existing app layout. Do not clone: Do not copy the vault image files, mark artwork pixel for pixel, or use the banned AI-drawn rider portrait.
- Avalanche Visual Prototype prompt (Freebuff messages/Avalanche Visual Prototype/PROMPT.md) (style reference record; Cosmos snowboard print mood, halftone, low-res graphics, visor motion and three-color tokens). Traits known: yes. Pack reference: adapt black ink, weathered print, halftone wear and the visor reflection motion spec; do not copy any reference site. Do not clone: Do not copy any Cosmos, Refero, Mobbin or Awwwards layout, asset or motion sequence verbatim.
- Avalanche marks in the vault (04-SOURCES/Avalanche Marks) (mark reference record; Goggles-original, Goggles-weathered, Plume-original and Plume-weathered files exist). Traits known: yes. Pack reference: use original SVG marks in that spirit; exact mark paths are not extracted by the compiler and stay an editable design task. Do not clone: Do not copy or embed vault PNG files directly, and do not claim they are original redraws.

## Bans
- Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product.
- No purple, neon, gradient mesh, glassmorphism or soft rounded SaaS cards; no stock or AI-drawn rider portraits.
- No low-resolution graphics or heavy weathered texture inside product data tables and body copy; those stay clean paper and ink.
- No volume-cannon framing, fake urgency, invented metrics or auto-send promise in the visual product copy.

## Screenshot checks
- At 1440 and 375 the product shows exactly three UI colors, solid blocks, clear boundaries and square corners; no fourth accent, gradient or glass.
- Campaigns and next actions organize the screen: the campaign blocks and next-action queue are the first readable structure, with one goggles mark at most.
- Text on paper, ink and signal blocks meets 4.5:1 or better; body text scales to 150 percent at 375 and the visor parallax respects reduced motion.

## Compatibility conflicts
- Explicit request for a fourth colour or custom palette with more than three hexes: the Avalanche three-color limit holds and style-obedience fails until the extra colour is removed.
- Dark-mode-only explicit request: explicit look wins; choose dark-calm or cinematic instead of Avalanche ink.
- Request for photo-real rider art or stock portraits: the original goggles, plume and snowflake marks hold; never substitute an AI-drawn rider portrait.

## Eval brief
- avalanche-outreach-prototype: Build the Avalanche visual prototype: a marketing hero with a black-ink weathered print feel and a product UI with a campaign board and next-action queue.
- Expect: Black ink on paper, maximum three UI colors, solid blocks, Archivo and IBM Plex Mono, goggles visor mark, campaign board and next-action queue organized on one screen.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Avalanche black ink (style pack)
- Colour: Avalanche ink, paper and signal blue
- Type: Archivo + IBM Plex Mono
- Material: Weathered newsprint, black ink and solid blocks

## Provenance
- look.avalanche-ink: Avalanche black ink: black ink, weathered newsprint, maximum three UI colors, solid blocks and clear boundaries, halftone print texture, gog… [explicit]
- style.pack: Avalanche black ink: Black ink on weathered newsprint with one signal blue, halftone texture and low-resolution graphics reserved for the ma… [style-pack, avalanche-ink:aesthetic]
- style.tokens: paper #EDE6D6, ink #121212, signal #1B4D6B [style-pack, avalanche-ink:tokens]
- style.contrast: ink on paper 15.07:1; signal on paper 7.28:1; paper on ink 15.07:1; paper on signal 7.28:1 [style-pack, avalanche-ink:contrast]
- style.typography: Display: Archivo (SIL Open Font License); Body: Archivo (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, avalanche-ink:typography]
- style.layout: Solid-block product grid: campaign board on the left and next-action queue on the right at 1440, with a clear 1px ink boundary between zones… [style-pack, avalanche-ink:layout]
- style.rendering: Product UI is flat solid ink blocks on paper with 1px clear boundaries and square corners; save weathered-print grain and low-resolution gra… [style-pack, avalanche-ink:rendering]
- style.motion: Visor reflection parallax is the one motion moment: pointer or scroll shifts the mountain reflection by 6px over 420ms with cubic-bezier(0.2… [style-pack, avalanche-ink:motion]
- style.sound: No audio by default; if a sound is added later it starts only after a user action, with mute first-class. [style-pack, avalanche-ink:sound]
- style.bans: Hard limit: maximum three UI colors. A fourth hex or accent color fails style-obedience and must not ship in the product. No purple, neon, g… [style-pack, avalanche-ink:bans]
