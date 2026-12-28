# Slice 2 plan with denominators

Built from Vortex rules. No model lane ran.

- Slice: 2, fifty aesthetics and core option axes.
- Turn budget: maximum 2 turns. This is turn 1.
- Starting denominator:
  - library options **0 / 679** quality-gated
  - current bundled raw records **149** (0 quality-gated)
  - palettes **13 / 100** raw, **0** quality-gated
  - references **36 text fixtures / 200** pilot, 0 image-backed, 0 quality-gated
  - legacy ledger **87 / 87 accounted**, **0 / 87 integrated**
- Target denominator for this slice:
  - quality-gated options **289 / 679** (aesthetics 50, typography 40, layouts 30, materials 40, motion 35, effects 30, sound 15, copyVoices 12, accessibility 12, libraries 25)
  - current total **338 / 679** (289 quality-gated + 13 palettes + 36 reference text fixtures)
  - each of the 10 Slice 2 categories at its full pilot count with quality gate pass
  - catalog: 0 duplicate ids, 0 near duplicates, 0 quality-gate failures among the 289
  - every option has distinct trait, nearest-neighbor difference, procedural preview and quality-gate fields
  - search and filter **10 / 10 categories**
  - brief rankings **7 / 7**, no banned option in the top three
  - screenshots: **14 after** (7 surfaces x 2 viewports) and **0 before**. The pre-code plan named 12 after + 2 before; the library screen is new so it has no before state, and the look-entry surface was added to capture the new `Open design library` entry. Deviation recorded in `SLICE2-CHECKPOINT.md`.
  - traceability rows **22**, no undisclosed partial or deferred rows
- Not built in this slice: palette controls or palette presets (Slice 4); references and legacy reference migration (Slice 3); components, imagery, Pro editing, full unselected filtering, incremental rerun, repo overwrite/trademark checks (Slice 6); any model lane, provider, new gate, or write to The-Valut.
- Failure examples that fail the slice even if tests pass:
  - counting renamed copies or recolored duplicates;
  - typography with a named font and no licence/fallback proof;
  - motion without play/pause or a static reduced-motion frame;
  - previews with different content per option or no named archetype;
  - search or filter that does not actually narrow one category;
  - a banned aesthetic in a brief top three;
  - selected/locked options not reaching the compiled prompt;
  - claiming palette, reference, component or imagery completion;
  - starting Slice 3 before the checkpoint is pushed.
