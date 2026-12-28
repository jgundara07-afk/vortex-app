# Vortex design

File: .vortex/DESIGN.md

Product: Build A Calm Booking (working-title)
Style pack: dark-calm v1 — dark-calm style pack (explicit look intent)

## Aesthetic
Dark calm (Galaxy Night tokens). A quiet deep-night surface with one bright tyrian accent, calm spacing and a single clear next action. This is the Galaxy Night token set as a shipped style pack: near-black ground, warm off-white ink, violet accent.

## Palette tokens
- `--ground: #0B0B10` — deep night ground
- `--surface: #14121F` — panels and cards
- `--raised: #1C1930` — raised controls and hover
- `--ink: #F2F0EA` — primary text
- `--soft: #B7B3C2` — secondary text
- `--accent: #A855F7` — primary accent and focus
- `--line: #2A2738` — borders and dividers

## Contrast pairs
- ink on ground: 17.23:1 — Body text on the night ground; target 7:1 or better.
- ink on surface: 16.22:1 — Body text in panels; target 7:1 or better.
- soft on surface: 9.01:1 — Secondary text; target 4.5:1 or better.
- accent on ground: 4.96:1 — Focus ring and accent labels; target 4.5:1 or better.
- ink on raised: 14.97:1 — Hovered and raised controls.

## Typography
- Display: Space Grotesk (SIL Open Font License). Titles and section heads; weights 500 to 700, minimum 26px. Fallback: system-ui, sans-serif.
- Body: system-ui (System font). Body text at 16px or larger, line height 1.5; never below 16px on phone. Fallback: sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Meta, timestamps and numbers at 12px or larger. Fallback: ui-monospace, monospace.

## Layout
- Calm single surface: max-width 1120px, 24px gutter, 32px page padding on phone; one primary action per screen.
- Panels use radius 8px, a 1px line border and no glow; content breathes with 24px to 32px between groups.
- Side navigation stays quiet: muted labels, a single accent bar on the active item.
- Touch targets at least 44px; controls stack in one column at 375px.

## Rendering and material
- Crisp text and borders, no blur or glow on text; no background starfield or stock space photography by default.
- Optional single accent edge on the focused panel; everything else stays matte.
- Matte charcoal surfaces with one accent edge and 1px line borders; no glassmorphism, no tactile star depth.
- Pressed and selected states change surface value, not size or glow.

## Effects
- One accent per screen, one focus ring, no decorative effect stack.

## Motion
- 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1); no looping background motion.
- Reduced motion removes movement and keeps every state change.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Late-night studio apps with single-accent dark surfaces (software) (style reference record, category software). Traits known: yes. Pack reference: adapt the near-black ground, warm ink and single accent; do not copy any app UI. Do not clone: Do not copy any app screen, logo or icon set.
- Observatory night skies reduced to one violet signal (nature) (style reference record, category nature). Traits known: yes. Pack reference: adapt the dark palette and single bright signal; do not copy any photograph. Do not clone: Do not copy any photograph, star map or artwork.
- Quiet audio player screens with a persistent mini-player (software) (style reference record, category software). Traits known: yes. Pack reference: adapt the calm hierarchy and persistent player bar; do not copy any player. Do not clone: Do not copy any player interface, brand or artwork.

## Bans
- No glassmorphism, no starfield background, no tactile star depth, no purple gradient mesh.
- No purple-on-purple body text, no neon glow on body copy, no generic dashboard card grid.
- No pill-only controls and no decorative labels smaller than 12px.

## Screenshot checks
- At 1440 and 375 the ground is #0B0B10, panels are #14121F and ink is #F2F0EA with a single #A855F7 accent.
- No glass blur, no starfield, no star depth, no gradient mesh, no stock space photo.
- Body text meets 4.5:1 or better on both ground and surface; Space Grotesk headings and mono labels are visible.

## Compatibility conflicts
- Explicit ban on purple, dark backgrounds or night look: explicit ban wins; accent swaps to a safe token and wording is scrubbed.
- Explicit bright/paper look requests: explicit look wins; choose bright-playful or editorial-paper.
- Pixel-16bit intent: pixel-16bit wins; dark-calm never adds pixel art or chiptune.

## Eval brief
- dark-calm-booking-tool: Build a calm booking tool for a small studio in a dark calm night look with one violet accent and quiet panels.
- Expect: Galaxy Night tokens, Space Grotesk headings, IBM Plex Mono labels, one violet accent, matte panels, booking engine and payment boundary intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Dark calm night panels (style pack)
- Colour: Galaxy Night
- Type: Space Grotesk + system-ui + IBM Plex Mono
- Material: Matte panels with one accent edge

## Provenance
- look.dark-calm: Dark calm (Galaxy Night tokens): Galaxy Night tokens, near-black ground, warm off-white ink, single violet accent, calm spacing, matte panel… [explicit]
- style.pack: Dark calm (Galaxy Night tokens): A quiet deep-night surface with one bright tyrian accent, calm spacing and a single clear next action. This… [style-pack, dark-calm:aesthetic]
- style.tokens: ground #0B0B10, surface #14121F, raised #1C1930, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738 [style-pack, dark-calm:tokens]
- style.contrast: ink on ground 17.23:1; ink on surface 16.22:1; soft on surface 9.01:1; accent on ground 4.96:1; ink on raised 14.97:1 [style-pack, dark-calm:contrast]
- style.typography: Display: Space Grotesk (SIL Open Font License); Body: system-ui (System font); Label: IBM Plex Mono (SIL Open Font License) [style-pack, dark-calm:typography]
- style.layout: Calm single surface: max-width 1120px, 24px gutter, 32px page padding on phone; one primary action per screen. Panels use radius 8px, a 1px … [style-pack, dark-calm:layout]
- style.rendering: Crisp text and borders, no blur or glow on text; no background starfield or stock space photography by default. Optional single accent edge … [style-pack, dark-calm:rendering]
- style.motion: 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1); no looping background motion. Reduced motion removes movement and keeps every stat… [style-pack, dark-calm:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, dark-calm:sound]
- style.bans: No glassmorphism, no starfield background, no tactile star depth, no purple gradient mesh. No purple-on-purple body text, no neon glow on bo… [style-pack, dark-calm:bans]
