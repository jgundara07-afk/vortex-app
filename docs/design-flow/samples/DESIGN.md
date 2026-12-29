# Vortex design

File: .vortex/DESIGN.md

Product: Galaxy Library (explicit)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
Apple Music web page. Composed from Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles real:met:cottier-stained-glass-window role base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits: Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks: accent [user-edit]; colour-ground: #101820 [user-edit]; colour-surface: #18242E [user-edit]; colour-ink: #F4EFE6 [user-edit]; colour-soft: #C8D3DC [user-edit]; colour-accent: #E0A23C [user-edit]; colour-line: #3B4A5C [user-edit]; color-template: "Evening Glass" [custom]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Closest canonical starting suggestion only: Stained Glass Glow. Not one canonical aesthetic.

## Palette tokens
- `--ground: #101820` — ground (custom hex)
- `--surface: #18242E` — surface (custom hex)
- `--ink: #F4EFE6` — ink (custom hex)
- `--soft: #C8D3DC` — soft (custom hex)
- `--accent: #E0A23C` — accent (custom hex)
- `--line: #3B4A5C` — line (custom hex)

## Palette provenance
- ground: #101820 — explicit (Evening Glass (Yours): ground #101820)
- surface: #18242E — explicit (Evening Glass (Yours): surface #18242E)
- ink: #F4EFE6 — explicit (Evening Glass (Yours): ink #F4EFE6)
- soft: #C8D3DC — explicit (Evening Glass (Yours): soft #C8D3DC)
- accent: #E0A23C — explicit (Evening Glass (Yours): accent #E0A23C)
- line: #3B4A5C — explicit (Evening Glass (Yours): line #3B4A5C)

## Contrast pairs
- ink on ground: 15.62:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 13.78:1 — Body text on panels; target 4.5:1 or better.
- soft on surface: 10.38:1 — Secondary text; target 4.5:1 or better.
- accent on ground: 8.01:1 — Accent labels and focus ring; large or icon weight below 4.5:1.

## Typography
- Display: Space Grotesk (Check the font licence before shipping). Headings and screen titles. Fallback: system-ui.
- Label: IBM Plex Mono, monospace (Check the font licence before shipping). Labels, numbers and small meta text; never below 12px. Fallback: ui-monospace.
- Body: system-ui (System font). Body copy at 16px or larger, line height 1.5. Fallback: sans-serif.

## Layout
- Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail.
- single: structure: single; max-width: 640px; margin-inline: auto; vertical rhythm 32px; cost: low

## Rendering and material
- Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px.
- Aesthetic selection: Stained Glass Glow (aesthetics:museum-wall) — Gallery white, thin captions and generous object space let the work speak first.
- Custom composition (section 16): origin reference-led via reference-led + hand-edited; weighted influences: Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles: real:met:cottier-stained-glass-window role base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music role base -> layout/navigation/density/components; custom values: software-main: Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits: Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices: Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion: Snappy spring at 80%. Motion only. [user-edit]; imagery: Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks: accent [user-edit]; colour-ground: #101820 [user-edit]; colour-surface: #18242E [user-edit]; colour-ink: #F4EFE6 [user-edit]; colour-soft: #C8D3DC [user-edit]; colour-accent: #E0A23C [user-edit]; colour-line: #3B4A5C [user-edit]; color-template: "Evening Glass" [custom]; copyVoice: Warm and plain, like a friend [custom]; sound-ban: coin-arcade [user-edit]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [locked] [user-edit]; material: Paper Grain (materials:paper-grain) [library]. Rejected choices: Deezer web page, Painted Trade Card, Tactile press. Stained Glass Glow is a closest starting point only; style traits only, colours and other parts stay as chosen. Nearest canonical packs are suggestions only, not the project aesthetic.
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
- Stained Glass Glow (aesthetics:museum-wall, aesthetics, locked): Dark leading around saturated jewel panels; light one panel at a time.
- Snappy spring (motion:gentle-spring, motion, locked): Snappy spring at 80%: duration: 292ms; easing: cubic-bezier(0.34, 1.4, 0.64, 1); distance: 12px; stagger: 28ms; trigger: click, toggle, confirm; interruption: retarget from current scale without replaying from zero; reduced-motion: Instant state change with a 120ms opacity crossfade, no scale.; property: transform, opacity. Used for Card selection, toggle, save confirmation. Motion only: type, layout, material and colours stay as chosen. Banned: Never on scroll; never on more than one card at a time..
- Single Task Column (layouts:single-task, layouts, locked): One centred column holds a single task with one primary action and no side rail.
- Paper Grain (materials:paper-grain, materials, selected): Warm uncoated paper with fine random grain and soft deckled edge shading.

## Reference selections and roles
- Daniel Cottier: Stained glass window (real:met:cottier-stained-glass-window) — role base; public-domain; exportable
- Apple Music web page (real:legacy:apple-music) — role base; commercial-screenshot; inspiration only

