# Gate 5 judge calibration against the six briefs already scored

Lane: off. Built from Vortex rules. No model lane ran.

Old score: Gate 3 blind-eval scorecard (`scoreOutput`: 6 gates x 10 + 7 quality axes x 10, max 130). New score: Gate 5 judge (existing compiler gates ratio x 70 + 6 enforceable judge rules ratio x 30, max 100).

| Brief | Old gates | Old total (/130) | New gates | New judge rules | New score (/100) | New pass | Failures |
|---|---:|---:|---:|---:|---:|---|---|
| heldout-music-vinyl | 6/6 | 125.7 | 27/27 | 6/6 | 100 | PASS | none |
| heldout-booking-barber | 6/6 | 126.1 | 27/27 | 6/6 | 100 | PASS | none |
| heldout-non-software-cinema | 5/6 | 106.8 | 18/18 | 6/6 | 100 | PASS | none |
| reading-tracker-single | 6/6 | 125.7 | 28/28 | 6/6 | 100 | PASS | none |
| team-board-multi-user | 6/6 | 125.7 | 28/28 | 6/6 | 100 | PASS | none |
| recipe-box-single | 6/6 | 122.9 | 28/28 | 6/6 | 100 | PASS | none |

Calibration mean old total: 122.2; mean new score: 100. Known-good briefs: 6/6 pass all new gates and rules.

## Negative controls (mutated copies of one passing output)

These are not briefs and not live output. They prove each rule can fail instead of always passing.

| Mutation | Rule | Caught | Rule detail |
|---|---|---|---|
| Remove the scaling heading | `prompt-sections` | yes | Headings 11/12; ordered=false; thin sections=none; architecture missing=none. |
| Paste the full who answer into the body | `no-echo` | yes | Echo ratio 0.4 percent (25/6600); verbatim run="one person who owns local music files"; repeated shingle=none. |
| Add an ungrounded customer count | `no-invented-specifics` | yes | Ungrounded: "4,200 customers" in "Trusted by 4,200 customers in 12 countries.". |
| Add a banned auto-delete feature to v1 scope | `bans-respected` | yes | Found: "auto-delete" in positive scope/screen. |
| Change one supplied palette token | `exact-tokens` | yes | 9 supplied token(s); missing or changed: #120E1E. |
| Claim generic fallback without the honest phrase | `honest-fallback` | yes | Generic fallback=true phrase=false; style label=default-clean/present; labelled default=true; redirect=false redirect block=true. |

All six rules caught their negative control: **yes**.

## Enforced rules

1. `prompt-sections`: all prompt headings present in order, every body has at least 12 words, all 23 architecture sections present.
2. `no-echo`: echo ratio under 25 percent, no 7-word verbatim answer run, no repeated 10-word padding shingle.
3. `no-invented-specifics`: numeric audience or business claims in the prompt body must appear in the brief or sit in a sentence labelled as assumption, target, budget, cap, test, benchmark or example. Semantic invented facts that are not numeric are not enforceable by this rule; the provenance gates and human readback cover them.
4. `bans-respected`: literal phrases from the anti-vision answer must not appear unnegated in v1 scope or screens. Synonym ban evasion is not enforceable by rule and is not faked.
5. `exact-tokens`: every hex token supplied in the brief must appear exactly in DESIGN.md, the prompt and the design token list. If no token is supplied, the rule passes with count 0 and says so.
6. `honest-fallback`: generic fallback says "no domain specificity claimed" in prompt and INFERENCE.json; the style pack is labelled; default-clean says labelled default; non-software keeps its redirect block.

## Dropped or limited rules

- A general "no invented fact" semantic judge is not enforceable without a model or a second fact list, so it was not faked. The enforceable part is numeric audience/business claims plus existing provenance and reference gates.
- A general ban-evasion detector (synonyms, paraphrases) is not enforceable by literal rule, so the ban rule checks literal anti-vision phrases only.
- Old quality axes (structure, domainDepth, edgeCases, specificity, honesty, designCoherence, actionability) were replaced by the existing gates plus the six rules above; no subjective axis is scored.
