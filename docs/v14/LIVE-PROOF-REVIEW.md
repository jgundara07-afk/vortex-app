# Windows live proof review — reviewer checker for Jatin's zip

- Purpose: check Jatin's `docs/v14/live-proof/windows-<timestamp>.zip` before any PARTIAL row closes.
- Script: `scripts/review-windows-live-proof.mjs`. It reads the zip only. It does not unpack to disk and does not run project code.
- Rule: A02, A09, A10, A12 and A13 stay PARTIAL unless the checker prints **CLOSED** for that row from real, readable artifacts. Missing or empty artifacts give PARTIAL with the exact missing path. Unreadable or invalid artifacts give FAIL. No row closes from a script exit code alone.

## Exact command

From the `vortex-app` folder:

```bash
node scripts/review-windows-live-proof.mjs --zip docs/v14/live-proof/windows-<timestamp>.zip
```

Exit code: `0` only when all five rows are CLOSED; `1` when any row is PARTIAL or FAIL; `2` for usage, missing zip or an unreadable zip.

## What the checker reads

- Zip entries may sit at the zip root or under one `windows-<timestamp>/` folder. Backslash and forward-slash names are both accepted. Stored and deflated entries are supported. Unsafe `..` paths are ignored. Zip64 is not supported.
- `RESULT.md` table lines: each expected `Item | Status` pair must exist and match the status the script writes. `MISSING`, `SKIPPED` or a missing line gives PARTIAL. `FAILED` gives FAIL. `summary.json` must parse and hold the same expected step IDs and statuses.
- Screenshots: the checker reads each PNG's real pixel size from its header. A01 uses exact 1440x900 and 768x900. Row screenshots must be valid PNGs between 640x480 and 12000x12000. An unreadable PNG or bad size gives FAIL.
- Text checks: `VORTEX-PROMPT.md` must not be `CANCELLED`; `SENT.md` must contain `tool`, `folder`, `mechanism`, `session` and `text` fields; `history.json` must parse; the OpenCode version log must show `EXIT: 0`; `galaxy-diff.patch` must contain real unified diff lines, not only the command header.
- Secrets: text artifacts are scanned for common key/token patterns. A match gives FAIL with a redacted message. The checker never prints file contents, notes or matching values. It prints only paths, sizes, statuses and short fixed messages.

## Required artifacts per row

Global for every row: `RESULT.md`, `summary.json`, `logs/01-build.log`, `logs/01-install-adapters.log`, `logs/doctor.json`. A01 preflight: `screenshots/A01-window-1440x900.png` (exact 1440x900), `screenshots/A01-window-768x900.png` (exact 768x900), and two `A01-window | CAPTURED` lines.

| Row | Required non-empty artifacts | Required RESULT.md lines |
|---|---|---|
| A02 | `screenshots/A02-host-slash.png`, `fixture-project/.vortex/VORTEX-PROMPT.md`, `logs/a02-launch.txt` | `A02-adapters OK`, `A02-host-slash CAPTURED`, `A02-artifact OK`, `A02-launch OK` |
| A09 | `screenshots/A09-checkpoint.png`, `fixture-project/.vortex/SENT.md`, `fixture-project/.vortex/history.json`, `logs/a09-opencode-version.log` | `A09-checkpoint CAPTURED`, `A09-OpenCode OK`, `A09-SENT OK` |
| A10 | `screenshots/A10-live-loop.png`, `logs/a10-loop.txt` (optional `screenshots/A10-live-blocked.png` if captured) | `A10-live-loop CAPTURED`, `A10-loop OK` |
| A12 | `screenshots/A12-galaxy-before.png`, `screenshots/A12-galaxy-after.png`, `galaxy/before-status.txt`, `galaxy/after-status.txt`, `galaxy/galaxy-diff.patch` with real diff lines | `A12-screenshots CAPTURED`, `A12-diff OK` |
| A13 | `screenshots/A13-doctor.png`, `screenshots/A13-installed-app.png`, `fresh-clone/doctor.txt`, `fresh-clone/pack.txt`, `fresh-clone/desktop-dist-win.log`, `fresh-clone/release/Vortex-Setup-*.exe` | `A13-NSIS BUILT`, `A13-doctor.png CAPTURED`, `A13-installed-app.png CAPTURED`; optional `A13-Tauri` line does not block when NSIS built |

## Output

The script prints:

- one `A01 window (preflight)` line and one global artifact line;
- a per-row Markdown table for A02, A09, A10, A12 and A13 with verdict `CLOSED`, `PARTIAL` or `FAIL` and the exact missing/invalid artifact or checked screenshot sizes;
- a summary count line.

Reviewer action: paste the table into the review note. If a row is PARTIAL or FAIL, name the exact missing or invalid artifact in the repair ask. Do not change the row to PASS from this checker alone: a human reviewer still reads the CLOSED artifacts and checks that the screenshots and logs show the claimed live behavior.

## Synthetic proof

The reviewer path is tested before Jatin's real run:

- Fixture: `tests/fixtures/live-proof/windows-synthetic/` (synthetic logs, real PNG files at real pixel sizes, fake installer bytes, fake SENT.md and Galaxy diff; no real user data, no secrets) and built zip `tests/fixtures/live-proof/windows-synthetic.zip`.
- Direct dry run: `node scripts/review-windows-live-proof.mjs --zip tests/fixtures/live-proof/windows-synthetic.zip` prints CLOSED for all five rows. This is synthetic proof only, not Jatin's live run.
- Test: `tests/review-windows-live-proof.test.ts`. It builds deflated zips in a temp folder, runs the checker, and proves:
  1. the complete synthetic zip returns five CLOSED verdicts and reads real PNG sizes;
  2. a missing screenshot, missing launch log or empty loop log gives PARTIAL with the exact missing path;
  3. an unreadable PNG or header-only Galaxy diff gives FAIL, never CLOSED;
  4. missing SENT.md fields and a FAILED RESULT line give FAIL;
  5. secret-like text in the zip is redacted and never printed.

Run the focused test with `npx vitest run tests/review-windows-live-proof.test.ts`.

## Limits

- The synthetic zip is a test fixture only. It is not Jatin's live proof and closes no row.
- The checker cannot judge whether a screenshot shows the right app content beyond valid PNG size; the human reviewer still checks the image and log text.
- The Windows script has not been run in this Linux VM. Jatin's real zip is the first live check.
