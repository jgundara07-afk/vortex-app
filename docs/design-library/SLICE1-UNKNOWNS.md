# Slice 1 unknowns and assumption ledger

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Written before code.

## Blocking unknowns

None block Slice 1 code. The slice does not need external assets, provider access, or rights clearance.

## Labeled assumptions

| ID | Assumption | Owner | Reason | Affected requirement IDs | Reversal path |
|---|---|---|---|---|---|
| A1 | The attached `delta.md` equals the vault brief at commit `d0e75ba`. The local vault checkout does not contain that commit. | Jatin / Freebuff | The attachment has 56,429 chars and sections 1-15 matching the kickoff. | S1-01 to S1-25 | If the vault copy differs, re-read the vault file and run a delta-only correction against this matrix. |
| A2 | Current bundled record counts come from live source data, not the prose approximation. The delta calls the current total “roughly 145”; live data gives 149 raw records. | Freebuff | 13 + 13 + 36 + 13 + 13 + 13 + 13 + 13 + 5 + 1 + 16 = 149. Sound has 5 non-default packs. Delta says “about 6”; the live scan wins. | S1-02, S1-08 | If Jatin defines current differently, change the registry mapping and regenerate the manifest; the 679 pilot denominator does not change. |
| A3 | Current bundled records are not quality-gated options. They have no product-archetype preview yet. | Freebuff | Delta section 4 requires a preview asset or deterministic preview renderer on an archetype. No such Slice 1 preview exists. | S1-02, S1-19 | Add previews in later slices and regenerate the manifest; quality-gated count will rise from 0. |
| A4 | Text reference fixtures in the 13 style packs are not image-backed references. They count only as current text fixture records. | Freebuff | Delta section 5 says references are a visual repository, not text fixtures. | S1-02, S1-04 | Build Slice 3 image records with rights; replace fixture count. |
| A5 | Legacy 71 library cards and 16 taste cards stay disconnected and count as 0 integrated options. | Freebuff | Delta section 2 says legacy cards count only after migration and quality gate. | S1-04, S1-19 | Migrate later after rights, preview, trait, and quality-gate checks; ledger tracks each card. |
| A6 | A skipped name uses the compiler working title and a `skipped` provenance. Readback labels it as a working title. | Freebuff | Delta section 9 allows working-title or skipped provenance and requires working-title readback on skip. | S1-05, S1-12, S1-13 | Change provenance mapping if Jatin wants `working-title` instead of `skipped` for an explicit Skip action. |
| A7 | “Revert” on a specifics conflict removes the conflicting clause from the specifics answer while keeping the earlier ban or locked choice. | Freebuff | Explicit bans outrank new specifics in delta section 7; revert must undo the incoming change, not silently drop the ban. | S1-15 | Change the revert helper and readback button if Jatin wants the opposite precedence flow. |
| A8 | Existing style packs can be mapped to current aesthetics/palettes/type/layout/material/motion/effects/sound data, but they do not yet satisfy the canonical 50-aesthetic quality gate. | Freebuff | Slice 2 owns the canonical 50. Slice 1 only generates truth counts. | S1-02, S1-19 | Map packs explicitly in Slice 2, add deep records and previews. |
| A9 | Screenshot baselines are proposed by Buffy and await Jatin visual approval. | Jatin | Delta section 15.3 says Buffy alone cannot approve taste baselines. | S1-11, S1-23 | Jatin approves or rejects baseline files; correction is delta-only. |

## Deferred unknowns

| ID | Deferred item | Reason | Affected requirement IDs | Revisit slice |
|---|---|---|---|---|
| D1 | Only affected compiler stages rerun after closing edits. | Slice 1 has no stage cache. Compiler is pure and recomputes all outputs deterministically. | S1-17 | Slice 6 compiler integration |
| D2 | Repo-name overwrite confirmation and trademark/domain checks. | Slice 1 UI does not write repo folders or make trademark/domain claims. | S1-18 | Slice 6 compiler integration |
| D3 | Full filtering of unselected library options from builder prompts. | Slice 1 adds DesignGraph state fields and provenance only; option selection UI arrives in later slices. | S1-20 | Slice 6 |
| D4 | Product-archetype preview renderer for all options. | Required by quality gate but belongs to later library slices and visual preview work. | S1-02, S1-19 | Slice 2 / Slice 5 |
| D5 | Rights acquisition for legacy images and community cards. | No rights basis exists in data; cannot invent it. | S1-04 | Slice 3 (references), later for cards |

## Invented data rule

No invented references, rights, counts, provider behavior, or visual quality are used as assumptions. Missing previews and unknown rights are recorded as failures, not hidden.
