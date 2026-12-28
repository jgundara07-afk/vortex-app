# Delta turn A: unknowns and assumption ledger (written before code)

Built from Vortex rules. No model lane ran.

Date: 2026-12-28.

## Blocking unknowns

None.

## Labeled assumptions

| ID | Assumption | Owner | Reason | Affected IDs | Reversal path |
|---|---|---|---|---|---|
| DA-A1 | Screenshot capture uses the chat preview browser over CDP because local Playwright Chromium cannot launch (missing `libglib-2.0.so.0`). Browser checks and captures are live against the Vite preview on port 3006. | Freebuff | Same environment limit as Slice 2; preview browser supports live navigation and computed-style checks. | DA-03, DA-04, DA-07 | Re-capture with local Chromium when OS libraries are present; record capture environment in metadata. |
| DA-A2 | Trait assertions are deterministic spec checks plus DOM/computed-style browser checks and screenshot review. Human taste approval waits for Jatin. | Freebuff / Jatin | Section 13.1 says execution evidence is not taste approval. | DA-03 | Jatin approves/rejects taste baselines; corrections are delta-only. |
| DA-A3 | "More/Less weight changes" in D2-08 is proven at the brief ranker with trait-level weights and visible reasons. The full Safe/Bold/Wild control flow is D2-04 (out of scope). | Freebuff | Review step 1 limits this turn to D2-08 evidence; D2-04 belongs to Slice 5. | DA-04, S2-M-04 | Slice 5 moves the same weight input into the full direction control state machine. |
| DA-A4 | Held-out briefs are written before implementation and their expected tops are fixed in tests. Cue lists are not edited to fit held-out briefs; only generic matching rules may improve. | Freebuff | Required by review D2-08. | DA-04, DA-06 | If a held-out fixture fails after generic changes, record it as fail and report the shortfall instead of adding a cue. |
| DA-A5 | Turning A does not resolve the existing `DesignGraph.aestheticId` field; it only adds no new code that requires a canonical aesthetic id. Section 16 schema work is D2-05. | Freebuff | Review D2-05 belongs to Slice 5; user asks only that turn A does not close the door. | DA-05, S2-M-08 | Slice 5 adds `origin`, weighted influences and optional saved-aesthetic id, then removes required-id assumptions. |

## Deferred unknowns

- Jatin visual approval of preview baselines.
- Full rights split for references (Slice 3).
- Real OFL font specimens (Slice 6 D2-07).
- Full custom composition schema and save/reuse/versioning (Slice 5 D2-05).
