# Slice 1 plan with denominators

Built from Vortex rules. No model lane ran.

- Slice: 1, truth manifest, taxonomy schema, and closing questions UI.
- Turn budget: maximum 2 turns. This is turn 1.
- Starting denominator:
  - pilot options **0 / 679** quality-gated
  - current bundled raw records **149** (0 quality-gated); see `CONTRACT-CHANGES.md`
  - references image-backed **0 / 200**
  - legacy reference cards accounted **0 / 71**
  - legacy taste cards accounted **0 / 16**
  - integrated legacy records **0 / 87**
  - closing flow order **0 / 10**
  - closing contracts **0 / 25 rows**
- Target denominator for this slice:
  - pilot options **0 / 679** (no library completion claim in Slice 1)
  - count manifest generated **14 / 14 categories**, totals match 679
  - schema required field groups **16 / 16** validated
  - migration ledger accounted **87 / 87** records (0 integrated)
  - closing question order **10 / 10** with name at 9 and specifics at 10
  - closing contracts passing non-deferred rows **23 / 25** plus 2 explicitly deferred rows
  - screenshots **8 / 8 after** plus **2 / 2 before**
- Exact categories in this slice: all 14 count categories for truth manifest; no new library records.
- Dependencies that must pass already: existing compiler/typecheck baseline at `dc4e163`; 410 tests prior baseline (from prior turn record, rechecked before changes).
- Not built in this slice: Slice 2 to 6 library work, new preview renderer, migration execution, new gates, model lane, voice, or provider changes.
- Checkpoint evidence required: fail-first log, test output, manifest, migration JSON, property/mutation/coverage logs, screenshot oracle, user simulation, independent blind verifier, before/after screenshots, commit hash, remote match.
- Failure examples that fail the slice even if tests pass: counting legacy cards as integrated; counting text fixtures as image references; hiding the 679 denominator; raw specifics echo in prompt; question after specifics; duplicate or wrong-size screenshots; self-review claimed as blind verification.
