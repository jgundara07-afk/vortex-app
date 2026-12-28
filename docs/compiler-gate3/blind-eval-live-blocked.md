# Gate 3 blind held-out eval (FIXTURE candidate)

Mode: FIXTURE candidate vs deterministic (fixture providers; not model reasoning)
Seed: 20261228; labels stripped before scoring: yes; order shuffled by seed.

Live attempt result: BLOCKED, no model endpoint reachable (no endpoint reachable at http://127.0.0.1:11434).
Gate 3 is NOT passed. The kill decision cannot be made without a real model run. The fixture scorecard below is shown only to prove the harness runs end to end.

- heldout-music-vinyl: deterministic gates=27/27; FIXTURE provider calls=2; accepted=domainUnderstanding,content; output length deterministic=40799 candidate=40879
- heldout-booking-barber: deterministic gates=27/27; FIXTURE provider calls=2; accepted=domainUnderstanding,edgeCases,content; output length deterministic=44883 candidate=45109
- heldout-non-software-cinema: deterministic gates=18/18; FIXTURE provider calls=2; accepted=domainUnderstanding,edgeCases,content; output length deterministic=18239 candidate=18464
- reading-tracker-single: deterministic gates=28/28; FIXTURE provider calls=2; accepted=domainUnderstanding,edgeCases,content; output length deterministic=46188 candidate=46414
- team-board-multi-user: deterministic gates=28/28; FIXTURE provider calls=2; accepted=domainUnderstanding,edgeCases,content; output length deterministic=28788 candidate=29014
- recipe-box-single: deterministic gates=28/28; FIXTURE provider calls=2; accepted=domainUnderstanding,edgeCases,content; output length deterministic=26585 candidate=26810

## Shuffled blind order and per-brief scores

| Brief | Shown order (blind) | Deterministic total | Candidate total | Winner |
|---|---|---:|---:|---|
| heldout-music-vinyl | candidate then deterministic | 125.7 | 125.7 | tie |
| heldout-booking-barber | deterministic then candidate | 126.1 | 126.1 | tie |
| heldout-non-software-cinema | deterministic then candidate | 106.8 | 108.1 | candidate |
| reading-tracker-single | deterministic then candidate | 126.1 | 126.1 | tie |
| team-board-multi-user | deterministic then candidate | 125.7 | 125.7 | tie |
| recipe-box-single | deterministic then candidate | 122.9 | 122.9 | tie |

## Scorecard totals

- Gates passed: deterministic 35, candidate 35
- Total score: deterministic 733.3, candidate 734.6
- Per-brief wins: deterministic 0, candidate 1, tie 5
- Harness verdict: candidate
- Rule: The model lane is kept only if candidate strictly beats deterministic on total score over the blind held-out set, with no gate regression and more per-brief wins. Otherwise the lane stays optional, small and off by default, or is cut.

## Written result

BLOCKED, no model endpoint reachable. The live attempt probed the configured endpoint and got no answer. The fixture comparison above is not evidence for or against the model lane. Gate 3 is NOT passed. The lane stays off by default and the kill decision waits for a real blind run.
