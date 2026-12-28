# Vortex design

File: .vortex/DESIGN.md

Product: Galaxy Music Library (explicit)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
Labelled default style with explicit palette and type. Default-clean layout and motion with the brief's own palette input (Custom hex palette (#120E1E, #1B1530, #F4F0FF, #A99BC7, #7B2D8E, #332A52, #241B42, #A855F7, #C9A7EB)) and typography (Inter Variable + IBM Plex Mono). No shipped style pack matched; this is a labelled default, not a claimed style pack match.

## Palette tokens
- `--ground: #120E1E` — ground (custom hex)
- `--surface: #1B1530` — surface (custom hex)
- `--ink: #F4F0FF` — ink (custom hex)
- `--soft: #A99BC7` — soft (custom hex)
- `--accent: #7B2D8E` — accent (custom hex)
- `--line: #332A52` — line (custom hex)
- `--raised: #241B42` — raised (custom hex)
- `--bright: #A855F7` — bright (custom hex)
- `--glow: #C9A7EB` — glow (custom hex)

## Palette provenance
- ground: #120E1E — explicit (custom hex: ground = #120E1E)
- surface: #1B1530 — explicit (custom hex: surface = #1B1530)
- ink: #F4F0FF — explicit (custom hex: ink = #F4F0FF)
- soft: #A99BC7 — explicit (custom hex: soft = #A99BC7)
- accent: #7B2D8E — explicit (custom hex: tyrian = #7B2D8E)
- line: #332A52 — explicit (custom hex: line = #332A52)
- raised: #241B42 — explicit (custom hex: raised = #241B42)
- bright: #A855F7 — explicit (custom hex: bright = #A855F7)
- glow: #C9A7EB — explicit (custom hex: glow = #C9A7EB)

## Contrast pairs
- ink on ground: 16.94:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 15.67:1 — Body text on panels; target 4.5:1 or better.
- soft on surface: 6.85:1 — Secondary text; target 4.5:1 or better.
- accent on ground: 2.36:1 — Accent labels and focus ring; large or icon weight below 4.5:1.

## Typography
- Display: Inter Variable (SIL Open Font License). Headings and screen titles; weight 600 or 700, minimum 26px, tight tracking. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Labels, counts and small meta text at 12px or larger; never body copy. Fallback: ui-monospace, monospace.
- Body: Inter Variable (SIL Open Font License). Body copy at 16px or larger, line height 1.5. Fallback: system-ui, sans-serif.

## Layout
- Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone.
- One primary action per screen. Panels use radius 8px and a 1px line border.
- Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.

## Rendering and material
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.

## Effects
- No decorative effect stack. One accent per screen. Focus ring visible on every control.

## Motion
- 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No raster art required. Any icons use one family and one stroke weight.

## References
- No named references in the answers.

## Bans
- No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy.
- No generic SaaS filler blocks, fake metrics or cards with no job.
- The default style is labelled as a default, never presented as the user say-so look.

## Screenshot checks
- Screenshots at 1440 and 375 show no overlap, no sideways scroll and readable body text.
- Palette hex values in the screenshot match the tokens above.

## Accessibility
- Visible focus ring, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support.

## Design picks resolved by the brief
- Palette: Custom hex palette (#120E1E, #1B1530, #F4F0FF, #A99BC7, #7B2D8E, #332A52, #241B42, #A855F7, #C9A7EB) (see Palette tokens and provenance).
- Type: Inter Variable + IBM Plex Mono (see Typography).
- Layout, material and motion: labelled default-clean rules.

## Provenance
- style.pack: Labelled default style with explicit palette and type: Default-clean layout and motion with the brief's own palette input (Custom hex palett… [default, default-clean:aesthetic]
- style.tokens: ground #120E1E, surface #1B1530, ink #F4F0FF, soft #A99BC7, accent #7B2D8E, line #332A52, raised #241B42, bright #A855F7, glow #C9A7EB [default, default-clean:tokens]
- style.contrast: ink on ground 16.94:1; ink on surface 15.67:1; soft on surface 6.85:1; accent on ground 2.36:1 [default, default-clean:contrast]
- style.typography: Display: Inter Variable (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License); Body: Inter Variable (SIL Open Font License) [default, default-clean:typography]
- style.layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use r… [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Material: solid muted panels with a 1px #2A2738 line an… [default, default-clean:rendering]
- style.motion: 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change. [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
- design.typography: Inter Variable for headings and body, IBM Plex Mono for labels and counts. [explicit]
- design.palette: custom-hex: Custom hex palette (#120E1E, #1B1530, #F4F0FF, #A99BC7, #7B2D8E, #332A52, #241B42, #A855F7, #C9A7EB). ground #120E1E [explicit: … [user-edit]
