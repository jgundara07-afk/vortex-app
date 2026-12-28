# Vortex design

File: .vortex/DESIGN.md

Product: Crystal Quest Academy (working-title)
Style pack: pixel-16bit v1 — pixel-16bit style pack (explicit user look intent)

## Aesthetic
16-bit pixel platformer. 16-bit pixel platformer, lush cavern kingdom under the labeled mood assumption, warm light against deep teal and purple stone, red banners as focal accents, amber crystals, cream text panels. Rich but readable. One focal point per screen. Happy, not scary: friendly monsters, warm light, no horror palette.

## Palette tokens
- `--cavern-teal: #123B3C` — cavern ground and shadows
- `--dark-stone: #241B33` — scene base and panel ground
- `--purple-rock: #4B2E5F` — rock faces and secondary surfaces
- `--amber: #F2B544` — reward crystals and primary accent
- `--crystal-cyan: #62D6D0` — crystal glow and secondary accent
- `--banner-red: #C63B3B` — large banners, icons and focal accents only
- `--leaf-green: #58A65C` — foliage and success labels in large text only
- `--cream: #FFF1CF` — parchment text panels and body text on dark
- `--ink: #1D1626` — body text on cream and amber
- `--lavender: #D8CDE8` — soft text on dark stone

## Contrast pairs
- ink on cream: 15.68:1 — Body text on question parchment panels; WCAG AAA 7:1 or better for normal text.
- cream on dark-stone: 14.64:1 — Body text on dark panels; WCAG AAA 7:1 or better.
- lavender on dark-stone: 10.80:1 — Secondary text on dark stone; WCAG AAA 7:1 or better.
- cream on cavern-teal: 10.91:1 — Body text over cavern ground; WCAG AAA 7:1 or better.
- cream on purple-rock: 10.10:1 — Body text on rock surfaces; WCAG AAA 7:1 or better.
- amber on dark-stone: 8.96:1 — Accent labels and reward numbers; WCAG AAA 7:1 or better.
- ink on amber: 9.60:1 — Primary button label on amber; WCAG AAA 7:1 or better.
- crystal-cyan on cavern-teal: 7.02:1 — Crystal accents on ground; WCAG AAA 7:1 or better.
- cream on banner-red: 4.58:1 — Large text and non-text accents only, never body copy.
- ink on leaf-green: 5.88:1 — Large labels only.

## Typography
- Display: Press Start 2P (SIL Open Font License). Title, world names and victory only; minimum 20px; never body text; never long labels. Fallback: ui-monospace.
- Body: Nunito (SIL Open Font License). Weights 400 and 700; minimum 16px on phone; line height 1.5. Fallback: system-ui.
- Mono: IBM Plex Mono (SIL Open Font License). Rewards, quest numbers and concept codes. Fallback: ui-monospace.

## Layout
- Internal game resolution 480 by 270, integer-scaled to fit, letterboxed with cavern color. Desktop stage 16:9.
- Phone portrait stacks scene above answers without shrinking body text below 16px.
- HUD at edges. Question text in a cream parchment panel with ink text.
- Answer targets at least 48px tall, 8px minimum gap. Map nodes at least 56px touch targets.
- Spacing scale 4, 8, 12, 16, 24, 32px. Radius 8px panels, 4px tablets, pill only for progress gems.

## Rendering and material
- image-rendering: pixelated, nearest-neighbor everywhere, 16px tile grid, parallax layers at 0.2, 0.5 and 1.0 scroll factors.
- Animated water, torches, crystals, banners and guide idle. Scanlines optional, off by default. No blurry scaled sprites at any viewport.
- Limited-palette shading: each material gets base, shadow and highlight from the token set plus one darker and one lighter step. No smooth gradients, no glassmorphism, no generic glow.
- Light comes from crystals, torches and windows as deliberate pixel clusters. Dithering allowed for cavern depth and sky transitions.
- Panels use hard pixel edges, 2px borders and stepped shadows.

## Effects
- Ordered dithering for cavern depth and sky transitions, sprite bounce, coin pop and screen wipe. Dithering never sits under body text.
- Optional scanlines off by default with an off switch. No glass blur, no purple gradient, no generic bloom.

## Motion
- Squash and stretch on jumps, crystal sparkle, map node pulse, banner wave, guide celebration, screen wipe between worlds, reward tally count-up.
- Durations 180 to 350ms, easing cubic-bezier(.2,.8,.2,1). No flashing above 3 flashes per second.
- Reduced motion disables parallax, shake, wipe and count-up while preserving every state change and reward.

## Sound
- WebAudio chiptune theme, original melody in C major pentatonic over a I-V-vi-IV loop at 112 BPM, square-wave lead, triangle bass, noise-hat percussion, arpeggio layer.
- Layers unlock at subject milestones: bass at start, arpeggio after first quest, harmony after first relic. Eight effects: select, correct, wrong-kind, hint, crystal, relic, map unlock, victory, each under 600ms, synthesized from oscillators and noise buffers.
- No copied melodies or effects from any existing game. Mute and volume always reachable. Audio starts only after user interaction; blocked audio starts muted with a clear sound button and never fails the game.

