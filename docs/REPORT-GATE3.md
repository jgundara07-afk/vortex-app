# Gate 3 report: optional model lane (built, judged, BLOCKED on live run)

Status: lane, validator, fallback, blind harness, fixture proofs and tests are implemented and green. **Gate 3 is NOT passed.** No model endpoint was reachable, so no real model run happened and the kill decision cannot be made yet. Verdict: **BLOCKED, no model endpoint reachable.**

## 1. Lane interface and config

- One pluggable `ModelProvider` interface in `src/compiler/modelLane.ts`: `probe()` and `complete({system, user})`, returning text plus optional token usage.
- Two providers from one factory: OpenAI-compatible (`POST {base}/chat/completions`, `GET {base}/models`) and Ollama (`POST {base}/api/chat`, `GET {base}/api/tags`). Both use `AbortSignal.timeout`.
- Settings loader in Node-only `src/compiler/modelLaneNode.ts`: env (`VORTEX_MODEL_LANE`, `VORTEX_MODEL_PROVIDER`, `VORTEX_MODEL_BASE_URL`, `VORTEX_MODEL_NAME`, `OPENAI_API_KEY`/`VORTEX_MODEL_API_KEY`) first, then `~/.vortex/model-lane.json`. A settings file inside the repo is ignored. The key value never leaves the provider's auth header; `keyIsSet` only reports yes/no, and reports contain neither key nor auth header. The browser bundle never imports the Node settings loader.
- Off by default. If off, not configured, or no endpoint answers, the report status is `off` or `unavailable` and the label stays `Built from Vortex rules. No model lane ran.` The deterministic compiler runs alone.

## 2. Two passes maximum

- Pass 1 `expand`: typed proposal fields `themeName`, `domainUnderstanding`, `systems`, `content`, `edgeCases`, `referenceTraits`, `stackPackages`.
- Pass 2 `critic`: typed defects (`ban-violation`, `contradiction`, `vague-stack`, `missing-edge-case`, `placeholder`) and repairs limited to fields the expand pass filled.
- One repair attempt per pass only when the reply is not strict JSON. No third pass. Each pass is capped at 2 calls; a full bad run makes 4 calls (verified by test).
- Any failure falls back per field. Rejected fields leave deterministic values untouched; a valid field in the same reply is still accepted.

## 3. Strict JSON validation and per-field rejection

`parseStrictJson` rejects prose, code fences and non-object output. Each field is validated for type, length range, placeholder words, 6-digit hex format, explicit ban obedience, exact quote grounding (`invented quote` when the quote is not a substring of any answer), reference presence (`invented reference`), stack allowlist (`invented package`), duplicate/occupied fields (`fill-only`) and explicit-signal overrides. Critic repairs cannot touch deterministic fields, bans, stack, name or references. Accepted model notes are typed metadata in INFERENCE.json (`modelLaneNotes`, `modelLaneRun`) and are never pasted into prompt prose; accepted systems, edge cases, content lines, reference traits and allowlisted packages go through the existing structured graph fields and renderers.

Rejection log from `scripts/gate3-rejections.mjs` (all FIXTURE providers, not a live model):
`docs/compiler-gate3/rejection-log.txt` and `.json`.

- Case 1 invalid JSON: 4 calls, rejected expand `*` and critic `*` with `strict JSON only: output must be one JSON object, no prose`; deterministic fallback; lint passes.
- Cases 2-4 in one reply: invented quote rejected (`invented quote: "a quote that never appeared in any answer" does not appear in any answer`), ban override rejected (`ban override: contains explicitly banned term "purple"`), invented package rejected (`invented package: "QuantumDB 9000" is not in the stack allowlist`). The valid `edgeCases` field was accepted, critic recorded a `ban-violation` defect, deterministic systems, name and stack stayed unchanged, lint passes.

## 4. Labels, cost and latency

- Off/unavailable: label stays `Built from Vortex rules. No model lane ran.` even with the lane enabled but unreachable.
- Real-shaped provider run (test fixture transport, status `ran`): label becomes `Built from Vortex rules with model <model> (<provider>). Deterministic fields kept; rejected fields fell back.`
- Fixture provider runs are status `fixture` and label `...with fixture provider ...; not a live model run.` Never called a model run.
- Cost and latency per run go into the report and `INFERENCE.json.modelLaneRun`: calls, prompt and completion tokens when the endpoint reports them, cost when per-1k prices are configured, else cost is labelled unavailable; latency in ms; accepted fields; rejected entries with reasons; critic defects. Test checks two calls at 1000/500 tokens with $0.01/$0.02 per 1k give $0.04.

## 5. Blind held-out eval harness

`src/compiler/evalHarness.ts` plus rerunnable `scripts/gate3-blind-eval.mjs` (fixture mode default, `--live` for a real endpoint).

