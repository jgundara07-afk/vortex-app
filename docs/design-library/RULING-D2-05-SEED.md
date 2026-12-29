# Lane D ruling — D2-05 seeded non-palette defaults and delta section 16.3

- Ruling date: 2026-12-29.
- Reviewer: Lane D, independent verifier for swarm R4 (carried row from `DELTA-REVIEW-SWARM-MERGE.md` item 6).
- Scope: whether seeding typography/layout/material/motion/effects defaults from the chosen direction pack satisfies `DESIGN-LIBRARY-COMPLETION-DELTA.md` section 16.3 for novel composition, and whether changing the starting suggestion changes the novel composition identity.

## Ruling

**PASS with disclosed seed limit.** The seeding satisfies section 16.3 as a *labelled assumption fallback* when no weighted, role-scoped or custom source exists. It does **not** make the starting pack the selected identity. It is not a failure of 16.3 because section 16.3 point 6 explicitly allows missing axes to be filled with compatible defaults **labelled as assumptions**, and the compiled output names the starting suggestion and axis-source provenance instead of claiming a canonical aesthetic.

## Evidence

1. **Identity is independent of the starting suggestion.** `tests/r4-d2-05-identity.test.ts` builds two novel studios from the same brief with different starting suggestions (`minimal-utility` and `editorial-paper`). Both keep `selectedPackId: "novel-composition"`, both compile `packId: "novel-composition"` and `aestheticId: "novel-composition"`, both patches omit `stylePackId` (`'stylePackId' in patch === false`), and both compiled prompts omit canonical `Style pack: <pack>` lines. The test confirms the starting suggestion actually changed (`startingPackId` differs), so this is not a no-op assertion.
2. **Seed values are labelled, not canonical.** `directionCompilePatch` emits `customComposition.composedBase.axisSources`; with no weighted/role/custom source, each non-palette axis source says `from brief signals and starting suggestion <id>`. `inference.ts` labels the result `Novel composition — closest starting suggestion only: ...` and adds a `novel-base` assumption. With weighted influences, R2 tests show `axisSources` name the weighted pack and weight (for example `minimal-utility 60%`, `editorial-paper 25%`, `pixel-16bit 15%`); with custom axes, custom provenance wins.
3. **No canonical identity leak.** R2 mutation probe plus this R4 test confirm a planted canonical `stylePackId` fails the novel-leak invariant; `D2-05` remains PASS with the seed limit already disclosed in the R3 checkpoint.

## Disclosed limit

When the brief has no weighted, role-scoped or custom source for an axis, the fallback *content values* for typography, layout, material, motion and effects are copied from the closest starting suggestion pack. Those values are an assumption seed, not independently derived novel values. The composition identity and provenance remain novel (`novel-composition`), and any weighted/custom source replaces the seed. This limit must stay disclosed wherever D2-05 is called PASS. If a future requirement forbids any content seed even when labelled as an assumption, this row becomes PARTIAL; under current section 16.3 point 6 it is PASS with this limit.
