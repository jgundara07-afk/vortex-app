# Fourth packet stage zero: asset truth preflight

Date: 2026-12-30 · Repo: jgundara07-afk/vortex-app at head 94326a0 · Scope: stage zero only, before any interface work.

## Verdict

**STOP at stage zero.** Eligible evidence (close application screen, partial application crop or public catalogue) is **10 of 71** pictures. Marketing landing pages, store pages and brand pages make up 61 of 71 and cannot occupy an application main slot.

- Insufficient shapes: music, booking, learning, dashboard, editor.
- Commerce: 4 eligible catalogues (steam, gog, itch, native-instruments); 0 cart, checkout or product detail application screens. Treated as catalogue-level only.

## Exact counts by surface class (all 71)

| Surface class | Count | Main-slot eligible |
| --- | ---: | --- |
| close application screen | 4 | yes, shape-restricted |
| partial application crop | 0 | yes, shape-restricted |
| public catalogue | 6 | yes, shape-restricted |
| logged out product page | 0 | no, browse-only demoted |
| marketing landing page | 56 | no, browse-only demoted |
| store page | 1 | no, browse-only demoted |
| brand page | 4 | no, browse-only demoted |
| documentation | 0 | no, browse-only demoted |
| press image | 0 | no, browse-only demoted |
| app store image | 0 | no, browse-only demoted |
| unusable | 0 | no, browse-only demoted |
| **Total** | **71** | **10 eligible / 61 browse-only demoted** |

Eligibility counts: eligible-main-slot 10, browse-only-demoted 61, ineligible 0. Narrow portrait: 7 (cash-app, flighty, wise, uber, airbnb, strava, headspace). Seasonal or campaign flag: 6 (patagonia, allbirds, apple-music, ableton, playstation, its-nice-that). Duplicate rate: 0 of 71 (0%), no exact sha256 duplicate, minimum perceptual dHash Hamming distance 10. Rights: all 71 inspiration-only, exportable false, none cleared for export.

## Eligible evidence by acceptance shape

| Prompt shape | Eligible application screens | Eligible catalogues | Sufficient? | Note |
| --- | --- | --- | --- | --- |
| music | 1 (apple-music) | 1 (native-instruments) | no | Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options. |
| booking | 0 | 0 | no | Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options. |
| learning | 0 | 0 | no | Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options. |
| dashboard | 0 | 0 | no | Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options. |
| editor | 0 | 0 | no | Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options. |
| commerce | 0 | 4 (native-instruments, steam, itch, gog) | catalogue only | Catalogue evidence exists; still no cart, checkout or product detail application screen. |

Note: airbnb is a logged-out mobile travel stay browse and is not counted as a booking-flow screen. its-nice-that is an editorial article feed and is not counted as an editor.

## Seed category (harvest intent) against picture surface class

| Seed category | Surface classes found in the pictures |
| --- | --- |
| landing | marketing landing page 7 |
| dashboard | marketing landing page 7 |
| booking | marketing landing page 7 |
| commerce | marketing landing page 3, brand page 3, store page 1 |
| social | close application screen 2, marketing landing page 5 |
| music | marketing landing page 6, close application screen 1, public catalogue 1 |
| game | public catalogue 3, marketing landing page 3, brand page 1 |
| portfolio | marketing landing page 5, public catalogue 2 |
| tool | marketing landing page 7 |
| mobile | marketing landing page 6, close application screen 1 |

## Current ranker snapshot (not repaired; stage 3 not started)

| Prompt | Top five today (surface class) |
| --- | --- |
| music | deezer (marketing landing page), apple-music (close application screen), soundcloud (marketing landing page), bandlab (marketing landing page), audius (marketing landing page) |
| booking | cal (marketing landing page), calendly (marketing landing page), fresha (marketing landing page), booksy (marketing landing page), resy (marketing landing page) |
| learning | steam (public catalogue), itch (public catalogue), playstation (marketing landing page), roblox (marketing landing page), riot (brand page) |
| dashboard | posthog (marketing landing page), mixpanel (marketing landing page), vercel (marketing landing page), raycast (marketing landing page), plausible (marketing landing page) |
| editor | airtable (marketing landing page), github (marketing landing page), obsidian (marketing landing page), zed (marketing landing page), vercel (marketing landing page) |
| commerce | patagonia (brand page), shopify (marketing landing page), allbirds (brand page), gymshark (store page), glossier (brand page) |

