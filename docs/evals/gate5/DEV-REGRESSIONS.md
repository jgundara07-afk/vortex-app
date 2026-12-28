# Dev-only regression briefs (outside the 50)

Lane: off. Built from Vortex rules. No model lane ran.

These synthetic briefs are not part of the 50-brief corpus and are never counted as real. They expose the two held-out gaps using dev evidence so the compiler fixes were not tuned to held-out answers.

| Brief | Source | In 50 | Bug | Expectation met | Pass | Score | Classification | Gates |
|---|---|---|---|---|---|---:|---|---|
| birthday-rsvp-song-request | synthetic | no | An event RSVP brief with one incidental song request matched the music-library cue and got the music pack. | YES | PASS | 100 | productivity-tracker/tracker -> generic-web-app (fallback) | 28/28 |
| street-supper-no-software | synthetic | no | A non-software brief that says "no software" and "no app" was read as a software brief because the check ignored the negation. | YES | PASS | 100 | non-software/non-software -> generic-web-app (fallback) | 18/18 |

Green expectation: both dev regression briefs meet the fix expectation. A green judge alone is not enough: the turn 1 bug passed all gates with the wrong classification, which is why the expectation column checks the classification.
