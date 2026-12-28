# Gate 6 turn 2 report (of 2) — campaign correction, installer, shell decision, local-only voice

Date: 2026-12-28. Owner: Jatin. **Built from Vortex rules. No model lane ran.**

This is the second and last Gate 6 turn. It does the `campaign-outreach` correction pass first, then the installer path, the Electron-versus-Tauri decision record, and the smallest honest local-only voice path with a typed fallback. No model lane, Gate 7, new gate, or other repo was started. The compiler is **not** proven; Gate 0 still needs Jatin's Windows laptop.

## Screenshots (changed screens)

All captured in the cloud preview browser against the local Vite dev server on port 3006, viewed, with no horizontal overflow. Microphone permission was denied in the browser only to reach the fallback; no real microphone or speech model ran.

- 1440x900, idea screen: [1440-voice-idea.png](shots/gate6/1440-voice-idea.png), [1440-voice-permission.png](shots/gate6/1440-voice-permission.png), [1440-voice-fallback.png](shots/gate6/1440-voice-fallback.png), [1440-voice-idea-typed.png](shots/gate6/1440-voice-idea-typed.png)
- 1440x900, Settings voice wording: [1440-settings-voice.png](shots/gate6/1440-settings-voice.png)
- 375x812, idea screen: [375-voice-idea.png](shots/gate6/375-voice-idea.png), [375-voice-permission.png](shots/gate6/375-voice-permission.png), [375-voice-idea-typed.png](shots/gate6/375-voice-idea-typed.png)
- 375x812, Settings voice wording: [375-settings-voice.png](shots/gate6/375-settings-voice.png)

Index: [shots-report.json](shots/gate6/shots-report.json). Turn 1 home/history screenshots are unchanged and remain in the same folder.

## 1. `campaign-outreach` correction pass (done before the turn 2 work)

The previously unreachable `gtm-outreach` files were attached by Jatin as read-only reference: `companies.csv`, `run.py`, `state/outbox.json`, `out/queue.csv`, and one `research/<slug>.json` (`freebuff.json`). They were read and not copied into this repo. No real names, emails, drafts or rows were copied.

Corrected in `src/compiler/packs/domain/campaignOutreach.ts`, tests, and [docs/evals/gate6/SOURCES.md](evals/gate6/SOURCES.md):

- **Inputs**: `companies.csv` has columns `company,website,priority_note`; `run.py` reads only `company` and `website`. Research files live at `research/<slug(company)>.json` and use `company`, `website`, `signal {what,date,source_url,source_title}`, `open_gtm_role`, `role_url`, `gtm_role_score`, `remote_fit`, `person {name,first_name,title,profile_url,email}`, `contact_route`, `angle {subject,hook,work,ask,signoff}`, `notes`.
- **Score and order**: out of 10; freshness 3/2/1/0 at 14/45/120 days; role `gtm_role_score` default 1; contact 2 for email, 1 for profile URL, else 0; remote `remote_fit` default 1. Sort by score desc, fresh desc, role desc, company asc.
- **Duplicate site**: the first CSV row for a normalized site wins; later rows with the same site are skipped and reported in `dup_row`.
- **Duplicate person**: key is lowercase trimmed `person.profile_url` in `state.person_index`. If it already belongs to another site, report `dup_person`, blank the person fields, and keep the row and draft. The same person on the same site is allowed. Email is not the dedupe key.
- **Missing research**: queue row gets score 0, `draft_status: needs-research`, notes `no research file yet`.
- **Outbox hand edits win**: a record with `edited: true` and a non-empty draft keeps `draft` with status `kept-your-edit`; `generated_draft` is refreshed and the score updated. `run.py` never sets `edited: true` itself. A blank edited draft is regenerated.
- **Writes**: non-dry `run.py` writes `out/queue.csv` (exact 20 columns in order), `out/queue.md` (with footer `_Unknowns are blank on purpose. Nothing here was sent._`), and `state/outbox.json` (`runs`, `records`, `person_index`, `last_run_date`). `--dry-run` prints the report and writes nothing.
- **Remaining labelled assumption**: only `assumption.campaign.gtm-shape`, covering the mirrored shape and the missing `profile/draft_template.md` / `profile/experience.md` templates (not attached). The old `assumption.campaign.gtm-folder` "unreachable" assumption is gone. App-only safety layers (approval hash, manual send queue, follow-up cadence, suppression/outcomes) are labelled as app layers, not `run.py` behaviour.

