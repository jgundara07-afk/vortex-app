# Contract changes before Slice 1 implementation finished

Built from Vortex rules. No model lane ran.

## Change 1: current raw record total 150 to 149; sound 6 to 5

- Date: 2026-12-28.
- Reason: the first contract draft used 6 sound packs because the delta table says “about 6”. A live scan of `SHIPPED_STYLE_PACK_IDS` showed 5 packs with non-default sound rules: `pixel-16bit`, `analog-hardware`, `bright-playful`, `cinematic`, `retro-computer`. `handmade` uses the shared “No audio by default” rule. The data count is 149 raw records, not 150. The pilot denominator stays 679.
- Affected requirement IDs: S1-02 (manifest current count), S1-08 (completion guard), A2 (unknowns ledger).
- Test changes: `tests/design-library-slice1.test.ts` expects sound 5 and current total 149, and `buildCurrentOptions()` length 149. No completion denominator changed.
- Disclosure: repeated in `SLICE1-CHECKPOINT.md` and final report.
