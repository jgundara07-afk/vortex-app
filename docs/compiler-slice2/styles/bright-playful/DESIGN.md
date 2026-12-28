# Vortex design

File: .vortex/DESIGN.md

Product: Build A Friendly Barber (working-title)
Style pack: bright-playful v1 — bright-playful style pack (explicit look intent)

## Aesthetic
Bright playful. A sunny, friendly surface with rounded shapes, one saturated coral action and soft supporting colours. Encouraging and clear, built so a first-time visitor sees the next action in two seconds.

## Palette tokens
- `--ground: #FFF6E5` — warm cream page ground
- `--surface: #FFFFFF` — cards and panels
- `--ink: #2B1B3D` — primary text
- `--soft: #5C4A70` — secondary text
- `--coral: #D6336C` — primary action and accent
- `--sun: #FFC857` — reward highlights and badges
- `--teal: #0E9F8E` — secondary accent and success
- `--line: #F0D9B5` — borders and dividers

## Contrast pairs
- ink on ground: 14.75:1 — Body text on the warm ground; target 7:1 or better.
- ink on surface: 15.83:1 — Body text on white panels; target 7:1 or better.
- soft on surface: 7.87:1 — Secondary text; target 4.5:1 or better.
- coral on surface: 4.62:1 — Primary action and links; target 4.5:1 or better.
- ink on sun: 10.29:1 — Text on reward badges.
- ink on teal: 4.80:1 — Dark text on teal chips only if needed; prefer white labels below.

## Typography
- Display: Nunito (SIL Open Font License). Titles and big friendly numbers; weights 800 and 900, minimum 28px. Fallback: 'Segoe UI', system-ui, sans-serif.
- Body: Nunito (SIL Open Font License). Body text weight 500 to 700 at 16px or larger, line height 1.5. Fallback: 'Segoe UI', system-ui, sans-serif.
- Label: Archivo (SIL Open Font License). Buttons, tabs and chips; weight 700, 14px or larger, sentence case. Fallback: system-ui, sans-serif.

## Layout
- Friendly single column: max-width 1080px, 24px gutter; cards use radius 20px and a 2px line border, never a heavy shadow.
- One big rounded primary button per screen; secondary actions are text or outline pills.
- Rewards and progress use sun badges and a simple progress bar; no confetti wall.
- Phone layout keeps 48px targets, 16px body text and stacks cards with 16px gaps.

## Rendering and material
- Flat bright fills with a 2px ink border on cards and a small offset 3px shadow; no gradients, no glass.
- Illustration is simple geometric shapes with rounded ends; no stock people, no 3D blobs.
- Soft-touch rounded cards, sticker-like badges and matte colour blocks. Shadows are hard and short.
- Hover lifts a card by 2px only; press pushes it back.

## Effects
- One sun highlight and one coral action per screen; no glow, no particles beyond a single badge pop.

## Motion
- Springy but short: 160 to 260ms cubic-bezier(.2,.8,.2,1); badge pop scales 1 to 1.06 and back.
- Reduced motion removes pops and lifts while keeping colour and text state changes.

## Sound
- Optional soft synthesized chime under 200ms on success only, off by default, starts after user action, mute reachable.
- Never play sound on errors or autoplay.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Children’s activity-book spreads with rounded shapes (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the friendly geometry and bright primary colour; do not copy any book or character. Do not clone: Do not copy any book illustration, character, mascot or logo.
- Toy packaging panels with sun and sky accents (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the cheerful colour blocking and badge shapes; do not copy any package or brand. Do not clone: Do not copy any packaging, logo, mascot or product art.
- Beginner learning apps with one clear action per screen (software) (style reference record, category software). Traits known: yes. Pack reference: adapt the large friendly primary button and progress badges; do not copy any app. Do not clone: Do not copy any app screen, icon or character.

## Bans
- No purple SaaS gradients, no glassmorphism, no dark heavy chrome and no anxiety-red error states.
- No stock illustration people, no 3D blobs and no more than two accent colours per screen.
- No all-caps paragraphs and no tiny low-contrast labels on yellow.

## Screenshot checks
- At 1440 and 375 the screen is warm cream with white cards, one coral action and a sun badge where relevant.
- No purple gradient, no glass blur, no dark chrome, no stock illustration people.
- All text meets 4.5:1 or better and body stays 16px or larger at 375.

## Compatibility conflicts
- Explicit ban on pink, coral, yellow or bright colours: explicit ban wins; tokens swap and wording is scrubbed.
- Explicit dark, cinematic or brutalist look: explicit look wins; use the named pack.
- Serious safety-critical domains (payments, medical): playful accents yield to clear neutral status colours; keep the layout but reduce motion and colour count.

## Eval brief
- bright-playful-booking-tool: Build a friendly barber booking page for a neighbourhood shop in a bright playful look with rounded cards and one coral action.
- Expect: Warm cream ground, white rounded cards, coral primary button, Nunito type, kind wording, booking engine, reminders and payment boundary intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Sunny pop cards (style pack)
- Colour: Sunny pop coral and teal
- Type: Nunito + Archivo
- Material: Soft rounded cards and sticker badges

## Provenance
- look.bright-playful: Bright playful: warm cream ground, coral primary action, sun badges, rounded 20px cards, Nunito type, hard small shadows. [explicit]
- style.pack: Bright playful: A sunny, friendly surface with rounded shapes, one saturated coral action and soft supporting colours. Encouraging and clear… [style-pack, bright-playful:aesthetic]
- style.tokens: ground #FFF6E5, surface #FFFFFF, ink #2B1B3D, soft #5C4A70, coral #D6336C, sun #FFC857, teal #0E9F8E, line #F0D9B5 [style-pack, bright-playful:tokens]
- style.contrast: ink on ground 14.75:1; ink on surface 15.83:1; soft on surface 7.87:1; coral on surface 4.62:1; ink on sun 10.29:1; ink on teal 4.80:1 [style-pack, bright-playful:contrast]
- style.typography: Display: Nunito (SIL Open Font License); Body: Nunito (SIL Open Font License); Label: Archivo (SIL Open Font License) [style-pack, bright-playful:typography]
- style.layout: Friendly single column: max-width 1080px, 24px gutter; cards use radius 20px and a 2px line border, never a heavy shadow. One big rounded pr… [style-pack, bright-playful:layout]
- style.rendering: Flat bright fills with a 2px ink border on cards and a small offset 3px shadow; no gradients, no glass. Illustration is simple geometric sha… [style-pack, bright-playful:rendering]
- style.motion: Springy but short: 160 to 260ms cubic-bezier(.2,.8,.2,1); badge pop scales 1 to 1.06 and back. Reduced motion removes pops and lifts while k… [style-pack, bright-playful:motion]
- style.sound: Optional soft synthesized chime under 200ms on success only, off by default, starts after user action, mute reachable. Never play sound on e… [style-pack, bright-playful:sound]
- style.bans: No purple SaaS gradients, no glassmorphism, no dark heavy chrome and no anxiety-red error states. No stock illustration people, no 3D blobs … [style-pack, bright-playful:bans]
