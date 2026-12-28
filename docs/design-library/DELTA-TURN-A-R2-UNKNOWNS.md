# Delta Turn A R2: unknowns and assumption ledger

Built from Vortex rules. No model lane ran.

Date: 2026-12-28. Sources: attached `DELTA-REVIEW-DESIGN-SLICE2-REPAIR.md` (vault `bc711a4`, amended `c6d072b`), `DESIGN-LIBRARY-COMPLETION-DELTA.md` §§13-16 (vault `c05c3dc`), `RUNNING-WRONG-LIST.md` P0 56-59, and `DELTA-TURN-A-R2-COMPREHENSION.md`. Zero rows sourced from chat memory.

## Unknowns

- **R2-UN-1:** Document version drift: if a newer Muse delta lands mid-pass, row text could supersede the attached version. Reversal: fold the newer delta in at highest priority and re-run affected R2 contracts.
- **R2-UN-2:** Whether inline style in the shared preview tree is the best long-term contract for rendered-style assertions. Reversal: generate a CSS contract and parse it in the gate; keep the same assertion ids.
- **R2-UN-3:** How far local More/Less weights must persist into Slice 5 control state. Reversal: move the same style-pack weight map into the D2-04 state machine without changing the reason schema.
- **R2-UN-4:** How library picks merge with legacy style-pack prose in `DESIGN.md`. Reversal: map legacy picks per axis instead of suppressing the legacy block when locked axes exist.
- **R2-UN-5:** Jatin's taste approval is asynchronous and not a blocker for Slice 3. Reversal: Jatin rules approve/reject per baseline; Buffy records the ruling without inventing it.
- **R2-UN-6:** Slice 3 rights and access for image-backed references; commercial screenshots, game art, posters and album art stay inspiration-only unless rights clearly allow export.

## Assumptions and reversal paths

- **R2-A0:** The three attached documents are authoritative for this pass. Reversal: fold a newer delta in at highest priority.
- **R2-A1:** Resolved-style trait assertions observe the shared preview tree's inline style plus token assertions; the live browser check is separate evidence. Reversal: move declarations to a parsed CSS contract.
- **R2-A2:** More/Less on direction cards uses a local weight map keyed by style-pack id. Reversal: Slice 5 transfers the map into the control state machine.
- **R2-A3:** Taste baselines carry blank Jatin approve/reject lines. Reversal: record Jatin's ruling only after he gives it.
- **R2-A4:** Screenshots use the preview browser over CDP because local Playwright Chromium lacks `libglib-2.0.so.0`. Reversal: recapture with local Chromium when OS libraries are present and label the environment.
- **R2-A5:** Preset-origin compiler agreement covers preset selections and locked axes now; hybrid/reference/custom origins plug into the same field-agreement contract later. Reversal: add per-origin expectations to agreement fixtures in Slice 5/6.
- **R2-A6:** The blind verifier cannot launch local Chromium; browser evidence is recorded-only unless it reruns through the preview browser. Reversal: state the exact limitation in the verifier record.
