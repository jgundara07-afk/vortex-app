# Gate 5 verdict

Lane: off. **Built from Vortex rules. No model lane ran.**

## Verdict

**Gate 5 passes its own scope, with limits.** The deterministic 50-brief eval is green: 50/50 briefs pass every existing gate and all six judge rules in two identical seeded runs. The held-out split is 10/10 before and after the turn 2 fixes, and its score does not change. The 50-brief corpus stays **9 real and 41 synthetic**.

This is a **consistency result, not proof** that the compiler makes good software. The compiler is not proven. Gate 0 still needs Jatin's Windows laptop.

## What the 50-brief score means

- For all 50 briefs, the deterministic compiler output has complete prompt sections, no echo above the threshold, no ungrounded numeric audience/business claim, no literal unnegated anti-vision ban in v1 scope or screens, exact supplied hex tokens, and honest fallback labels.
- All 50 pass the compiler's own gates (27–29 checks per brief depending on path) and all six judge rules, twice, with the same seed and the same output hash.
- The two turn 2 classification bugs are closed on dev evidence: an RSVP with one incidental song request no longer gets the music pack, and a non-software brief that says "no software" gets the non-software redirect instead of a generic app.
- Nine real briefs anchor the corpus to actual repo and vault facts. The 41 synthetic briefs spread coverage across the ten required domains, both user counts and all three levels.
- The judge is calibrated against the six briefs already scored (6/6 pass) and six negative controls prove each rule can fail (6/6 caught).

## What it does not mean

- **It does not prove app quality, usefulness, buildability or user value.** No app was built or run. The model lane stayed off. No model-lane output was tested.
- **The score is saturated at 100/100 and cannot rank quality.** A pass is a floor: "no rule failed", not "this is a good product". Passing gates are the compiler checking itself.
- **The corpus is too synthetic to prove much about real users.** 41 of 50 briefs are synthetic, written by the same agent that works on the compiler rules, with clean structured answers. Real people write messier, shorter and more contradictory briefs.
- **The 9 real briefs are a small, non-independent sample.** They come from Jatin's repos and vault and were used as dev evidence. High scores there are optimistic.
- **A green judge can still hide a wrong classification.** Both turn 1 held-out gaps passed all gates with the wrong output path. Gate pass counts do not check "is this the right kind of thing".

## Is the held-out split clean enough to move on?

**Yes to close Gate 5 and continue deterministic checks; no to treat the compiler as validated.**

- The 10 held-out IDs were fixed before the first run.
- No fix was tuned directly to a held-out answer. Turn 2 fixes were driven by two synthetic dev-only regression briefs outside the 50 (`birthday-rsvp-song-request`, `street-supper-no-software`), added after the turn 1 gaps were known.
- Held-out scores did not change: all 10 scored 100 before and after. No held-out brief failed a gate or rule before or after.
- Two held-out classifications did change for the better: `wedding-rsvp` left the music pack for the honest generic fallback, and `community-garden-supper` now takes the non-software redirect (18 checks instead of 28 generic checks, so its gate count falls but its score stays 100 because the score uses the pass ratio).
- The split is clean by the stated rule, but it is small and fully synthetic, and the agent knew the two bug shapes when writing the dev briefs. That is shape leakage, not answer tuning. It is not a true blind test on unseen human requests.

## Before and after the turn 2 fixes

Full table: `HELDOUT-BEFORE-AFTER.md`. Dev briefs: `DEV-REGRESSIONS.md`.

Dev-only regression briefs (outside the 50, synthetic, never counted as real):

| Brief | Before fix | After fix | Expectation met |
|---|---|---|---|
| `birthday-rsvp-song-request` | music-library/player -> music pack, 28/28 gates, score 100 | productivity-tracker/tracker -> generic-web-app honest fallback, 28/28 gates, score 100 | yes: not music-library |
| `street-supper-no-software` | generic-web-app/crud-app -> generic pack, 28/28 gates, no redirect, score 100 | non-software/non-software -> generic-web-app honest fallback with redirect block, 18/18 gates, score 100 | yes: non-software redirect |

Both bugs passed every gate before the fix. That is why the test checks classification, not only the judge score.

Held-out 10 before and after:

- Pass 10/10 before; pass 10/10 after. Mean 100 before; mean 100 after. Failures 0 before; failures 0 after.
- No held-out score changed, so no score-change reason is needed.
- `wedding-rsvp`: music-library/player (music pack, 28/28) -> productivity-tracker/tracker (generic-web-app honest fallback, 28/28). Score 100 -> 100.
- `community-garden-supper`: social-community/feed (generic fallback, 28/28) -> non-software/non-software (redirect block, 18/18). Score 100 -> 100. The score stays 100 because both paths pass all their applicable checks; the non-software path has 10 fewer checks.
- The other 8 held-out briefs kept the same classification and gate counts.

## Fixes

1. **Music intent now needs a real music-library anchor.** Removed bare `songs`, `playlist` and `albums` from the music cue in `src/compiler/classify.ts` and `src/compiler/signals.ts`. It now matches music library, audio library, music player, local music, MP3/FLAC/lossless, audio files/tracks, vinyl rips, play counts, mini-player, gapless and crossfade. One "song request" or "playlist" word no longer pulls in the music pack.
2. **Negated software words no longer count as software.** `isNonSoftware` in `src/compiler/classify.ts` removes phrases like "no software", "no app", "no online form", "without tools" before the software-word check. The non-software cue is still required, so a plain idea with no real-world cue does not become a redirect. Positive software wording still blocks the redirect, and a test covers that.

## Full 50-brief rerun

- Corpus: 50 briefs, **9 real / 41 synthetic**, held-out 10 unchanged.
- Seed `20261228`, two full runs, identical: yes.
- Hash: `0f4d681ce3748fb82a14d0e01a185839723657c941297335886b51dfa36b1f09` in both runs.
- Pass 50/50; dev 40/40; held-out 10/10. Mean 100, min 100, max 100. Band 100: 50; no lower bands.
- Failures: none.
- Calibration 6/6; negative controls caught 6/6.
- Dev regression expectations 2/2; judge pass 2/2.
- Full 50 coverage and source tables stay in `CORPUS.md`; the two dev regression briefs are outside the 50 and not counted as real.

## Next step

Close Gate 5. Do not start Gate 6 or the Avalanche style pack from this turn. The useful next work is not more compiler-friendly synthetic briefs:

- Jatin's Windows laptop run for Gate 0 (real use check).
- Independent, messy briefs written by someone other than the agent, with no compiler-shaped answers.
- A built-app run on a few briefs to test whether the generated prompt is actually usable.

Until those happen, the honest claim is: **the deterministic compiler is consistent on 50 briefs, 41 of them synthetic; it is not proven.**