- Six held-out briefs: music library, barber booking, non-software cinema night, single-user reading tracker, multi-user team board, recipe box. Deterministic output and candidate output per brief.
- Fidelity/model labels are stripped before scoring. The presentation order is shuffled by fixed seed `20261228` (same seed -> same order, verified by test).
- Scorecard: six gates (`canonicalSections`, `noPlaceholder`, `scalingSpecs`, `edgeCasesWithTests`, `exactCommands`, `provenanceOrAssumptionLabels`) plus seven quality axes (`structure`, `domainDepth`, `edgeCases`, `specificity`, `honesty`, `designCoherence`, `actionability`).
- Candidate only wins when its total is strictly higher, no gate regresses and it wins more briefs.
- Fixture run output: `docs/compiler-gate3/blind-eval-fixture.md` and `.json`; live attempt output: `blind-eval-live-blocked.md` and `.json`.
- Fixture scorecard (FIXTURE candidates, not model reasoning): gates deterministic 35, candidate 35; totals deterministic 733.3, candidate 734.6; per-brief deterministic 0, candidate 1 (non-software cinema), tie 5. Fixture verdict shows the harness can pick a winner, but it is not evidence about a real model. Live attempt row: BLOCKED.

## 6. Real run attempt

`scripts/gate3-live-attempt.mjs` output in `docs/compiler-gate3/live-attempt.md` / `.json`:

- Env: no `VORTEX_MODEL_LANE`, no provider/base URL, no `OPENAI_BASE_URL`, no OpenAI key set.
- Tried local Ollama `http://127.0.0.1:11434` model `llama3.2` with 1.5s timeout: `status=unavailable; reason=no endpoint reachable at http://127.0.0.1:11434`.
- Also ran `gate3-blind-eval.mjs --live` with `VORTEX_MODEL_LANE=on VORTEX_MODEL_PROVIDER=ollama VORTEX_MODEL_BASE_URL=http://127.0.0.1:11434 VORTEX_MODEL_NAME=llama3.2`: result `BLOCKED, no model endpoint reachable`. The harness still ran the fixture scorecard to prove the flow; the written result says it is not evidence for the lane.

## 7. Kill criterion, written down

Delta Gate 3: "Two passes max: expand and critic. Strict schema, allowlisted stack, cost and privacy labels, fallback. Proof: model beats deterministic on held-out briefs blind; otherwise model lane stays optional and small." Delta 20.10 risk register: "Model unreliability: mitigate by deterministic floor, two passes, schema, fallback. Kill criterion: model mode does not beat no-key blind."

Rule in the harness: the model lane is kept only if candidate strictly beats deterministic on total score over the blind held-out set, with no gate regression and more per-brief wins. Otherwise the lane stays optional, small and off by default, or is cut.

Current verdict: **BLOCKED, no model endpoint reachable.** No real model run happened, so the rule cannot be applied. The lane stays off by default and tiny. Gate 3 is not passed.

What would change it: one live Ollama or OpenAI-compatible endpoint, then run `node scripts/gate3-blind-eval.mjs --live` with the endpoint env set. If the real candidate beats deterministic under the rule above with no gate regression, the lane can be kept named in the label; if it does not, keep the lane optional, small and off by default, or cut it.

## 8. Screenshots

No screen changed this turn. The screenshots show the top of the current plan screen at both sizes. The compiler check line below the fold was read from the page text by the screenshot script at both sizes: `Compiler check: 28 of 28 gates passed. Built from Vortex rules. No model lane ran.` Files: `docs/shots/compiler-gate3/1440-plan-lane-off.png` and `375-plan-lane-off.png` (viewed).

## 9. Checks

- `npm run typecheck` — pass (exit 0).
- `npm run lint` — pass (exit 0, zero warnings).
- `npm test` — pass: 34 files, 360 tests (348 previous + 12 new Gate 3 tests in `tests/compiler-gate3.test.ts`).
- `npm run build` — pass (exit 0).
- `node scripts/gate3-rejections.mjs`, `node scripts/gate3-blind-eval.mjs`, `node scripts/gate3-blind-eval.mjs --live`, `node scripts/gate3-live-attempt.mjs` — all exit 0.

## 10. Honest labels and limits

- Fixtures: `tests/compiler-gate3.test.ts` providers, `scripts/gate3-rejections.mjs` providers, `scripts/gate3-blind-eval.mjs` default candidates, and `makeFixtureProvider` are fixtures/stubs, not a live model.
- Live: no endpoint answered. No live model output exists in this repo. No real model reasoning is claimed.
- No key was read from the repo, printed, or written to a file. No vault writes. No external sends (only localhost probes to `127.0.0.1:11434` and mocked fetch in tests).
- The lane is not wired into the UI flow; `compileFlow` stays deterministic and `compileWithLane` is the opt-in async entry.
- Cost is only calculated when prices are configured and the endpoint reports token usage.