### Reference composition (section 16)
- colour: Daniel Cottier: Stained glass window: palette anchors #5D4221 / #22120C
- colour: Apple Music web page: palette anchors #FFFFFF / #5C5C5C / #7B2D8E / #242424
- type: Daniel Cottier: Stained glass window: object label uses a plain grotesque or serif; the artwork itself sets the tone
- type: Apple Music web page: -apple-system display at 34px with -apple-system body at 14px
- layout: Daniel Cottier: Stained glass window: single centred object or scene with quiet margins
- layout: Apple Music web page: Clean editorial music page with album cards and play button
- material: Daniel Cottier: Stained glass window: Leaded glass
- material: Apple Music web page: flat web surfaces, 8px corners, 36px buttons
- motion: Daniel Cottier: Stained glass window: none; real photograph, not filtered; none
- motion: Apple Music web page: none measured beyond the page styles; none
- mechanics: Daniel Cottier: Stained glass window: framed plate with caption below — single centred object or scene with quiet margins
- mechanics: Apple Music web page: Album cards, play button, charts, nav rail — Clean editorial music page with album cards and play button
- role weights: real:met:cottier-stained-glass-window=1, real:legacy:apple-music=1
- rejected: none
- preset identity required: no; roles compose traits; adapt, never clone.

## Locked axes
- aesthetics: Stained Glass Glow (aesthetics:museum-wall) — replace via replace:locked-aesthetics
- motion: Snappy spring (motion:gentle-spring) — replace via replace:locked-motion
- layouts: Single Task Column (layouts:single-task) — replace via replace:locked-layout

## Custom composition (section 16)
- origin: reference-led via reference-led + hand-edited
- weighted influences: Apple Music web page (40%), Stained Glass Glow (25%), Snappy spring (20%), Evening Glass (15%)
- reference roles: real:met:cottier-stained-glass-window = base -> mood/texture/composition/brushwork/type feel/material feel; real:legacy:apple-music = base -> layout/navigation/density/components
- custom values: software-main = Apple Music web page (real:legacy:apple-music; Apple Music; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world = Stained Glass Glow (from real reference real:met:cottier-stained-glass-window, Architecture, open licence, exportable) [reference-led]; style-traits = Stained Glass Glow: style traits only, no colours. Source: artistic supplement. [supplement]; specific-choices = Source: user choices. Colours: Evening Glass (Yours); motion: Snappy spring; picture: Leaded stained glass; type/layout/material/effects: Layout, Material, Copy voice. [user-edit]; motion = Snappy spring at 80%. Motion only. [user-edit]; imagery = Leaded stained glass (imagery:real:cottier-stained-glass-window; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance = Evening Glass (Yours) template "Evening Glass"; locked roles: accent; colours are the user's own, style adds none [custom]; palette-locks = accent [user-edit]; colour-ground = #101820 [user-edit]; colour-surface = #18242E [user-edit]; colour-ink = #F4EFE6 [user-edit]; colour-soft = #C8D3DC [user-edit]; colour-accent = #E0A23C [user-edit]; colour-line = #3B4A5C [user-edit]; color-template = "Evening Glass" [custom]; copyVoice = Warm and plain, like a friend [custom]; sound-ban = coin-arcade [user-edit]; reject = Painted Trade Card [user-edit]; layout = Single Task Column (layouts:single-task) [locked] [user-edit]; material = Paper Grain (materials:paper-grain) [library]
- closest starting point: Stained Glass Glow is a closest starting point only; style traits only, colours and other parts stay as chosen.
- rejected choices: Deezer web page, Painted Trade Card, Tactile press
- provenance: design-flow, path:recommended, software-main:apple-music:base, artistic-supplement:world:stained-glass-glow:base, reference:real:met:cottier-stained-glass-window:base, reference:real:legacy:apple-music:base, motion:snappy-spring:full, palette:template, template:Evening Glass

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
- Palette: Evening Glass (Yours) (see Palette tokens and provenance).
- Type: Space Grotesk + IBM Plex Mono, monospace + system-ui (see Typography).
- Layout, material and motion: labelled default-clean rules.

## Provenance
- style.pack: Apple Music web page: Composed from Apple Music web page 40%, Stained Glass Glow 25%, Snappy spring 20%, Evening Glass 15%; reference roles … [default, default-clean:aesthetic]
- style.tokens: ground #101820, surface #18242E, ink #F4EFE6, soft #C8D3DC, accent #E0A23C, line #3B4A5C [default, default-clean:tokens]
- style.contrast: ink on ground 15.62:1; ink on surface 13.78:1; soft on surface 10.38:1; accent on ground 8.01:1 [default, default-clean:contrast]
- style.typography: Display: Space Grotesk (Check the font licence before shipping); Label: IBM Plex Mono, monospace (Check the font licence before shipping); B… [default, default-clean:typography]
- style.layout: Single Task Column: Single Task Column: One centred column holds a single task with one primary action and no side rail. single: structure: … [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Aesthetic selection: Stained Glass Glow (aesthetics:mus… [default, default-clean:rendering]
- style.motion: Snappy spring: 292ms cubic-bezier(0.34, 1.4, 0.64, 1) on transform, opacity; reduced-motion: Instant state change with a 120ms opacity cross… [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
