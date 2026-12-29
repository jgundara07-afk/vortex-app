# Vortex design

File: .vortex/DESIGN.md

Product: Galaxy Library (explicit)
Style pack: default-clean v1 — default-clean style pack (labelled default; no explicit style pack matched, following your picks)

## Aesthetic
SoundCloud web page. Composed from SoundCloud web page 40%, Calm fade 20%, Five-color scheme 40%; reference roles real:legacy:soundcloud role base -> layout/navigation/density/components; custom values software-main: SoundCloud web page (real:legacy:soundcloud; SoundCloud; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: From scratch: no preset world chosen; every part picked by the user [user-edit]; style-traits: None chosen. The supplement is optional. [user-edit]; specific-choices: Source: user choices. Colours: Started from scratch: your colors; motion: Calm fade; picture: Iridescent glass still; type/layout/material/effects: Layout, Copy voice. [user-edit]; motion: Calm fade at 50%. Motion only. [user-edit]; imagery: Iridescent glass still (imagery:real:tiffany-favrile-vase; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Started from scratch: your colors; locked roles: none; colours are the user's own, style adds none [user-edit]; palette-locks: none [user-edit]; colour-ground: #F7F6F2 [user-edit]; colour-surface: #FFFFFF [user-edit]; colour-ink: #1E1E1E [user-edit]; colour-soft: #595959 [user-edit]; colour-accent: #2F5D8A [user-edit]; colour-line: #D8D6D0 [user-edit]; copyVoice: Plain and kind [custom]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [library]. Closest canonical starting suggestion only: Default clean look from your picks (Galaxy Night). Not one canonical aesthetic.

## Palette tokens
- `--ground: #F7F6F2` — ground (custom hex)
- `--surface: #FFFFFF` — surface (custom hex)
- `--ink: #1E1E1E` — ink (custom hex)
- `--soft: #595959` — soft (custom hex)
- `--accent: #2F5D8A` — accent (custom hex)
- `--line: #D8D6D0` — line (custom hex)

## Palette provenance
- ground: #F7F6F2 — explicit (Started from scratch: your colors: ground #F7F6F2)
- surface: #FFFFFF — explicit (Started from scratch: your colors: surface #FFFFFF)
- ink: #1E1E1E — explicit (Started from scratch: your colors: ink #1E1E1E)
- soft: #595959 — explicit (Started from scratch: your colors: soft #595959)
- accent: #2F5D8A — explicit (Started from scratch: your colors: accent #2F5D8A)
- line: #D8D6D0 — explicit (Started from scratch: your colors: line #D8D6D0)

## Contrast pairs
- ink on ground: 15.42:1 — Body text on the page ground; target 4.5:1 or better.
- ink on surface: 16.67:1 — Body text on panels; target 4.5:1 or better.
- soft on surface: 7.00:1 — Secondary text; target 4.5:1 or better.
- accent on ground: 6.36:1 — Accent labels and focus ring; large or icon weight below 4.5:1.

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
- Custom composition (section 16): origin from-scratch via from-scratch + hand-edited; weighted influences: SoundCloud web page 40%, Calm fade 20%, Five-color scheme 40%; reference roles: real:legacy:soundcloud role base -> layout/navigation/density/components; custom values: software-main: SoundCloud web page (real:legacy:soundcloud; SoundCloud; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world: From scratch: no preset world chosen; every part picked by the user [user-edit]; style-traits: None chosen. The supplement is optional. [user-edit]; specific-choices: Source: user choices. Colours: Started from scratch: your colors; motion: Calm fade; picture: Iridescent glass still; type/layout/material/effects: Layout, Copy voice. [user-edit]; motion: Calm fade at 50%. Motion only. [user-edit]; imagery: Iridescent glass still (imagery:real:tiffany-favrile-vase; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance: Started from scratch: your colors; locked roles: none; colours are the user's own, style adds none [user-edit]; palette-locks: none [user-edit]; colour-ground: #F7F6F2 [user-edit]; colour-surface: #FFFFFF [user-edit]; colour-ink: #1E1E1E [user-edit]; colour-soft: #595959 [user-edit]; colour-accent: #2F5D8A [user-edit]; colour-line: #D8D6D0 [user-edit]; copyVoice: Plain and kind [custom]; reject: Painted Trade Card [user-edit]; layout: Single Task Column (layouts:single-task) [library]. Rejected choices: Painted Trade Card, Tactile press. No preset: composed from your own choices. Nothing was snapped to a preset. Nearest canonical packs are suggestions only, not the project aesthetic.
- Material: solid muted panels with a 1px #2A2738 line and radius 8px. No glass blur or generic glow.

## Effects
- No decorative effect stack. One accent per screen. Focus ring visible on every control.

## Motion
- Calm fade: 250ms cubic-bezier(0.22, 0.61, 0.36, 1) on transform, opacity; reduced-motion: No motion; swap content instantly with a 1px focus ring change.. A short opacity fade softens an instant swap without moving layout.
- duration: 250ms
- easing: cubic-bezier(0.22, 0.61, 0.36, 1)
- distance: 8px
- stagger: 40ms
- trigger: screen mount and list refresh
- interruption: finish current fade, then start the next from current opacity
- reduced-motion: No motion; swap content instantly with a 1px focus ring change.
- property: transform, opacity

## Sound
- No audio by default. If sound is added later it starts only after a user action, with mute first-class.

## Library selections
- Calm fade (motion:quick-fade, motion, locked): Calm fade at 50%: duration: 250ms; easing: cubic-bezier(0.22, 0.61, 0.36, 1); distance: 8px; stagger: 40ms; trigger: screen mount and list refresh; interruption: finish current fade, then start the next from current opacity; reduced-motion: No motion; swap content instantly with a 1px focus ring change.; property: transform, opacity. Used for Screen entry, list refresh, dialog open. Motion only: type, layout, material and colours stay as chosen. Banned: Never loop on idle content; never fade text during typing..
- Single Task Column (layouts:single-task, layouts, selected): One centred column holds a single task with one primary action and no side rail.

## Reference selections and roles
- SoundCloud web page (real:legacy:soundcloud) — role base; commercial-screenshot; inspiration only

### Reference composition (section 16)
- colour: SoundCloud web page: palette anchors #FFFFFF / #AAAAAA / #A855F7 / #FFFFFF
- type: SoundCloud web page: Söhne display at 28px with Söhne body at 19px
- layout: SoundCloud web page: Waveform player above track list and artist card
- material: SoundCloud web page: flat web surfaces, 24px corners, 36px buttons
- motion: SoundCloud web page: none measured beyond the page styles; none
- mechanics: SoundCloud web page: Waveform, play control, track row, artist header — Waveform player above track list and artist card
- role weights: real:legacy:soundcloud=1
- rejected: none
- preset identity required: no; roles compose traits; adapt, never clone.

## Locked axes
- motion: Calm fade (motion:quick-fade) — replace via replace:locked-motion

## Custom composition (section 16)
- origin: from-scratch via from-scratch + hand-edited
- weighted influences: SoundCloud web page (40%), Calm fade (20%), Five-color scheme (40%)
- reference roles: real:legacy:soundcloud = base -> layout/navigation/density/components
- custom values: software-main = SoundCloud web page (real:legacy:soundcloud; SoundCloud; Wide screenshot, 1280px; inspiration only, exportable false). Character: layout and player placement. Source: software main suggestion. [software-main]; aesthetic-world = From scratch: no preset world chosen; every part picked by the user [user-edit]; style-traits = None chosen. The supplement is optional. [user-edit]; specific-choices = Source: user choices. Colours: Started from scratch: your colors; motion: Calm fade; picture: Iridescent glass still; type/layout/material/effects: Layout, Copy voice. [user-edit]; motion = Calm fade at 50%. Motion only. [user-edit]; imagery = Iridescent glass still (imagery:real:tiffany-favrile-vase; CC0 1.0 (The Met Open Access, public domain)) [user-edit]; palette-provenance = Started from scratch: your colors; locked roles: none; colours are the user's own, style adds none [user-edit]; palette-locks = none [user-edit]; colour-ground = #F7F6F2 [user-edit]; colour-surface = #FFFFFF [user-edit]; colour-ink = #1E1E1E [user-edit]; colour-soft = #595959 [user-edit]; colour-accent = #2F5D8A [user-edit]; colour-line = #D8D6D0 [user-edit]; copyVoice = Plain and kind [custom]; reject = Painted Trade Card [user-edit]; layout = Single Task Column (layouts:single-task) [library]
- closest starting point: No preset: composed from your own choices. Nothing was snapped to a preset.
- rejected choices: Painted Trade Card, Tactile press
- provenance: design-flow, path:from-scratch, software-main:soundcloud:base, reference:real:legacy:soundcloud:base, motion:calm-fade:full, palette:custom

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
- Palette: Started from scratch: your colors (see Palette tokens and provenance).
- Type: Space Grotesk + IBM Plex Mono, monospace + system-ui (see Typography).
- Layout, material and motion: labelled default-clean rules.

## Provenance
- style.pack: SoundCloud web page: Composed from SoundCloud web page 40%, Calm fade 20%, Five-color scheme 40%; reference roles real:legacy:soundcloud rol… [default, default-clean:aesthetic]
- style.tokens: ground #F7F6F2, surface #FFFFFF, ink #1E1E1E, soft #595959, accent #2F5D8A, line #D8D6D0 [default, default-clean:tokens]
- style.contrast: ink on ground 15.42:1; ink on surface 16.67:1; soft on surface 7.00:1; accent on ground 6.36:1 [default, default-clean:contrast]
- style.typography: Display: Space Grotesk (Check the font licence before shipping); Label: IBM Plex Mono, monospace (Check the font licence before shipping); B… [default, default-clean:typography]
- style.layout: Readable single flow at 1440 and 375: max-width 1120px, 24px gutter, 32px page padding on phone. One primary action per screen. Panels use r… [default, default-clean:layout]
- style.rendering: Crisp text and borders; no blur, no image distortion, no horizontal scroll at 375px. Custom composition (section 16): origin from-scratch vi… [default, default-clean:rendering]
- style.motion: Calm fade: 250ms cubic-bezier(0.22, 0.61, 0.36, 1) on transform, opacity; reduced-motion: No motion; swap content instantly with a 1px focus… [default, default-clean:motion]
- style.sound: No audio by default. If sound is added later it starts only after a user action, with mute first-class. [default, default-clean:sound]
- style.bans: No purple-blue gradients, glassmorphism, glow effects, emoji icons or placeholder copy. No generic SaaS filler blocks, fake metrics or cards… [default, default-clean:bans]
