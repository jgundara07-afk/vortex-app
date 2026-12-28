# Gate 5 turn 2 report: close the two held-out gaps and give a verdict

Lane: off. **Built from Vortex rules. No model lane ran.** No Gate 6 work. No Avalanche style pack. Repos and vault stayed read-only.

Turn 1 is accepted. This turn adds two dev-only regression briefs outside the 50, fixes the two classifier gaps on dev evidence, reruns the full 50 with the same seed, and closes Gate 5 with a verdict in [docs/evals/gate5/VERDICT.md](evals/gate5/VERDICT.md).

## 1. Dev briefs and fixes

Two synthetic dev regression briefs are in `tests/compiler-gate5.fixtures.ts` as `DEV_REGRESSION_BRIEFS`. They sit **outside the 50**, so the 9 real / 41 synthetic split and the held-out 10 stay unchanged.

| Dev brief | Shape | Before fix | After fix |
|---|---|---|---|
| `birthday-rsvp-song-request` | Event RSVP with host sign-in and one incidental song request | music-library pack, 28/28 gates, score 100 | generic-web-app honest fallback, 28/28 gates, score 100 |
| `street-supper-no-software` | Non-software supper club whose specifics say "no software, no app, no online form" | generic-web-app crud app, 28/28 gates, no redirect | non-software redirect block, 18/18 gates, score 100 |

Both bugs passed every gate before the fix. Gate green alone did not catch them; the regression test checks the classification and redirect block.

Fixes:
- `src/compiler/classify.ts` and `src/compiler/signals.ts`: the music-library cue now needs an anchor such as music library, audio library, music player, MP3/FLAC/lossless, audio files, vinyl rips, gapless or crossfade. Bare `songs`, `playlist` and `albums` no longer pull in the music pack. An RSVP with a song request stays a generic app, not a music library.
- `src/compiler/classify.ts`: `isNonSoftware` strips negated software phrases ("no software", "no app", "no online form", "without tools" and similar) before the software-word check. A non-software cue is still required. Positive software wording still blocks a redirect; a test covers this.

## 2. Full 50 rerun, same seed

- Corpus: **50 briefs: 9 real, 41 synthetic**. Held-out 10 unchanged.
- Seed `20261228`, two runs.
- Hash both runs: `0f4d681ce3748fb82a14d0e01a185839723657c941297335886b51dfa36b1f09`.
- Identical: yes. Pass 50/50 (dev 40/40, held-out 10/10). Mean 100, min 100, max 100. Failures: none.
- Calibration 6/6 pass; negative controls 6/6 caught; dev regression expectations 2/2, judge pass 2/2.
- Artifacts: `docs/evals/gate5/{CORPUS.md,CALIBRATION.md,RESULTS.md,RESULTS.json,corpus.json,DEV-REGRESSIONS.md,HELDOUT-BEFORE-AFTER.md,VERDICT.md}` and the turn 1 snapshot `turn1-results.json`.

## 3. Held-out 10 before and after

| Brief | Score before | Score after | Gates before | Gates after | Classification before -> after |
|---|---:|---:|---|---|---|
| `wedding-rsvp` | 100 | 100 | 28/28 | 28/28 | music-library/player -> productivity-tracker/tracker (generic-web-app fallback) |
| `community-garden-supper` | 100 | 100 | 28/28 | 18/18 | social-community/feed -> non-software/non-software (redirect block) |
| other 8 held-out briefs | 100 | 100 | unchanged | unchanged | unchanged |

- Held-out pass: 10/10 before, 10/10 after. Mean 100 before and after. Failures 0 before and after.
- **No held-out score changed.** `community-garden-supper` has 18 checks instead of 28 because the non-software redirect path has fewer gates than the generic app path; both paths pass all their own checks, so the score ratio stays 100.
- The fixes were driven by the two dev briefs above, not by tuning to held-out answers. The held-out briefs were used only to check the result afterward.

## 4. Gate 5 verdict

Full verdict: [docs/evals/gate5/VERDICT.md](evals/gate5/VERDICT.md).

- **Passes its own scope, with limits.** 50/50 deterministic eval green twice, held-out 10/10 before and after, 9 real / 41 synthetic visible.
- **What 100 means:** the compiler passes its own gates and six rule checks on all 50 briefs with stable output; the two classification gaps are closed; labels are honest.
- **What it does not mean:** not proof of app quality, usefulness, buildability or user value. The judge saturates and cannot rank quality. Gates are self-checks; a wrong classification passed them twice before the fixes. Model lane stayed off and no app was built or run.
- **Honest limit:** 41 of 50 briefs are synthetic and written by the same agent that works on the compiler; 9 real briefs are few and come from Jatin's own repos/vault. The corpus is too synthetic to prove real-world quality.
- **Held-out split:** clean enough to close Gate 5 and continue deterministic work, not clean enough to call the compiler validated. It is small, fully synthetic, and the turn 2 dev briefs copied the two bug shapes after the gaps were seen. Held-out scores did not change.

**Bottom line: the deterministic compiler is consistent on 50 briefs, 41 of them synthetic. It is not proven. Gate 0 still needs Jatin's Windows laptop.**

## Checks

- `npm run typecheck` — exit 0
- `npm run lint` — exit 0 (0 warnings)
- `npm test` — exit 0: **376 passed in 36 files** (was 375; added 1 test for the turn 2 dev regressions and before/after artifacts)
- `npm run build` — exit 0

No UI changed. No screenshots needed. Test count: **376**.
