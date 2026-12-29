# Verifier R7 concurrent report — docs truth audit + Windows live proof reviewer

- Date: 2026-12-29
- Verifier: Lane V (independent concurrent verifier, not a builder on these rows)
- Commit range verified: `bf96c65..d6382ed` on `jgundara07-afk/vortex-app` main (`bf96c65` docs truth audit; `d6382ed` Windows live-proof reviewer row)
- Scope checked: `docs/REPORT-V14.md`, `docs/v14/V14-ACCEPTANCE.md`, `docs/context/TURN-CONTEXT.json`, `tests/v14-report-truth.test.ts`, `scripts/review-windows-live-proof.mjs`, `docs/v14/LIVE-PROOF-REVIEW.md`, `tests/review-windows-live-proof.test.ts`, `tests/fixtures/live-proof/windows-synthetic/`, `tests/fixtures/live-proof/windows-synthetic.zip`, and the `scripts/windows-live-proof.ps1` diff.
- Row state: A02, A09, A10, A12 and A13 remain **PARTIAL**. The synthetic fixture proves tooling only; it is not Jatin's live proof.

## Verdict

**Changes are acceptable for the R7 tooling rows, with two P1 findings to repair before Jatin's real zip is used or the synthetic fixture is called valid.** No P0 found. No live row was closed by this verification.

### P1-1 — `summary.json` status mismatch does not block CLOSED

- File: `scripts/review-windows-live-proof.mjs` lines 216-220.
- Claim in `docs/v14/LIVE-PROOF-REVIEW.md` ("What the checker reads"): "`summary.json` must parse and hold the same expected step IDs and statuses."
- Actual code: inside `checkSteps`, when `summaryRows` exists and any status is not in `step.ok`, the code only records a failure when a status is `FAILED`. If `summary.json` says `MISSING` or a wrong non-FAILED status (for example `CAPTURED` where `BUILT` is expected), nothing is added to `missing` or `failed`.
- Probe evidence: I built a valid deflated zip from the synthetic fixture with `summary.json` changed for `A13-NSIS` to `MISSING` (and separately to `CAPTURED`), while `RESULT.md` still said `A13-NSIS | BUILT`. Both probes printed `| A13 | CLOSED |` and exited 0 with `Summary: 5 CLOSED, 0 PARTIAL, 0 FAIL`.
- Impact: a zip with contradictory `RESULT.md` and `summary.json` can close a row, against the stated checker contract. Repair: treat any expected step whose `summary.json` status is not in `step.ok` as `FAIL` (FAILED) or `PARTIAL` (MISSING/SKIPPED/wrong), and add a regression test where RESULT is OK but summary is MISSING or a wrong status.

### P1-2 — Synthetic zip fixture and test zip writer use CRC 0, producing invalid ZIP files

- Files: `tests/fixtures/live-proof/windows-synthetic.zip`; zip writer in `tests/review-windows-live-proof.test.ts` lines 27-64 (CRC fields are left at 0; there is no CRC32 calculation).
- Probe evidence: `unzip -t tests/fixtures/live-proof/windows-synthetic.zip` reports `bad CRC 7f567bf2 (should be 00000000)` for entries and fails; Python `zipfile` raises `BadZipFile: Bad CRC-32 for file 'RESULT.md'`. The custom reader in the reviewer script ignores CRC, so the synthetic test passes despite the malformed archive.
- Impact: the committed synthetic zip is not a spec-valid ZIP and cannot be opened by standard tools; it does not fully prove the reviewer path against a normal archive. Repair: compute CRC32 for each entry in the test zip builder and regenerate `tests/fixtures/live-proof/windows-synthetic.zip` with valid CRCs (and optionally verify CRC in the reader or reject bad CRC). Real `Compress-Archive` zips have valid CRCs.

## Verified items (no finding)

