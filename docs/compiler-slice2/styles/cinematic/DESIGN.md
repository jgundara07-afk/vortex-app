# Vortex design

File: .vortex/DESIGN.md

Product: Build A Landing Page (working-title)
Style pack: cinematic v1 — cinematic style pack (explicit look intent)

## Aesthetic
Cinematic widescreen. A dark screening room with warm gold light: near-black frame, generous letterboxed media, one gold title and muted cream text. Calm and atmospheric, built for stories, reels and moments worth pausing.

## Palette tokens
- `--ground: #090A0C` — screening room black
- `--surface: #15171C` — frame panels and credits
- `--ink: #F5F0E4` — warm cream text
- `--soft: #BDB6A6` — secondary text and captions
- `--gold: #D9B36C` — title accent and primary action
- `--red: #B23A2E` — rare dramatic accent only
- `--line: #2B2E35` — subtle set borders

## Contrast pairs
- ink on ground: 17.42:1 — Body text on the black frame; target 7:1 or better.
- ink on surface: 15.77:1 — Body text on panels; target 7:1 or better.
- soft on surface: 8.88:1 — Captions and credits; target 4.5:1 or better.
- gold on ground: 10.01:1 — Titles accents and primary labels; target 4.5:1 or better.
- ink on red: 5.22:1 — Large text on rare red blocks only.

## Typography
- Display: Instrument Sans (SIL Open Font License). Titles and chapter cards; weight 600, wide tracking 0.02em, minimum 32px. Fallback: system-ui, sans-serif.
- Body: Inter (SIL Open Font License). Synopsis and body at 16px or larger, line height 1.55, measure 58 characters. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Timestamps, reel numbers and credits at 12px or larger. Fallback: ui-monospace, monospace.

## Layout
- Letterboxed stage: media sits in a 16:9 or 2.39:1 frame with black bars; max-width 1280px and 32px side margins.
- Title card and one primary action sit below the frame; no controls float over faces or key media.
- Credits and metadata use a quiet two-column block on desktop and stack on phone.
- Phone uses a 16:9 frame, keeps captions at 16px and puts controls in a bottom bar with 48px targets.

## Rendering and material
- Flat black frame, 1px subtle borders and a soft vignette only on media edges; no heavy glow, no glass panels.
- Images get a consistent warm grade frame; no unrequested colour filters on user photos beyond a subtle border.
- Matte black velvet surfaces, warm gold foil titles and subtle film grain at 2 percent on media only.
- Buttons are quiet outlines with a gold primary; no shiny chrome or gradient fills.

## Effects
- One gold title accent, optional 2 percent grain on media and a hard letterbox. No particles, no lens flares.

## Motion
- Slow confident reveals: 300 to 450ms cubic-bezier(.2,.8,.2,1); title fades in, media crossfades 300ms.
- Reduced motion removes crossfades and reveals; content appears immediately.

## Sound
- Optional low ambient tone or reel click, off by default, starts after user action, mute first-class.
- Never autoplay sound or use it as the only feedback.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Film noir title cards with wide letterbox framing (film) (style reference record, category film). Traits known: yes. Pack reference: adapt the high-contrast frame and restrained title card; do not copy any film frame or title. Do not clone: Do not copy any film still, title design, logo or poster.
- Widescreen cinema colour scripts in deep black and warm gold (film) (style reference record, category film). Traits known: yes. Pack reference: adapt the black, cream and gold grade; do not copy any film. Do not clone: Do not copy any frame, artwork or screenplay.
- Dark screening rooms and velvet curtains (architecture) (style reference record, category architecture). Traits known: yes. Pack reference: adapt the dark matte surround and focused light; do not copy any venue photograph. Do not clone: Do not copy any photograph or interior design.

## Bans
- No glassmorphism, no neon purple, no glossy gradients and no shiny chrome.
- No gold body text on black; gold is for titles, accents and primary labels only.
- No floating controls over media, no stock popcorn icons and no auto-playing video with sound.

## Screenshot checks
- At 1440 and 375 the frame is near-black with a letterboxed media stage, one gold accent and cream body text.
- No glass, no neon purple, no chrome gradients, no controls over faces.
- Body text is ink or soft and meets 4.5:1 or better; accent gold is not body copy, and 375 controls sit in a bottom bar at 48px.

## Compatibility conflicts
- Explicit ban on black, gold or dark look: explicit ban wins; tokens swap and wording is scrubbed.
- Bright playful or editorial paper requests: explicit look wins; use the named pack.
- Learning game or children’s content: cinematic darkness yields; use bright-playful or pixel-16bit unless explicitly requested.

## Eval brief
- cinematic-film-night: Build a landing page for a neighbourhood film night with a widescreen schedule and poster frame in a cinematic black and warm gold look.
- Expect: Near-black frame, letterboxed media stage, gold accent, Instrument Sans titles, no glass or neon, generic-web-app label intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Screening room black and gold (style pack)
- Colour: Screening room black and gold
- Type: Instrument Sans + Inter + IBM Plex Mono
- Material: Matte black frame with warm gold foil titles

## Provenance
- look.cinematic: Cinematic widescreen: near-black frame, letterboxed media stage, warm gold accent, Instrument Sans titles, mono credits, subtle grain on med… [explicit]
- style.pack: Cinematic widescreen: A dark screening room with warm gold light: near-black frame, generous letterboxed media, one gold title and muted cre… [style-pack, cinematic:aesthetic]
- style.tokens: ground #090A0C, surface #15171C, ink #F5F0E4, soft #BDB6A6, gold #D9B36C, red #B23A2E, line #2B2E35 [style-pack, cinematic:tokens]
- style.contrast: ink on ground 17.42:1; ink on surface 15.77:1; soft on surface 8.88:1; gold on ground 10.01:1; ink on red 5.22:1 [style-pack, cinematic:contrast]
- style.typography: Display: Instrument Sans (SIL Open Font License); Body: Inter (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, cinematic:typography]
- style.layout: Letterboxed stage: media sits in a 16:9 or 2.39:1 frame with black bars; max-width 1280px and 32px side margins. Title card and one primary … [style-pack, cinematic:layout]
- style.rendering: Flat black frame, 1px subtle borders and a soft vignette only on media edges; no heavy glow, no glass panels. Images get a consistent warm g… [style-pack, cinematic:rendering]
- style.motion: Slow confident reveals: 300 to 450ms cubic-bezier(.2,.8,.2,1); title fades in, media crossfades 300ms. Reduced motion removes crossfades and… [style-pack, cinematic:motion]
- style.sound: Optional low ambient tone or reel click, off by default, starts after user action, mute first-class. Never autoplay sound or use it as the o… [style-pack, cinematic:sound]
- style.bans: No glassmorphism, no neon purple, no glossy gradients and no shiny chrome. No gold body text on black; gold is for titles, accents and prima… [style-pack, cinematic:bans]
