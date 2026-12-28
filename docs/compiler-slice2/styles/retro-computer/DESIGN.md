# Vortex design

File: .vortex/DESIGN.md

Product: Build A Small Booking (working-title)
Style pack: retro-computer v1 — retro-computer style pack (explicit look intent)

## Aesthetic
Retro computer desktop. A beige 1990s desktop machine: warm plastic chrome, small crisp mono labels, blue title bars and one green status light. Nostalgic but plain, with real windows, real focus rings and no fake desktop gimmicks.

## Palette tokens
- `--ground: #D5CCB4` — beige desktop ground
- `--surface: #EEE6D0` — window panels and fields
- `--raised: #F7F1E2` — title bars and raised buttons
- `--ink: #1B1914` — primary text and borders
- `--soft: #494434` — secondary text
- `--accent: #1D4FA1` — title bar and primary accent
- `--phosphor: #2E6B3B` — online status and success only
- `--line: #9E947C` — beveled window seams

## Contrast pairs
- ink on ground: 10.98:1 — Body text on the beige desktop; target 7:1 or better.
- ink on surface: 14.10:1 — Body text in windows; target 7:1 or better.
- soft on surface: 7.81:1 — Secondary text; target 4.5:1 or better.
- accent on surface: 6.28:1 — Links and small accents; target 4.5:1 or better.
- ink on raised: 15.58:1 — Title bar text on beige; target 7:1 or better.
- surface on accent: 6.28:1 — Light title text on blue title bars.

## Typography
- Display: Archivo (SIL Open Font License). Window titles and section heads; weight 700, minimum 22px, tight tracking. Fallback: system-ui, sans-serif.
- Body: Inter (SIL Open Font License). Dialog and list body at 16px or larger, line height 1.5. Fallback: system-ui, sans-serif.
- Label: IBM Plex Mono (SIL Open Font License). Menu items, paths, status and numbers at 12px or larger. Fallback: ui-monospace, monospace.

## Layout
- One to three windows on a beige desktop field: max-width 1200px, 8px gaps, 2px beveled window borders and a 28px title bar.
- Menus and actions sit in a top menu bar or window footer; one primary button per dialog uses the accent fill.
- No overlapping floating windows on phone; phone turns windows into stacked cards with a title strip and keeps 48px targets.
- Lists use alternating surface stripes and a fixed-width status column.

## Rendering and material
- Flat fills with 2px raised and inset bevels drawn from ground, raised and line; no blur, no gradients, no glass.
- Crisp 1px borders and pixel-crisp icons; no 3D glossy plastic beyond the bevel.
- Warm beige plastic, recessed fields and a blue title bar. Depth is a 1px highlight plus 1px shadow, never a soft shadow.
- Buttons press by swapping the bevel to inset; selected rows use accent with light text.

## Effects
- One blue title bar, one green phosphor status and a beige desktop field; no CRT scanlines, no fake glitch effects by default.

## Motion
- Instant or 100ms noneased state changes; windows snap open with a 120ms step, no bouncy easing.
- Reduced motion removes the window snap and keeps instant changes.

## Sound
- Optional single short synthesized click or boot chime under 250ms, off by default, starts after user action, mute reachable.
- Never autoplay a boot sound and never use it as the only state feedback.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Early-1990s beige desktop operating system windows (software) (style reference record, category software). Traits known: yes. Pack reference: adapt the beige palette, blue title bar and beveled borders; do not copy any OS artwork or icons. Do not clone: Do not copy any operating system UI, logo, icon set or default wallpaper.
- Beige CRT monitors and keyboard plastic (hardware) (style reference record, category hardware). Traits known: yes. Pack reference: adapt the warm plastic palette and recessed fields; do not copy any product design. Do not clone: Do not copy any monitor, keyboard or brand mark.
- Dot-matrix printed manuals with boxed headers (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the boxed header and mono labels; do not copy any manual. Do not clone: Do not copy any manual text, diagram or logo.

## Bans
- No glassmorphism, no soft shadows, no gradient chrome, no neon purple and no modern pill buttons.
- No fake terminal text, no fake error dialogs and no scanline or glitch overlay on top of text.
- No more than one modal at a time and no hidden menu actions.

## Screenshot checks
- At 1440 and 375 the screen shows beige panels, blue title bars, beveled 2px borders and crisp mono labels.
- No soft shadows, no glass, no gradient chrome, no scanlines over text.
- Body text meets 4.5:1 or better on beige surfaces; 375 cards stay stacked without horizontal scroll.

## Compatibility conflicts
- Explicit ban on beige, blue or dark text: explicit ban wins; tokens swap and wording is scrubbed.
- Pixel-16bit game intent: pixel-16bit wins when the user means console pixel art; retro-computer is a desktop UI look, not a sprite style.
- Analytics density requests: keep the window frame but allow denser tables; never add fake terminal signatures.

## Eval brief
- retro-computer-booking-tool: Build a small booking desk for a repair shop in a beige 1990s retro computer desktop look with window panels and a blue title bar.
- Expect: Beige desktop, beveled window panels, blue title bars, mono labels, crisp status, booking rules intact, no fake OS chrome.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Beige desktop windows (style pack)
- Colour: Beige desktop and signal blue
- Type: Archivo + Inter + IBM Plex Mono
- Material: Beige plastic, beveled windows and blue title bars

## Provenance
- look.retro-computer: Retro computer desktop: beige desktop ground, blue title bar, beveled 2px borders, mono labels, alternating list rows, green status light. [explicit]
- style.pack: Retro computer desktop: A beige 1990s desktop machine: warm plastic chrome, small crisp mono labels, blue title bars and one green status li… [style-pack, retro-computer:aesthetic]
- style.tokens: ground #D5CCB4, surface #EEE6D0, raised #F7F1E2, ink #1B1914, soft #494434, accent #1D4FA1, phosphor #2E6B3B, line #9E947C [style-pack, retro-computer:tokens]
- style.contrast: ink on ground 10.98:1; ink on surface 14.10:1; soft on surface 7.81:1; accent on surface 6.28:1; ink on raised 15.58:1; surface on accent 6.… [style-pack, retro-computer:contrast]
- style.typography: Display: Archivo (SIL Open Font License); Body: Inter (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, retro-computer:typography]
- style.layout: One to three windows on a beige desktop field: max-width 1200px, 8px gaps, 2px beveled window borders and a 28px title bar. Menus and action… [style-pack, retro-computer:layout]
- style.rendering: Flat fills with 2px raised and inset bevels drawn from ground, raised and line; no blur, no gradients, no glass. Crisp 1px borders and pixel… [style-pack, retro-computer:rendering]
- style.motion: Instant or 100ms noneased state changes; windows snap open with a 120ms step, no bouncy easing. Reduced motion removes the window snap and k… [style-pack, retro-computer:motion]
- style.sound: Optional single short synthesized click or boot chime under 250ms, off by default, starts after user action, mute reachable. Never autoplay … [style-pack, retro-computer:sound]
- style.bans: No glassmorphism, no soft shadows, no gradient chrome, no neon purple and no modern pill buttons. No fake terminal text, no fake error dialo… [style-pack, retro-computer:bans]
