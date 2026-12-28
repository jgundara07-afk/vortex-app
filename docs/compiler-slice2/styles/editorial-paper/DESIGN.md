# Vortex design

File: .vortex/DESIGN.md

Product: Build A Reading List (working-title)
Style pack: editorial-paper v1 — editorial-paper style pack (explicit look intent)

## Aesthetic
Editorial paper. A daylight editorial page with warm paper, serif text, mono metadata and a single ink-blue accent. Reading comes first: one column, strong hierarchy, no decoration competing with the words.

## Palette tokens
- `--ground: #F3EFE5` — page ground
- `--surface: #FFFDF7` — article sheets and cards
- `--ink: #171614` — headlines and body text
- `--soft: #55514A` — captions and secondary text
- `--accent: #1D4E5F` — links, rules and primary accent
- `--stamp: #8C2F24` — stamps and rare emphasis only
- `--line: #D9D1C2` — hairline rules and borders

## Contrast pairs
- ink on ground: 15.75:1 — Body text on warm paper; target 7:1 or better.
- ink on surface: 17.78:1 — Body text on article sheets; target 7:1 or better.
- soft on surface: 7.76:1 — Captions and metadata; target 4.5:1 or better.
- accent on surface: 8.95:1 — Links and small headings; target 4.5:1 or better.
- stamp on surface: 8.11:1 — Rare emphasis and stamps; large or bold only below 4.5:1.

## Typography
- Display: Fraunces (SIL Open Font License). Headlines and feature titles; weights 600 to 800, minimum 30px. Fallback: Georgia, 'Times New Roman', serif.
- Body: Source Serif 4 (SIL Open Font License). Long-form reading at 17px to 19px, line height 1.6, measure 60 to 72 characters. Fallback: Georgia, serif.
- Label: IBM Plex Mono (SIL Open Font License). Kickers, dates, bylines and tags at 12px or larger; uppercase with 0.06em tracking. Fallback: ui-monospace, monospace.

## Layout
- Centred reading column: max-width 720px for body, 1120px for the page frame; 32px margins desktop, 20px phone.
- Article list is a ruled index: title, one-line standfirst, mono date; no card thumbnails unless the user supplies images.
- One primary action per page, styled as a text link with a 2px underline; secondary actions stay plain text.
- Sidebars fold below the body on screens under 960px and are removed from reading order.

## Rendering and material
- Flat paper with 1px line rules and no shadows; images are full-column-width with a mono caption below.
- Text is never over texture; paper grain stays under 2 percent and only on the ground.
- Matte warm paper, ink type and a rubber stamp accent. Rules are thin and exact.
- No boxed cards unless the content is genuinely a separate item; cards get no shadow and 2px radius.

## Effects
- One ink-blue rule per section and one stamp mark per page at most. No gradients, no glow.
- Images get no filters, shadows or rounded corners; the mono caption is the only ornament and never sits on top of text.

## Motion
- Page loads with no entrance animation; links underline on hover in 120ms; drawers slide 200ms.
- Reduced motion removes the drawer slide and keeps an instant show or hide.

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Asset pipeline
- No external art required. If icons or illustration are added, one family, one stroke weight and one owner licence; no stock people or protected assets.

## References
- Independent literary magazine spreads (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the ruled index, reading column and mono metadata; do not copy any magazine. Do not clone: Do not copy any magazine layout, logo, headline or photograph.
- Modern newspaper long-form features (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the hierarchy of kicker, headline, standfirst and body; do not copy any newspaper. Do not clone: Do not copy any newspaper page, typeface artwork or image.
- University press book jackets with a single stamp (print) (style reference record, category print). Traits known: yes. Pack reference: adapt the quiet paper palette and one stamp accent; do not copy any cover. Do not clone: Do not copy any book cover, seal or illustration.

## Bans
- No purple, no neon, no gradients, no glassmorphism and no stock hero illustration.
- No centred body paragraphs, no all-caps body copy, no display serif below 24px.
- No numbered badge soup, no generic SaaS feature-card grid.

## Screenshot checks
- At 1440 and 375 the page reads as paper with a serif column, mono kickers and hairline rules.
- No purple, no glass, no gradients, no card grid; body text sits at 4.5:1 or better.
- Article index rows stay aligned at 375 and long titles wrap without overlap.

## Compatibility conflicts
- Explicit ban on cream, beige, blue or paper look: explicit ban wins; tokens swap and wording is scrubbed.
- Dark-mode-only explicit requests: explicit look wins; choose dark-calm or cinematic.
- Game domains needing arcade motion: editorial-paper yields to pixel-16bit when the user names pixel or game art.

## Eval brief
- editorial-paper-reading-app: Build a reading list and notes app that looks like a daylight editorial paper magazine with serif body text and mono metadata.
- Expect: Warm paper, ink body text, Fraunces headline, Source Serif 4 body, hairline index rows, one ink-blue accent, generic-web-app honesty label intact.

## Accessibility
- Visible focus ring on every control, logical focus order, text contrast 4.5:1 or better on its own surface, text scaling to 150 percent, reduced-motion support, 44px minimum touch targets.
- State is never carried by colour alone: pair colour with text or an icon.

## Design picks resolved by the style pack
- Base: Editorial paper (style pack)
- Colour: Editorial paper and ink blue
- Type: Fraunces + Source Serif 4 + IBM Plex Mono
- Material: Matte warm paper with hairline rules

## Provenance
- look.editorial-paper: Editorial paper: warm paper ground, serif reading column, mono metadata, hairline index rows, one ink-blue accent, rubber stamp. [explicit]
- style.pack: Editorial paper: A daylight editorial page with warm paper, serif text, mono metadata and a single ink-blue accent. Reading comes first: one… [style-pack, editorial-paper:aesthetic]
- style.tokens: ground #F3EFE5, surface #FFFDF7, ink #171614, soft #55514A, accent #1D4E5F, stamp #8C2F24, line #D9D1C2 [style-pack, editorial-paper:tokens]
- style.contrast: ink on ground 15.75:1; ink on surface 17.78:1; soft on surface 7.76:1; accent on surface 8.95:1; stamp on surface 8.11:1 [style-pack, editorial-paper:contrast]
- style.typography: Display: Fraunces (SIL Open Font License); Body: Source Serif 4 (SIL Open Font License); Label: IBM Plex Mono (SIL Open Font License) [style-pack, editorial-paper:typography]
- style.layout: Centred reading column: max-width 720px for body, 1120px for the page frame; 32px margins desktop, 20px phone. Article list is a ruled index… [style-pack, editorial-paper:layout]
- style.rendering: Flat paper with 1px line rules and no shadows; images are full-column-width with a mono caption below. Text is never over texture; paper gra… [style-pack, editorial-paper:rendering]
- style.motion: Page loads with no entrance animation; links underline on hover in 120ms; drawers slide 200ms. Reduced motion removes the drawer slide and k… [style-pack, editorial-paper:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [style-pack, editorial-paper:sound]
- style.bans: No purple, no neon, no gradients, no glassmorphism and no stock hero illustration. No centred body paragraphs, no all-caps body copy, no dis… [style-pack, editorial-paper:bans]
