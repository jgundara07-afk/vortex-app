# Galaxy Music Library proof fixture

This folder is the visual proof for the V13 design quality gate (slice 4).

- `before.html` is the first-pass screen: generic Inter, filler copy, constellation lines across the table, repeated covers, gradient glow.
- `after.html` is the screen rebuilt from the Galaxy reference pack: muted dark purple tokens (#120E1E ground, #1B1530 surface, #241B42 raised, #F4F0FF ink, #A99BC7 soft, #7B2D8E accent, #A855F7 bright active only, #332A52 line), Space Grotesk + IBM Plex Mono, tactile star depth behind solid panels, six varied original covers, List Library primary, no filler copy, no constellation lines across text.
- `fonts/` holds local woff2 files for Space Grotesk and IBM Plex Mono (Google Fonts, open licence) and `Inter.ttf` used only by the before page.
- `covers/` holds the two reference screenshots used by the before page only. The after page draws six original inline SVG covers.

Capture command (from the repo root):

```
FONTCONFIG_FILE=/tmp/pwfonts/fonts.conf LD_LIBRARY_PATH=/tmp/pwlibs/usr/lib/x86_64-linux-gnu node scripts/v13-galaxy-proof.mjs
```

On a normal desktop with Playwright browsers installed, `node scripts/v13-galaxy-proof.mjs` is enough. This fixture is a proof artifact for the design quality gate. The product screen itself is built by a coding agent from `.vortex/VORTEX-PROMPT.md`.
