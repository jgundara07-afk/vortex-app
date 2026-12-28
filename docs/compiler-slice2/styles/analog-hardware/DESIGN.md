# Vortex design

File: .vortex/DESIGN.md

Product: Build A Small Browser (working-title)
Style pack: analog-hardware v1 — analog-hardware style pack (explicit look intent)

## Aesthetic
Analog hardware panel. A warm charcoal synth panel with amber backlit displays, brushed metal edges and a single LED status. Controls feel physical and labelled; everything sits where a hand expects it.

## Palette tokens
- `--ground: #1E1C18` — panel ground
- `--surface: #2B2823` — raised module plates
- `--raised: #36322B` — knobs, keys and selected plates
- `--ink: #F2E9D8` — primary legends and values
- `--soft: #C0B59F` — secondary labels
- `--amber: #F0A63A` — backlit display and primary accent
- `--led: #8FD6A8` — status LED and success only
- `--line: #4C463C` — panel seams and control borders

## Contrast pairs
- ink on ground: 14.11:1 — Legend text on the panel; target 7:1 or better.
- ink on surface: 12.18:1 — Labels on raised plates; target 7:1 or better.
- soft on surface: 7.24:1 — Secondary labels; target 4.5:1 or better.
- amber on ground: 8.28:1 — Display digits and focus rings; target 4.5:1 or better.
- ground on amber: 8.28:1 — Pressed amber keys with dark legends.
- ink on raised: 10.57:1 — Values inside knobs and fields.

## Typography
- Display: Archivo (SIL Open Font License). Module titles and big numeric readouts; weights 600 to 800, minimum 24px. Fallback: system-ui, sans-serif.
- Label: JetBrains Mono (SIL Open Font License). Every control legend, unit and status label, uppercase with 0.04em tracking, 12px or larger. Fallback: ui-monospace, monospace.
- Body: Inter (SIL Open Font License). Help text, descriptions and sentences at 16px or larger. Fallback: system-ui, sans-serif.

## Layout
- Dense control surface: max-width 1200px, 12-column module grid with 12px gaps; each module has one job and one header strip.
- Primary values sit in amber-on-charcoal display wells; controls group in rows of related function.
- Knobs and sliders are only visual when they map to a real value; every control also accepts keyboard arrows and has a visible numeric field.
- Phone stacks modules in one column with 16px gutter and keeps 48px control targets.

## Rendering and material
- Flat charcoal plates with 1px seams and a subtle brushed-metal line texture on headers only; no gloss, no glass.
- Displays use monospaced digits with fixed width so values do not jitter; no glow except a 1px amber edge on active wells.
- Warm charcoal plastic, brushed aluminium edge strips, backlit amber LCD wells and one green status LED.
- Buttons have a raised bevel and a pressed inset of 1px; depth is hard, never a soft drop shadow.

## Effects
- One amber backlight per active module and one status LED. No glow bloom, no scanlines, no noise on top of text.
- Meter bars are solid blocks separated by 2px gaps.

## Motion
- Instant tactile feedback: 80 to 120ms press states; value changes snap with one 120ms fade. No bounce loops.
- Reduced motion removes the fade and keeps the numeric change immediate.

## Sound
- Optional short synthesized click and relay tick under 60ms, off by default, starts after user action, mute always reachable.
- Never autoplay audio and never use sound as the only feedback for a change.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- 1970s-80s analog synthesizer front panels (hardware) (style reference record, category hardware). Traits known: yes. Pack reference: adapt the module grid, amber display and mono legends; do not copy any brand panel. Do not clone: Do not copy any synthesizer logo, panel layout exactly, knob design or product name.
- Laboratory bench instruments with backlit readouts (hardware) (style reference record, category hardware). Traits known: yes. Pack reference: adapt the numeric well and status LED; do not copy any instrument. Do not clone: Do not copy any instrument brand, dial artwork or housing.
- Technical patch-sheet forms with mono labels (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the dense mono annotation style; do not copy any form. Do not clone: Do not copy any form layout, logo or text.

## Bans
- No neon purple, no glassmorphism, no gradient chrome, no generic SaaS cards.
- No fake knobs that do not change a real value; no decorative meters that lie.
- No all-caps paragraphs; caps only for control legends and short labels.

## Screenshot checks
- At 1440 and 375 the surface is warm charcoal with amber display wells, mono control legends and hard bevels.
- No purple, no glass, no gradient chrome, no fake controls.
- Every control label meets 4.5:1 on its plate and stays legible at 375 with 48px targets.

## Compatibility conflicts
- Explicit ban on amber, charcoal or dark backgrounds: explicit ban wins; token swaps to safe neutral and wording is scrubbed.
- Light-only editorial or paper look requests: explicit look wins; choose editorial-paper or red-black-beige instead.
- Learning game with pixel-16bit intent: pixel-16bit wins for game art; analog-hardware applies only to a tool or control surface.

## Eval brief
- analog-hardware-synth-tool: Build a small browser synth patch tool where every knob maps to a real audio parameter, in the look of an analog hardware panel.
- Expect: Charcoal panel, amber display values, mono control legends, keyboard-adjustable knobs, no fake controls, no purple glass.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Analog synth panel (style pack)
- Colour: Synth panel charcoal and amber
- Type: Archivo + JetBrains Mono + Inter
- Material: Charcoal plates, brushed metal and amber display wells

## Provenance
- look.analog-hardware: Analog hardware panel: charcoal panel, amber display wells, brushed metal header strip, mono control legends, hard bevels, single status LED… [explicit]
- style.pack: Analog hardware panel: A warm charcoal synth panel with amber backlit displays, brushed metal edges and a single LED status. Controls feel p… [style-pack, analog-hardware:aesthetic]
- style.tokens: ground #1E1C18, surface #2B2823, raised #36322B, ink #F2E9D8, soft #C0B59F, amber #F0A63A, led #8FD6A8, line #4C463C [style-pack, analog-hardware:tokens]
- style.contrast: ink on ground 14.11:1; ink on surface 12.18:1; soft on surface 7.24:1; amber on ground 8.28:1; ground on amber 8.28:1; ink on raised 10.57:1 [style-pack, analog-hardware:contrast]
- style.typography: Display: Archivo (SIL Open Font License); Label: JetBrains Mono (SIL Open Font License); Body: Inter (SIL Open Font License) [style-pack, analog-hardware:typography]
- style.layout: Dense control surface: max-width 1200px, 12-column module grid with 12px gaps; each module has one job and one header strip. Primary values … [style-pack, analog-hardware:layout]
- style.rendering: Flat charcoal plates with 1px seams and a subtle brushed-metal line texture on headers only; no gloss, no glass. Displays use monospaced dig… [style-pack, analog-hardware:rendering]
- style.motion: Instant tactile feedback: 80 to 120ms press states; value changes snap with one 120ms fade. No bounce loops. Reduced motion removes the fade… [style-pack, analog-hardware:motion]
- style.sound: Optional short synthesized click and relay tick under 60ms, off by default, starts after user action, mute always reachable. Never autoplay … [style-pack, analog-hardware:sound]
- style.bans: No neon purple, no glassmorphism, no gradient chrome, no generic SaaS cards. No fake knobs that do not change a real value; no decorative me… [style-pack, analog-hardware:bans]