- Docs truth: `docs/REPORT-V14.md` and `docs/v14/V14-ACCEPTANCE.md` agree on **11 PASS / 5 PARTIAL / 0 FAIL of 16 (68.75%)**, slices **0/7 complete**, full suite **85 files / 661 tests**, full `npm run test:e2e` **exit 0, 24/24** (Chromium 8/8, Firefox 8/8, WebKit 8/8; final verifier rerun 24/24), bundled local fonts, `/tmp/pwlibs` VM-local limit, and A13 still PARTIAL with no Windows fresh clone/NSIS/Tauri run. A14 is restated as `PASS with disclosed limit`; A13 acknowledges the virtual-display Electron window and keeps the Windows install blocker. Known stale phrases from R4/R5 are absent.
- Truth guard: `tests/v14-report-truth.test.ts` (4 tests) checks 12 banned stale phrases, tally/test/e2e agreement, A13/A14 restatement and limits, vault mirror wording, and that A02/A09/A10/A12/A13 remain PARTIAL in `TURN-CONTEXT.json`.
- Reviewer positive path: `node scripts/review-windows-live-proof.mjs --zip tests/fixtures/live-proof/windows-synthetic.zip` prints CLOSED for A02/A09/A10/A12/A13 with real PNG dimensions (A02 1366x768; A09/A10/A12/A13 1440x900; A13 doctor 1200x800; A01 1440x900 and 768x900), A01 preflight PASS, exit 0.
- Reviewer failure paths covered by tests and/or inspection: missing screenshot, missing launch log and empty loop log give PARTIAL with exact missing paths; unreadable PNG and header-only Galaxy diff give FAIL; missing SENT fields and FAILED RESULT line give FAIL; secret-like text is detected and the printed output contains no secret value. The script never prints artifact contents or RESULT notes.
- Windows script diff: added prompts record `logs/a02-launch.txt` and `logs/a10-loop.txt` with explicit MISSING results when blank; no secrets requested. Required artifacts in `docs/v14/LIVE-PROOF-REVIEW.md` match the script outputs, screenshots and manual requirements; optional Tauri failure does not block A13 when NSIS is BUILT.

## Checks run

- `npx vitest run tests/v14-report-truth.test.ts tests/review-windows-live-proof.test.ts tests/v14-windows-proof-packet.test.ts tests/v14-a16-security.test.ts` → **4 files / 15 tests passed**, exit 0.
- `npm run lint` → exit 0, 0 errors, 0 warnings.
- Direct reviewer dry run on committed synthetic zip → exit 0, 5 CLOSED (synthetic only).
- Extra probes: valid deflated zips with `summary.json` mismatch (P1-1); `unzip -t` and Python `zipfile` on committed synthetic zip (P1-2).
- Not run per assignment: full e2e (not affected). Full suite on R7 main was already reported 85/661 by builder; verifier did not rerun it. `npm run build` not rerun by verifier.
- Left untouched: `docs/design-library/r3-pixel-contrast-oracle.json` was already modified in the shared working tree before verification; I did not edit or restore it.

## Files changed by verifier

- Created `docs/design-library/VERIFIER-R7-CONCURRENT.md` only. No commit or push made. No row moved from PARTIAL to PASS.


## Orchestrator resolution (2026-12-29, after this report)

- P1 1 fixed: `scripts/review-windows-live-proof.mjs` now fails any `summary.json` status that does not match the expected step status, not only `FAILED`. Probe: `A13-NSIS` changed to `CAPTURED` in summary while RESULT stays `BUILT` now gives `A13 FAIL` and exit 1. Covered by `tests/review-windows-live-proof.test.ts`.
- P1 2 fixed: the reviewer verifies each ZIP entry CRC32; the synthetic zip and test writer now write real CRCs. `unzip -t` and Python `zipfile.testzip()` return clean for `tests/fixtures/live-proof/windows-synthetic.zip` (27 entries). A corrupted CRC gives exit 2 and all rows FAIL. Covered by `tests/review-windows-live-proof.test.ts`.
- Recheck after repair: full suite 85 files / 663 tests pass; lint exit 0; typecheck exit 0. No row moves from PARTIAL; synthetic fixture is tooling proof only.