Regenerated outputs after the correction: `docs/dogfood/avalanche/*`, `docs/evals/gate5/*`, `docs/evals/gate6/RESULTS.*` and `SOURCES.md`.

## 2. Installer path (documented and checked where possible)

Full commands, temp paths, and limits: [docs/INSTALL-PROOF.md](INSTALL-PROOF.md) and [README.md](../README.md).

### What is now real

- **npm package entry**: `package.json` keeps `private: true` (nothing published) and `bin.vortex = ./bin/vortex.mjs`, adds a `files` allowlist, and moves `electron` to production dependencies. The allowlist leaves docs and screenshots out of the tarball.
- **Node 24 fix**: a packed global install originally failed with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` on `node_modules/vortex/src/v13/core.ts`. Fixed by bundling the CLI to plain JS at `dist/cli/vortex.mjs` (`scripts/build-cli.mjs`, run by `npm run build`). `bin/vortex.mjs` is now a thin entry that runs the bundle when installed and falls back to source (`bin/cli-src.mjs`) in a checkout before a build. `scripts/postinstall.mjs` builds only when TypeScript and Vite exist; a tarball install skips it with a plain note.
- **`vortex install --all`**: writes three launcher files that cover four adapters (OpenCode, Claude Code, shared Codex/Freebuff skill). Second run reports all unchanged. A differing existing file is skipped without `--yes` and backed up with a `.bak-...` file with `--yes`.
- **`vortex doctor`**: plain rows with status OK / NOT SET UP / NEEDS A FIX; `--json` for machine output. `findDesktopShell()` now falls back to `node_modules/electron/cli.js` when the Electron runtime has not downloaded yet. The Electron desktop doctor row no longer leaks an absolute path in the plain app view; a slice 6 regression check was fixed.
- **Windows installer config**: [desktop/electron/electron-builder.yml](../desktop/electron/electron-builder.yml) builds an unsigned current-user NSIS installer (`Vortex-Setup-14.0.0.exe`, no admin prompt, Start Menu and Desktop shortcuts) for the Electron fallback shell. `src-tauri/tauri.conf.json` keeps an alternate Tauri NSIS block (current-user, embedded WebView2 bootstrapper).

### Checked here (Linux, Node v24.22.1, npm 11.19.1)

- `npm pack` allowlist: final dry-run shows **246 files, 6,835,602 bytes packed**, includes `dist/cli/vortex.mjs`, excludes `docs/`. Temp global install from the tarball (`--offline`) exited 0.
- Installed `vortex --version` printed `14.0.0`; `vortex packs --json` included both packs and the lane label.
- `vortex install --all` into a temp home exited 0, wrote 3 files covering 4 adapters, second run all unchanged; doctor reported the four shortcuts OK. Diff-skip and `--yes` backup covered by `tests/install.test.ts`.
- `vortex doctor --json` exited 0 before and after install.
- Config shape tests for the Electron NSIS file, Tauri NSIS block and shell decision record pass.

### Not checked here (needs Windows or missing tools)

- No command was run on Windows; PowerShell `npm link`, `.cmd` shims and Windows PATH are unproven.
- `electron-builder` is not installed and not a repo dependency; the **NSIS installer was not built and not installed or uninstalled**.
- The Electron window was not launched here (`libglib-2.0.so.0` missing) and was not run on Windows; first-run Electron runtime download was not exercised in the temp prefix.
- Tauri was not built (no Rust/Cargo/MSVC/WebKit here) and Tauri does not have IPC parity.
- SmartScreen, antivirus, shortcuts, UAC/current-user behaviour and code signing are unverified.

## 3. Shell decision record

Short record: [docs/SHELL-DECISION.md](SHELL-DECISION.md).

- **Decision**: keep the **Electron fallback window as the Windows release shell for now**, and ship the Windows NSIS installer from the Electron config. Tauri stays in the repo as source-only alternate until it reaches parity; the shell was not switched.
- **Reasons**: Electron already has the working IPC (save design, doctor, build lanes/history, app screenshot, local compiled-project history, cancel); Tauri exposes only `cancel_launch` and an empty `vortexDesktop`; Electron uses the Node/npm toolchain already needed; Electron bundles Chromium so there is no WebView2 dependency.
- **Cost**: roughly 80–120 MB installer and 150–300 MB RAM for a window, periodic runtime updates, needs `electron-builder` plus Windows/Wine to build, unsigned SmartScreen warning unless a certificate is bought.
- **Risk on Jatin's machine (Windows, Intel Arc 140V, 8 GB RAM, Node 24)**: possible Arc driver flicker/blank window (mitigation: `--disable-gpu`, unverified); 8 GB RAM is tight but one window is lighter than an IDE, so measure before switching; unsigned installer triggers SmartScreen/possible antivirus warnings; Node 24 works with `engines >=22.18`; Electron bundles its own Node for the window.
- **What would change it**: Tauri reaches IPC parity with packaged-window tests; Rust/Cargo/MSVC and Tauri NSIS build/run work on the laptop; measured RAM/startup evidence favours Tauri with no Arc rendering issue; or Electron hits a real blocker on that laptop.

## 4. Local-only voice path

Active code: `src/v2/localVoice.ts`, `src/v2/Voice.tsx`, `src/v2/voice.ts`, `src/v2/settings.ts`, `src/v2/Slice2App.tsx`, `src/v2/slice0.css`. Tests: `tests/v2/local-voice.test.ts`, `tests/v2/voice.test.ts`.

- **Clearly local**: the field always shows `Local speech-to-text. Audio stays on this computer. No cloud speech service, no keys. Typing and paste always work.` The unavailable note is `No local speech model is installed here. Type or paste your words instead.`
- **No cloud path**: browser `SpeechRecognition` / `webkitSpeechRecognition` is disabled (`getSpeechRecognitionCtor()` returns `null`); the active voice code has no `fetch`, no URL, no keys and no browser speech service. The old `scripts/voice-eval.mjs` that faked browser speech recognition was removed. The optional engine is a desktop bridge (`window.vortexDesktop.localSpeech`) that is absent unless a local model is supplied later.
- **Permission step**: clicking `Speak locally` opens a permission panel that says local voice needs microphone permission and offers `Allow microphone` or `Type or paste instead`. Typing stays editable throughout.
- **Fallback always works**: `Paste or type instead` is always available; `Type or paste instead` also works from the permission panel. It opens a local text box and `Use these words` merges the words into the field. A denied/unavailable microphone or missing model drops into the same fallback with a plain note. No words are auto-sent.
- **What was proven on a real brief**: [VOICE-FALLBACK.md](evals/gate6/VOICE-FALLBACK.md) / [VOICE-FALLBACK.json](evals/gate6/VOICE-FALLBACK.json), generated by `scripts/voice-fallback-proof.mjs`. The real Avalanche dump through the same paste/merge helpers fills 6 of 9 answers and compiles **PASS 28/28**, domain `campaign-outreach`, style `avalanche-ink`, label in prompt and architecture. In the browser, the local label and permission panel appeared; a simulated denied microphone opened the fallback with the note `Microphone permission was not allowed. Type or paste your words instead.`; pasting the real dump into the fallback and pressing `Use these words` filled the field and the preview showed **6 of 9**, and `Start` carried the fills to question 7 of 9 (`Filled by dump, not asked again: idea, who, features, look, success, not`).
- **Unproven**: the microphone path and real local speech-to-text are **unproven**. No local speech model is installed or wired in this environment, no microphone was used, and the Electron bridge does not yet ship a model. The permission denial in the browser was simulated with a rejected `getUserMedia` call.

## 5. Checks and regenerated evidence

- `npm run typecheck` — exit 0.
- `npm run lint` — exit 0 (0 warnings).
- `npm test` — exit 0: **410 passed in 41 files** (was 398 in 39; new install tests, local voice tests, expanded gate 6 tests).
- `npm run build` — exit 0 (Vite chunk-size warning only; built index bundle and `dist/cli/vortex.mjs`).
- `node scripts/gate4-dogfood.mjs` — galaxy 28/28, avalanche 28/28, domain `campaign-outreach` / `campaign-outreach/tracker`, style `avalanche-ink`, dumpFills=6.
- `node scripts/gate6-proof.mjs` — avalanche visual prototype 28/28, avalanche-outreach 28/28, fourth-colour guard works, library and Pro axis OK; correction section updated.
- `node scripts/voice-fallback-proof.mjs` — typed/paste fallback 6/9 fills, 28/28, label OK, microphone path marked unproven.
- `node scripts/gate5-eval.mjs` — **50/50** (9 real / 41 synthetic), held-out **10/10**, calibration 6/6, negative controls 6/6, dev 40/40, mean 100, failures 0. Two-run stability hash (identical both runs): `df5062e11b22711b9b754583acffea608c840faab588f7b45865520536f8a3d1`. This is the new hash after the corrected `campaign-outreach` text; the turn 1 hash is superseded.
- `npm pack --json --dry-run` — 246 files, 6,835,602 bytes packed, `dist/cli/vortex.mjs` present, `docs/` excluded.

## 6. Limits and what Jatin needs

- **The compiler is not proven.** Gates are self-checks. Gate 0 still needs Jatin's Windows laptop.
- **Windows checks are still needed**: run the README commands on Windows (`npm install`, `npm link`, `vortex --version`, `vortex doctor`, `vortex install --all`); if desired, install `electron-builder` on the Windows machine and run `npm run desktop:dist:win` to build and test the NSIS installer and Electron window.
- **Mic checks are still needed**: install a real local speech model/bridge later, then test a real microphone; until then the fallback is the honest path.
- `profile/draft_template.md` and `profile/experience.md` were not attached, so the template body and proof values remain a labelled assumption in `campaign-outreach`.
- `package-lock.json` was not regenerated because the instruction was not to upgrade the lockfile; the source install uses `npm install` as documented.

## 7. Final status block

- **Status**: Gate 6 turn 2 complete (both turns of 2 done). Pushed to `jgundara07-afk/vortex-app` `main` with `GITHUB_TOKEN`; remote checked. No force push; no other repo pushed.
- **Completion %**: 100% of Gate 6 turn 2 scope. Windows installer/window execution, real microphone/model and Gate 0 remain outside what this environment can prove.
- **Done**: `campaign-outreach` corrected against the real attached files; installer path, npm entry, CLI bundle fix, `install --all` / `doctor` checks, Electron NSIS config and Tauri alternate config; shell decision record; local-only voice labels, permission step, typed/paste fallback, stale cloud eval removed, fallback proven on the real Avalanche brief; checks and screenshots; report, artifacts, commit and push.
- **In progress**: none for this turn.
- **Blocked**: NSIS installer build/install/uninstall, Electron window launch, Windows commands and Tauri build cannot be run here (no Windows, no `electron-builder`, missing system libraries/Rust); real local speech model and microphone are unproven; Gate 0 still needs Jatin's Windows laptop.
- **Next**: Jatin runs the README Windows commands and records the result; optionally builds and runs the Electron NSIS installer on Windows; later adds a local speech model bridge and tests a real mic; Gate 0 on the Windows laptop.
- **Build Receipt**: typecheck exit 0; lint exit 0; tests **410 passed in 41 files**; build exit 0; test count 410; commit and remote hash reported in the final chat reply. All artifacts labeled `Built from Vortex rules. No model lane ran.`
