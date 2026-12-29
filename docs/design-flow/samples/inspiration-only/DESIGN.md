# Vortex design

File: .vortex/DESIGN.md

Product: Galaxy Library (explicit)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
Apple Music web page. Composed from Apple Music web page 40%, Soft Notebook Pages 25%, Snappy spring 20%, Five-color scheme 15%; reference roles real:legacy:notion role base -> layout/navigation/density/components/interaction/motion feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Soft Notebook Pages (from real reference real:legacy:notion, Software, inspiration only, never exported) [reference-led]; style-traits: Soft Notebook Pages: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Soft Notebook Pages palette; motion: Snappy spring; picture: Watercolour night wash; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Watercolour night wash (imagery:real:cross-landscape-with-stars; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Soft Notebook Pages palette; locked roles: none; optional recommended starting template, not forced [user-edit]; palette-locks: none [user-edit]; colour-ground: #F7F5F0 [preset]; colour-surface: #FFFFFF [preset]; colour-ink: #23211D [preset]; colour-soft: #615D55 [preset]; colour-accent: #8A3A5C [preset]; colour-line: #DED9CE [preset]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Closest canonical starting suggestion only: Soft Notebook Pages. Not one canonical aesthetic.

## Palette tokens
- `--ground: #F7F5F0` — ground (custom hex)
- `--surface: #FFFFFF` — surface (custom hex)
- `--ink: #23211D` — ink (custom hex)
- `--soft: #615D55` — soft (custom hex)
- `--accent: #8A3A5C` — accent (custom hex)
- `--line: #DED9CE` — line (custom hex)

## Palette provenance
- ground: #F7F5F0 — explicit (Soft Notebook Pages palette: ground #F7F5F0)
- surface: #FFFFFF — explicit (Soft Notebook Pages palette: surface #FFFFFF)
- ink: #23211D — explicit (Soft Notebook Pages palette: ink #23211D)
- soft: #615D55 — explicit (Soft Notebook Pages palette: soft #615D55)
- accent: #8A3A5C — explicit (Soft Notebook Pages palette: accent #8A3A5C)
- line: #DED9CE — explicit (Soft Notebook Pages palette: line #DED9CE)

## Contrast pairs
- ink on ground: 14.75:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 16.07:1 — Body text on panels; target 4.5:1 or better.
- soft on surface: 6.55:1 — Secondary text; target 4.5:1 or better.
- accent on ground: 6.79:1 — Accent labels and focus ring; large or icon weight below 4.5:1.

## Typography
- Display: Space Grotesk (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.

## Layout
- Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail.
- single: structure: single; max-width: 640px; margin-inline: auto; vertical rhythm 32px; cost: low

## Rendering and material
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Aesthetic selection: Soft Notebook Pages (aesthetics:calm-booking) — Quiet schedule cards on warm paper with one low-saturation accent and plenty of breathing room.
- Custom composition (section 16): origin reference-led via reference-led + hand-edited; weighted influences: Apple Music web page 40%, Soft Notebook Pages 25%, Snappy spring 20%, Five-color scheme 15%; reference roles: real:legacy:notion role base -> layout/navigation/density/components/interaction/motion feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values: software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Soft Notebook Pages (from real reference real:legacy:notion, Software, inspiration only, never exported) [reference-led]; style-traits: Soft Notebook Pages: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Soft Notebook Pages palette; motion: Snappy spring; picture: Watercolour night wash; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Watercolour night wash (imagery:real:cross-landscape-with-stars; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Soft Notebook Pages palette; locked roles: none; optional recommended starting template, not forced [user-edit]; palette-locks: none [user-edit]; colour-ground: #F7F5F0 [preset]; colour-surface: #FFFFFF [preset]; colour-ink: #23211D [preset]; colour-soft: #615D55 [preset]; colour-accent: #8A3A5C [preset]; colour-line: #DED9CE [preset]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Rejected choices: Deezer web page, Painted Trade Card, Tactile press. Soft Notebook Pages is a closest starting point only; style traits only, colours and other parts stay as chosen. Nearest canonical packs are suggestions only, not the project aesthetic.
- Custom material value: Paper Grain (materials:paper-grain) (not replaced by a preset).
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.

## Effects
- No decorative effect stack. One accent per screen. Focus ring visible on every control.

## Motion
- Snappy spring: 292ms cubic-bezier(0.34, 1.4, 0.64, 1) on transform, opacity; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.. A low-stiffness spring settles a moved card with one small overshoot.
- duration: 292ms
- easing: cubic-bezier(0.34, 1.4, 0.64, 1)
- distance: 12px
- stagger: 28ms
- trigger: click, toggle, confirm
- interruption: retarget from current scale without replaying from zero
- reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.
- property: transform, opacity

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Library selections
- Soft Notebook Pages (aesthetics:calm-booking, aesthetics, locked): A quiet white page with one accent colour and generous line spacing.
- Snappy spring (motion:gentle-spring, motion, locked): Snappy spring at 80%: duration: 292ms; easing: cubic-bezier(0.34, 1.4, 0.64, 1); distance: 12px; stagger: 28ms; trigger: click, toggle, confirm; interruption: retarget from current scale without replaying from zero; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.; property: transform, opacity. Used for Card selection, toggle, save confirmation. Motion only: type, layout, material and colours stay as chosen. Banned: Never on scroll; never on more than one card at a time..
- Single Task Column (layouts:single-task, layouts, locked): One centred column holds a single task with one primary action and no side rail.
- Paper Grain (materials:paper-grain, materials, selected): Warm uncoated paper with fine random grain and soft deckled edge shading.

## Reference selections and roles
- Notion web page (real:legacy:notion) — role base; commercial-screenshot; inspiration only
- Apple Music web page (real:legacy:apple-music) — role base; commercial-screenshot; inspiration only

### Reference composition (section 16)
- colour: Notion web page: palette anchors #FFFFFF / #5C5C5C / #7B2D8E / #242424
- colour: Apple Music web page: palette anchors #FFFFFF / #5C5C5C / #7B2D8E / #242424
- type: Notion web page: Die Grotesk display at 72px with NotionInter body at 18px
- type: Apple Music web page: -apple-system display at 34px with -apple-system body at 14px
- layout: Notion web page: Editorial hero with product blocks and calm spacing
- layout: Apple Music web page: Clean editorial music page with album cards and play button
- material: Notion web page: flat web surfaces, 24px corners, 44px buttons
- material: Apple Music web page: flat web surfaces, 8px corners, 36px buttons
- motion: Notion web page: none measured beyond the page styles; none
- motion: Apple Music web page: none measured beyond the page styles; none
- mechanics: Notion web page: Hero, feature blocks, template gallery, logos — Editorial hero with product blocks and calm spacing
- mechanics: Apple Music web page: Album cards, play button, charts, nav rail — Clean editorial music page with album cards and play button
- role weights: real:legacy:notion=1, real:legacy:apple-music=1
- rejected: none
- preset identity required: no; roles compose traits; adapt, never clone.

## Locked axes
- aesthetics: Soft Notebook Pages (aesthetics:calm-booking) — replace via replace:locked-aesthetics
- motion: Snappy spring (motion:gentle-spring) — replace via replace:locked-motion
- layouts: Single Task Column (layouts:single-task) — replace via replace:locked-layout

## Custom composition (section 16)
- origin: reference-led via reference-led + hand-edited
- weighted influences: Apple Music web page (40%), Soft Notebook Pages (25%), Snappy spring (20%), Five-color scheme (15%)
- reference roles: real:legacy:notion = base -> layout/navigation/density/components/interaction/motion feel; real:legacy:apple-music = base -> layout/navigation/density/components
- custom values: software-main = Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world = Soft Notebook Pages (from real reference real:legacy:notion, Software, inspiration only, never exported) [reference-led]; style-traits = Soft Notebook Pages: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices = Source: user choices. Colours: Soft Notebook Pages palette; motion: Snappy spring; picture: Watercolour night wash; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion = Snappy spring at 80%. Motion only. [user-edit]; imagery = Watercolour night wash (imagery:real:cross-landscape-with-stars; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance = Soft Notebook Pages palette; locked roles: none; optional recommended starting template, not forced [user-edit]; palette-locks = none [user-edit]; colour-ground = #F7F5F0 [preset]; colour-surface = #FFFFFF [preset]; colour-ink = #23211D [preset]; colour-soft = #615D55 [preset]; colour-accent = #8A3A5C [preset]; colour-line = #DED9CE [preset]; copyVoice = Warm and plain, like a friend [custom]; sound-ban = coin-arcade [user-edit]; reject = Painted Trade Card [user-edit]; layout = Single Task Column (layouts:single-task) [locked] [user-edit]; material = Paper Grain (materials:paper-grain) [library]
- closest starting point: Soft Notebook Pages is a closest starting point only; style traits only, colours and other parts stay as chosen.
- rejected choices: Deezer web page, Painted Trade Card, Tactile press
- provenance: design-flow, path:recommended, software-main:apple-music:base, artistic-supplement:world:soft-notebook-pages:base, reference:real:legacy:notion:base, reference:real:legacy:apple-music:base, motion:snappy-spring:full, palette:aesthetic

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
- Palette: Soft Notebook Pages palette (see Palette tokens and provenance).
- Type: Space Grotesk + IBM Plex Mono, monospace + system-ui (see Typography).
- Layout, material and motion: labelled default-clean rules.

## Provenance
- style.pack: Apple Music web page: Composed from Apple Music web page 40%, Soft Notebook Pages 25%, Snappy spring 20%, Five-color scheme 15%; reference r… [default, default-clean:aesthetic]
- style.tokens: ground #F7F5F0, surface #FFFFFF, ink #23211D, soft #615D55, accent #8A3A5C, line #DED9CE [default, default-clean:tokens]
- style.contrast: ink on ground 14.75:1; ink on surface 16.07:1; soft on surface 6.55:1; accent on ground 6.79:1 [default, default-clean:contrast]
- style.typography: Display: Space Grotesk (Check the font licence before shipping); Label: IBM Plex Mono, monospace (Check the font licence before shipping); B… [default, default-clean:typography]
- style.layout: Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail. single: structure: … [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Aesthetic selection: Soft Notebook Pages (aesthetics:ca… [default, default-clean:rendering]
- style.motion: Snappy spring: 292ms cubic-bezier(0.34, 1.4, 0.64, 1) on transform, opacity; reduced-motion: Instant state change with a 120ms opacity cross… [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
