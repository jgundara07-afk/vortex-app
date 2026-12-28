# Vortex design

File: .vortex/DESIGN.md

Product: Avalanche (explicit)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
Default clean look from your picks (Galaxy Night). Galaxy Night palette with Space Grotesk + IBM Plex Mono type and solid panels. This is the labelled default style because the look answer did not name a shipped style pack.

## Palette tokens
- `--ground: #0B0B10` — page ground
- `--surface: #14121F` — panels and cards
- `--ink: #F2F0EA` — primary text
- `--soft: #B7B3C2` — secondary text
- `--accent: #A855F7` — primary accent and focus
- `--line: #2A2738` — borders and dividers

## Contrast pairs
- ink on ground: 17.23:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 16.22:1 — Body text inside panels; target 4.5:1 or better.
- soft on surface: 9.01:1 — Secondary text; keep at 4.5:1 or better for body-sized text.
- accent on ground: 4.96:1 — Accent labels and focus ring; use large or icon weight below 4.5:1.

## Typography
- Display: Space Grotesk (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.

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

## Picks section (legacy renderer)
File: .vortex/DESIGN.md

Idea: a precision tool for individuals to make cold outreach as easy as possible to track and send out

## Base card
- Supabase (Dashboard)
- Why: Developer tool dark mode with green status signals and real data.
- Source: https://supabase.com
- Tokens: ground #0B0B10, surface #14121F, ink #F2F0EA, accent #A855F7, line #2A2738

## Font
- Instrument Sans + JetBrains Mono
- Display: Instrument Sans; label: JetBrains Mono, monospace
- Why: Warmer editorial text with a precise mono label. Good for gallery and portfolio screens.

## Colour
- Galaxy Night: ground #0B0B10, surface #14121F, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738
- Text contrast: 17.2:1 on ground; 5:1 accent on ground
- Mood: Quiet deep space with one tyrian accent.

## Material, composition and motion
- Material: Solid muted panels — Surface #14121F at 96%, 1px line #2A2738, radius 8px, shadow 0 8px 24px rgb(0 0 0 / 28%)
- Composition: Left column — max-width 1120px, 12-column grid, 32px gutter, 48px page margin
- Motion: 200 to 300 ms, cubic-bezier(.2,.8,.2,1)

## Taste cards
- unslop (heydamir/unslop, CC BY 4.0): Removes generic AI layout habits and filler blocks. Credit heydamir.
- Impeccable (pbakaus/impeccable, Apache-2.0): Design taste rules for type, spacing and polish.
- Dimensional Drawing (enesozturk/dimensional-drawing, MIT): Layered shadows and depth for cards and objects.

## Answers
- What do you want to build? a precision tool for individuals to make cold outreach as easy as possible to track and send out
- Who is it for? individuals doing cold outreach; Jatin is user zero
- What are the main things it should do? Campaign board with campaign list and detail panel; next-action queue; reply/status states; research briefs with sourced facts; writer with voice rules and human approval before send; sending and deliverability tracking; follow-up planning so nothing is forgotten.
- What should it look and feel like? Product UI: simple and intuitive, maximum three UI colors, solid blocks, clear boundaries, campaigns and next actions organize the screen. Marketing hero: black-ink, weathered-print, low-resolution graphic energy, goggles mark with mountain reflected in visor, snow plume mark.
- What would make this successful? A visual browser prototype: marketing hero plus product UI with working campaign select, next-action check-off, status filter, progress updates, keyboard access, mobile responsive, reduced motion.
- What should this absolutely not be? No volume cannons: no 200k emails/mo, no side domains, no autopilot, no invented metrics; no Google Docs with cold templates; no AI-slop emails; no sending without human approval; no invented personalization.
- How technical are you? Beginner, Builder, Pro. Prototype brief, no repo yet
- How much time do you want to spend building? design prototype; no build timebox stated
- Anything else I should know? (optional) Static site, minimal dependencies, no backend, no paid anything, no external assets or trackers. Optional snowboarder mini-game is only a backlog idea, not MVP.

## Quality bar
Score each item 0 to 5. Normal screen bar: 42/50. Hero screen bar: 45/50. No category below half.

## Provenance
- style.pack: Default clean look from your picks (Galaxy Night): Galaxy Night palette with Space Grotesk + IBM Plex Mono type and solid panels. This is th… [default, default-clean:aesthetic]
- style.tokens: ground #0B0B10, surface #14121F, ink #F2F0EA, soft #B7B3C2, accent #A855F7, line #2A2738 [default, default-clean:tokens]
- style.contrast: ink on ground 17.23:1; ink on surface 16.22:1; soft on surface 9.01:1; accent on ground 4.96:1 [default, default-clean:contrast]
- style.typography: Display: Space Grotesk (Check the font licence before shipping); Label: IBM Plex Mono, monospace (Check the font licence before shipping); B… [default, default-clean:typography]
- style.layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use r… [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Material: solid muted panels with a 1px #2A2738 line an… [default, default-clean:rendering]
- style.motion: 200 to 300ms state changes with cubic-bezier(.2,.8,.2,1). Reduced motion removes movement and keeps every state change. [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