## Missing shapes

- **music**: 1 eligible application screens, 1 eligible catalogues.
- **booking**: 0 eligible application screens, 0 eligible catalogues.
- **learning**: 0 eligible application screens, 0 eligible catalogues.
- **dashboard**: 0 eligible application screens, 0 eligible catalogues.
- **editor**: 0 eligible application screens, 0 eligible catalogues.

## Lawful sourcing options

1. Owned captures of open-source applications run in this workspace (no access control bypass, no private data): e.g. music library Navidrome or Jellyfin; booking Cal.com self-hosted; dashboard Grafana, Metabase or Apache Superset; editor Penpot, Excalidraw, tldraw or Code-OSS; learning game GCompris, Kolibri or Sugar Labs. Rights basis would be: own capture on own instance, project licence named per app, no trademark use.
2. User-supplied owned references from Jatin: his own screenshots or account captures with written permission for in-product display and export.
3. First-party press or media kits that explicitly permit in-product embedding and redistribution (not editorial-only); none is in this repo today.
4. Licensed screenshot or stock libraries with an explicit licence covering display in a product (Mobbin, Refero, Cosmos, Awwwards and 60fps stay discovery and private research only and must not be harvested).
5. Keep labelled sourcing slots with countsAsReal=false; slots never count as real references.

## Decision needed from Jatin

1. Choose the sourcing route for the missing shapes: owned open-source captures in this cloud Linux workspace (fastest, no third-party permission needed), Jatin user-supplied captures, or first-party press-kit permissions.
2. Decide how many eligible pictures per shape are enough for a packet (proposed minimum: 3 close application screens per shape for music, booking, dashboard, editor, learning, plus 2 cart or checkout screens for commerce).
3. Decide whether the 61 marketing, store and brand pictures stay in the software lane as browse-only demoted references or are removed from the design flow until replaced.
4. Rights question: the recorded licence says trait picking only; in-product display (bundled display) of these 71 public-page screenshots is not documented. Decide whether to keep them as inspiration-only display or replace them with owned captures.

## All 71 records

Full field-level records (25 fields each): `docs/design-flow/preflight-asset-truth.json`. Contact sheets: `docs/design-flow/contact-sheets/preflight-*.jpg`.