## Asset pipeline
- All art is procedural code, so the one-day build never waits on external assets and never copies protected art.
- Tiles: 16 by 16px tiles drawn from a palette-indexed map in src/game/tiles.ts. Tile kinds: stone, stone-shadow, moss, crystal, banner, torch, water, bridge, door. Each tile is a 16 by 16 array of palette indices 0 to 9 mapping to the token palette, rendered to an offscreen canvas atlas at boot.
- Guide sprite: 32 by 32px, frames idle 2, celebrate 4, think 2, wave 2, drawn from palette-indexed arrays in src/game/sprites.ts. Friendly round monster with amber crystal antenna. Original design.
- Monsters and props: 16 by 16px, 2-frame idle each, same palette-index method. Crystal, relic, star and gem icons 16 by 16px.
- Backgrounds: three parallax layers generated from tile maps per world with world accent color swapped. No image files.
- Budget: zero raster image downloads. Atlas generated at boot under 50ms. Total JavaScript bundle under 600 KB gzipped, fonts under 180 KB, first playable screen under 2 seconds on a mid-tier phone connection.
- Fallback: if Canvas is unavailable, DOM tiles with CSS colors render the same layout and every control still works.

## References
- Krillion (named by the user; traits unknown). Traits known: no. Take short joyful quests, a friendly guide character, instant celebration and visible progress growth (editable assumption for Krillion; its traits were not supplied). If the user later supplies Krillion traits or images, replace this assumption and rerun only affected design and loop nodes. Do not invent facts about Krillion and do not copy its assets, characters, music or layouts. Do not clone: Never copy Krillion assets, characters, music, logos, maps or layouts.
- Valley of Bowser (late-game Super Mario World mood) (default mood assumption, not user intent). Traits known: no. Editable default mood: deep teal cavern, purple stone, amber light, red banners. Alternatives: bright meadow kingdom, sky observatory, undersea grotto. Adapt mood and craft only. Do not clone: Never copy Nintendo characters, sprites, music, logos, maps or level layouts.

## Bans
- No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults.
- Use the pixel display font for headings and HUD with readable sans for body text. No body text in the pixel display font. No tiny uppercase decorative labels.
- No copied Nintendo characters, sprites, music, logos, maps or level layouts.

## Screenshot checks
- Screenshots at 1440 and 375 show pixel tiles and sprites, limited palette, HUD and no blurry sprites.
- No glass, no smooth gradient, no generic card grid, no purple SaaS dashboard.
- Body text meets the listed contrast pairs and stays 16px or larger at 375px.

## Accessibility
- Canvas is decorative and aria-hidden. Every question, answer, hint and control is a real DOM element in logical focus order with visible focus rings.
- An aria-live="polite" region announces feedback, rewards and screen changes. Correct and wrong states use icon plus text plus color, never color alone.
- Colorblind-safe markers add shape coding to answer states. Text scales to 150 percent without overlap at 375px width. Touch targets at least 48px. Captions describe audio cues in the feedback panel.

## Design picks resolved by the style pack
- Base: Pixel 16-bit cavern (style pack)
- Colour: Cavern Kingdom (pixel-16bit, limited)
- Type: Press Start 2P + Nunito + IBM Plex Mono
- Material: Pixel tiles, hard edges and stepped shadows

## Provenance
- look.pixel-16bit: Simple pixel art at Super Nintendo or Sega Genesis peak: pixel tiles and sprites, limited palette, chunky HUD, pixel display type with reada… [explicit]
- assumption.mood: Visual mood default: an original 16-bit cavern kingdom of deep teal, purple stone, amber light, red banners, glowing crystals and friendly m… [default / assumption]
- style.pack: 16-bit pixel platformer: 16-bit pixel platformer, lush cavern kingdom under the labeled mood assumption, warm light against deep teal and pu… [style-pack, pixel-16bit:aesthetic]
- style.tokens: cavern-teal #123B3C, dark-stone #241B33, purple-rock #4B2E5F, amber #F2B544, crystal-cyan #62D6D0, banner-red #C63B3B, leaf-green #58A65C, c… [style-pack, pixel-16bit:tokens]
- style.contrast: ink on cream 15.68:1; cream on dark-stone 14.64:1; lavender on dark-stone 10.80:1; cream on cavern-teal 10.91:1; cream on purple-rock 10.10:… [style-pack, pixel-16bit:contrast]
- style.typography: Display: Press Start 2P (SIL Open Font License); Body: Nunito (SIL Open Font License); Mono: IBM Plex Mono (SIL Open Font License) [style-pack, pixel-16bit:typography]
- style.layout: Internal game resolution 480 by 270, integer-scaled to fit, letterboxed with cavern color. Desktop stage 16:9. Phone portrait stacks scene a… [style-pack, pixel-16bit:layout]
- style.rendering: image-rendering: pixelated, nearest-neighbor everywhere, 16px tile grid, parallax layers at 0.2, 0.5 and 1.0 scroll factors. Animated water,… [style-pack, pixel-16bit:rendering]
- style.motion: Squash and stretch on jumps, crystal sparkle, map node pulse, banner wave, guide celebration, screen wipe between worlds, reward tally count… [style-pack, pixel-16bit:motion]
- style.sound: WebAudio chiptune theme, original melody in C major pentatonic over a I-V-vi-IV loop at 112 BPM, square-wave lead, triangle bass, noise-hat … [style-pack, pixel-16bit:sound]
- style.bans: No glassmorphism, no smooth gradients, no generic glow, no generic SaaS cards, no dashboard defaults. Use the pixel display font for heading… [style-pack, pixel-16bit:bans]
