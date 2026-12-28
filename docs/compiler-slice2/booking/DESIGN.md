# Vortex design

File: .vortex/DESIGN.md

Product: Booking Page For A (working-title)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
Default clean look from your picks (Paper and Ink). Paper and Ink palette with Archivo + IBM Plex Mono type and solid panels. This is the labelled default style because the look answer did not name a shipped style pack.

## Palette tokens
- `--ground: #F7F4EE` — page ground
- `--surface: #FFFFFF` — panels and cards
- `--ink: #16141C` — primary text
- `--soft: #55505E` — secondary text
- `--accent: #0F766E` — primary accent and focus
- `--line: #D8D2C6` — borders and dividers

## Contrast pairs
- ink on ground: 16.62:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 18.25:1 — Body text inside panels; target 4.5:1 or better.
- soft on surface: 7.79:1 — Secondary text; keep at 4.5:1 or better for body-sized text.
- accent on ground: 4.99:1 — Accent labels and focus ring; use large or icon weight below 4.5:1.

## Typography
- Display: Archivo (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.

## Layout
- Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone.
- One primary action per screen. Panels use radius 8px and a 1px line border.
- Spacing scale 4, 8, 12, 16, 24, 32px. Body text at least 16px on phone. Touch targets at least 44px.

## Rendering and material
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Material: solid muted panels with a 1px #D8D2C6 line and radius 8px. No glass blur or generic glow.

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

## Picks section (legacy renderer)
File: .vortex/DESIGN.md

Idea: a booking page for a neighbourhood barber shop

## Base card
- Fresha (Booking)
- Why: Salon and barber booking patterns with service pricing.
- Source: https://www.fresha.com
- Tokens: ground #0B0B10, surface #14121F, ink #F2F0EA, accent #A855F7, line #2A2738

## Font
- Archivo + IBM Plex Mono
- Display: Archivo; label: IBM Plex Mono, monospace
- Why: Tight grotesque for dense lists and clear headings. Calm for booking and utility screens.

## Colour
- Galaxy Night: ground #0B0B10, surface #14121F, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738
- Text contrast: 17.2:1 on ground; 5:1 accent on ground
- Mood: Quiet deep space with one tyrian accent.

## Material, composition and motion
- Material: Paper ledger — Ruled rows 1px #D8D2C6, row height 52px, radius 4px, no shadow on rows
- Composition: Left column — max-width 1120px, 12-column grid, 32px gutter, 48px page margin
- Motion: 200 to 300 ms, cubic-bezier(.2,.8,.2,1)

## Taste cards
- unslop (heydamir/unslop, CC BY 4.0): Removes generic AI layout habits and filler blocks. Credit heydamir.
- Impeccable (pbakaus/impeccable, Apache-2.0): Design taste rules for type, spacing and polish.
- Dimensional Drawing (enesozturk/dimensional-drawing, MIT): Layered shadows and depth for cards and objects.

## Answers
- What do you want to build? a booking page for a neighbourhood barber shop
- Who is it for? The shop owner and walk-in clients
- What are the main things it should do? Book a chair with a barber, see open slots, take a deposit and card payments, send reminder texts, cancel or reschedule, mark no-shows.
- What should it look and feel like? warm paper and ink
- What would make this successful? Two people never get the same chair and every client gets a reminder the day before.
- What should this absolutely not be? No double bookings, no dark patterns
- How technical are you? Beginner, Builder, Pro. Beginner
- How much time do you want to spend building? one day
- Anything else I should know? (optional) Chairs and staff share one calendar; customers book from a phone.

## Quality bar
Score each item 0 to 5. Normal screen bar: 42/50. Hero screen bar: 45/50. No category below half.

## Provenance
- style.pack: Default clean look from your picks (Paper and Ink): Paper and Ink palette with Archivo + IBM Plex Mono type and solid panels. This is the la… [default, default-clean:aesthetic]
- style.tokens: ground #F7F4EE, surface #FFFFFF, ink #16141C, soft #55505E, accent #0F766E, line #D8D2C6 [default, default-clean:tokens]
- style.contrast: ink on ground 16.62:1; ink on surface 18.25:1; soft on surface 7.79:1; accent on ground 4.99:1 [default, default-clean:contrast]
- style.typography: Display: Archivo (Check the font licence before shipping); Label: IBM Plex Mono, monospace (Check the font licence before shipping); Body: s… [default, default-clean:typography]
- style.layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use r… [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Material: solid muted panels with a 1px #D8D2C6 line an… [default, default-clean:rendering]
- style.motion: 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change. [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