| Slug | Surface class | Eligibility | Size | Campaign | Source URL |
| --- | --- | --- | --- | --- | --- |
| stripe | marketing landing page | browse-only-demoted | 1280x800 | no | https://stripe.com |
| vercel | marketing landing page | browse-only-demoted | 1280x800 | no | https://vercel.com |
| framer | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.framer.com |
| raycast | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.raycast.com |
| notion | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.notion.com |
| figma | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.figma.com |
| ramp | marketing landing page | browse-only-demoted | 1280x800 | no | https://ramp.com |
| plausible | marketing landing page | browse-only-demoted | 1280x800 | no | https://plausible.io |
| posthog | marketing landing page | browse-only-demoted | 1280x800 | no | https://posthog.com |
| metabase | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.metabase.com |
| supabase | marketing landing page | browse-only-demoted | 1280x800 | no | https://supabase.com |
| retool | marketing landing page | browse-only-demoted | 1280x800 | no | https://retool.com |
| mixpanel | marketing landing page | browse-only-demoted | 1280x800 | no | https://mixpanel.com |
| airtable | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.airtable.com |
| cal | marketing landing page | browse-only-demoted | 1280x800 | no | https://cal.com |
| calendly | marketing landing page | browse-only-demoted | 1280x800 | no | https://calendly.com |
| fresha | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.fresha.com |
| booksy | marketing landing page | browse-only-demoted | 1280x800 | no | https://booksy.com |
| mindbody | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.mindbodyonline.com |
| resy | marketing landing page | browse-only-demoted | 1280x800 | no | https://resy.com |
| square-appointments | marketing landing page | browse-only-demoted | 1280x800 | no | https://squareup.com/us/en/appointments |
| shopify | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.shopify.com |
| gumroad | marketing landing page | browse-only-demoted | 1280x800 | no | https://gumroad.com |
| patagonia | brand page | browse-only-demoted | 1280x800 | yes | https://www.patagonia.com.au/ |
| allbirds | brand page | browse-only-demoted | 1280x800 | yes | https://www.allbirds.com |
| gymshark | store page | browse-only-demoted | 1280x800 | no | https://www.gymshark.com |
| glossier | brand page | browse-only-demoted | 1280x800 | no | https://www.glossier.com |
| bigcommerce | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.bigcommerce.com |
| bluesky | close application screen | eligible-main-slot | 1280x800 | no | https://bsky.app |
| substack | marketing landing page | browse-only-demoted | 1280x800 | no | https://substack.com |
| discord | marketing landing page | browse-only-demoted | 1280x800 | no | https://discord.com |
| pinterest | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.pinterest.com |
| mastodon | marketing landing page | browse-only-demoted | 1280x800 | no | https://joinmastodon.org |
| tumblr | close application screen | eligible-main-slot | 1280x800 | no | https://www.tumblr.com |
| linkedin | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.linkedin.com |
| deezer | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.deezer.com |
| apple-music | close application screen | eligible-main-slot | 1280x800 | yes | https://music.apple.com |
| soundcloud | marketing landing page | browse-only-demoted | 1280x800 | no | https://soundcloud.com |
| bandlab | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.bandlab.com |
| audius | marketing landing page | browse-only-demoted | 1280x800 | no | https://audius.co |
| splice | marketing landing page | browse-only-demoted | 1280x800 | no | https://splice.com |
| ableton | marketing landing page | browse-only-demoted | 1280x800 | yes | https://www.ableton.com |
| native-instruments | public catalogue | eligible-main-slot | 1280x800 | no | https://www.native-instruments.com/en/catalog/ |
| steam | public catalogue | eligible-main-slot | 1280x800 | no | https://store.steampowered.com/search/?filter=topsellers |
| itch | public catalogue | eligible-main-slot | 1280x800 | no | https://itch.io/games |
| playstation | marketing landing page | browse-only-demoted | 1280x800 | yes | https://www.playstation.com |
| roblox | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.roblox.com |
| riot | brand page | browse-only-demoted | 1280x800 | no | https://www.riotgames.com |
| gog | public catalogue | eligible-main-slot | 1280x800 | no | https://www.gog.com/en/games |
| xbox | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.xbox.com/en-US/games |
| savee | marketing landing page | browse-only-demoted | 1280x800 | no | https://savee.it |
| dribbble | marketing landing page | browse-only-demoted | 1280x800 | no | https://dribbble.com |
| onepagelove | marketing landing page | browse-only-demoted | 1280x800 | no | https://onepagelove.com |
| are-na | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.are.na |
| cosmos | marketing landing page | browse-only-demoted | 1280x800 | no | https://www.cosmos.so |
| godly | public catalogue | eligible-main-slot | 1280x800 | no | https://godly.website |
| its-nice-that | public catalogue | eligible-main-slot | 1280x800 | yes | https://www.itsnicethat.com |
| github | marketing landing page | browse-only-demoted | 1280x800 | no | https://github.com |
| obsidian | marketing landing page | browse-only-demoted | 1280x800 | no | https://obsidian.md |
| vscode | marketing landing page | browse-only-demoted | 1280x800 | no | https://code.visualstudio.com |
| zed | marketing landing page | browse-only-demoted | 1280x800 | no | https://zed.dev |
| opencode | marketing landing page | browse-only-demoted | 1280x800 | no | https://opencode.ai |
| freebuff | marketing landing page | browse-only-demoted | 1280x800 | no | https://freebuff.com |
| linear | marketing landing page | browse-only-demoted | 1280x800 | no | https://linear.app |
| cash-app | marketing landing page | browse-only-demoted | 860x1864 | no | https://cash.app |
| flighty | marketing landing page | browse-only-demoted | 860x1864 | no | https://flighty.com |
| wise | marketing landing page | browse-only-demoted | 860x1864 | no | https://wise.com |
| uber | marketing landing page | browse-only-demoted | 860x1864 | no | https://www.uber.com |
| airbnb | close application screen | eligible-main-slot | 860x1864 | no | https://www.airbnb.com |
| strava | marketing landing page | browse-only-demoted | 860x1864 | no | https://www.strava.com |
| headspace | marketing landing page | browse-only-demoted | 860x1864 | no | https://www.headspace.com |

