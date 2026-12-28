# Slice 2 unknowns and assumption ledger

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Written before code.

## Blocking unknowns

None block code. The slice uses authored data, system font stacks, procedural CSS/SVG previews and no external assets, network access or provider keys. No rights conflict exists because no third-party asset or font file is added.

## Labeled assumptions

| ID | Assumption | Owner | Reason | Affected IDs | Reversal path |
|---|---|---|---|---|---|
| S2-A1 | The delta file `DESIGN-LIBRARY-COMPLETION-DELTA.md` section 10/14/15 is not in this workspace. The Slice 2 scope and binding rules in Jatin's message are the contract. | Jatin / Freebuff | Slice 1 used an attached copy; that attachment is not on disk now. The request quotes the section 10 scope and binding rules in full enough to build. | S2-01 to S2-22 | If the vault copy has extra rows, run a delta-only correction against the matrix; do not silently widen scope. |
| S2-A2 | Typography pairings use system font stacks with explicit OS licence text and 0 KB loading cost. No downloadable font is named as a shipped asset. | Freebuff | Binding rule: naming a font without availability or licence proof fails. System fallback is real and available offline. | S2-02, S2-15 | If a later slice bundles open-licence web fonts, add measured loading cost and specimen proof before changing these cards. |
| S2-A3 | All Slice 2 previews are deterministic procedural previews (`kind: 'procedural'`) on the named `calm-booking` archetype with the same five content fields: brand, service, time, price, action. | Freebuff | Rule requires previews on named product archetypes with the same content, not generic mocks. No image assets exist for these options. | S2-05, S2-12, S2-16 | Replace procedural previews with image-backed or rendered snapshots in a later pass; keep the same archetype content. |
| S2-A4 | The 25 integrated library/taste cards are newly authored repo integration cards. The 16 legacy taste cards and 71 legacy reference cards remain disconnected with 0 integrated. | Freebuff | Legacy cards need rights, preview, trait and quality-gate checks. Most legacy taste cards have unknown rights. Authoring new cards avoids inventing rights or counting legacy cards early. | S2-10 | Migrate legacy cards one by one after rights confirmation; then replace authored cards or add past 25 as the manifest requires. |
| S2-A5 | Palette category is out of scope in Slice 2 even though palette tokens are part of the option schema. Palette presets stay 13 raw / 0 quality-gated. | Jatin (message) | User said palettes are Slice 4; do not start palette controls. | S2-17 | Slice 4 adds 100 role-complete palette presets with contrast and surface previews. |
| S2-A6 | "Compiled" for a selected library option means it enters `DesignGraph.selected`, `DesignGraph.locked` when locked, `DesignGraph.provenance`, `DesignGraph.librarySelections`, and the prompt design section. It does not yet filter unselected options from the rest of the compiler. | Freebuff | Delta S1-20 filtering is deferred to Slice 6; Slice 2 adds selection/lock compile path only. | S2-14 | Slice 6 extends compiler selection to exclude unselected library options. |
| S2-A7 | Screenshot baselines are proposed by Buffy and await Jatin's visual approval. | Jatin | Delta section 15.3 says Buffy alone cannot approve taste baselines. | S2-20 | Jatin approves or rejects; corrections are delta-only. |
| S2-A8 | Search matching is case-insensitive substring over name, trait, plain effect, tokens and compatibility mood; filters are mood and performance cost, with an all option. | Freebuff | Scope says search and filters work per category; it does not name specific filter fields. | S2-18 | Extend filter fields if the delta copy names more filters. |

## Deferred items

| ID | Deferred item | Reason | Revisit slice |
|---|---|---|---|
| S2-D1 | 100 palette presets, role-complete palette tokens, contrast calculation and surface preview controls | Explicitly Slice 4; user said do not start palette controls here | Slice 4 |
| S2-D2 | 200 image-backed references and legacy reference migration | Slice 3 owns references | Slice 3 |
| S2-D3 | 60 component recipes and 30 imagery styles | Slice 6 owns components and imagery | Slice 6 |
| S2-D4 | Full compiler filtering of unselected library options, incremental rerun, repo overwrite/trademark checks | Slice 6 own compiler integration | Slice 6 |
| S2-D5 | Bundled web-font loading with measured byte cost | This slice uses system fonts only; no font files are added | later pass if Jatin asks |

## Invented data rule

No invented rights, references, provider behaviour, user counts or visual quality claims. Every count comes from the data modules and is regenerated in `count-manifest.json`.
