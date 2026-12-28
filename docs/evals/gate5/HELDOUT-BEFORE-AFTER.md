# Held-out 10: before and after Gate 5 turn 2

Lane: off. Built from Vortex rules. No model lane ran.

Before = committed turn 1 result (`turn1-results.json`). After = current run with the same seed. The turn 2 fixes were driven by dev-only regression briefs outside the 50.

| Brief | Score before | Score after | Gates before | Gates after | Classification before | Classification after | Failed gates after |
|---|---:|---:|---|---|---|---|---|
| tattoo-studio-booking | 100 | 100 | 28/28 | 28/28 | booking-service/workflow -> booking-service | booking-service/workflow -> booking-service | none |
| radio-station-library | 100 | 100 | 28/28 | 28/28 | music-library/player -> music-library | music-library/player -> music-library | none |
| spelling-bee-game | 100 | 100 | 29/29 | 29/29 | generic-web-app/crud-app -> generic-web-app (fallback) | generic-web-app/crud-app -> generic-web-app (fallback) | none |
| volunteer-shift-board | 100 | 100 | 28/28 | 28/28 | productivity-tracker/tracker -> generic-web-app (fallback) | productivity-tracker/tracker -> generic-web-app (fallback) | none |
| fantasy-series-tracker | 100 | 100 | 28/28 | 28/28 | productivity-tracker/tracker -> generic-web-app (fallback) | productivity-tracker/tracker -> generic-web-app (fallback) | none |
| community-cookbook | 100 | 100 | 28/28 | 28/28 | creative-editor/editor -> generic-web-app (fallback) | creative-editor/editor -> generic-web-app (fallback) | none |
| community-garden-supper | 100 | 100 | 28/28 | 18/18 | social-community/feed -> generic-web-app (fallback) | non-software/non-software -> generic-web-app (fallback) | none |
| architecture-studio-portfolio | 100 | 100 | 28/28 | 28/28 | portfolio-content/crud-app -> generic-web-app (fallback) | portfolio-content/crud-app -> generic-web-app (fallback) | none |
| wedding-rsvp | 100 | 100 | 28/28 | 28/28 | music-library/player -> music-library | productivity-tracker/tracker -> generic-web-app (fallback) | none |
| farm-produce-box | 100 | 100 | 28/28 | 28/28 | commerce-store/storefront -> generic-web-app (fallback) | commerce-store/storefront -> generic-web-app (fallback) | none |

## Score changes

No held-out score changed. All 10 held-out briefs scored 100 before and after.

## Classification and gate changes

- community-garden-supper: classification social-community/feed -> non-software/non-software (generic-web-app -> generic-web-app); gates 28/28 -> 18/18.
- wedding-rsvp: classification music-library/player -> productivity-tracker/tracker (music-library -> generic-web-app); gates 28/28 -> 28/28.

## Held-out pass count after

Pass 10/10, mean 100, failures 0.
