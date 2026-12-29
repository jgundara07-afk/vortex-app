# V14-A01 real Electron window proof

- Date: 2026-12-29T04:46:28.750Z
- Host: linux x64; Electron 45.8.2; Linux headless ozone window (virtual display, no physical screen).
- Command: `node scripts/a01-electron-proof.mjs` (orchestrator/CI only; not a product path).
- CLI path: bare `node bin/vortex.mjs` opened the real Electron fallback window under `VORTEX_DESKTOP_HEADLESS=1`; no localhost server, no terminal questionnaire.

## Screenshots (real Electron BrowserWindow, exact content size)
- 1440x900: `docs/v14/screenshots/a01-window-1440x900.png` (1440x900, 153244 bytes)
- 768x900: `docs/v14/screenshots/a01-window-768x900.png` (768x900, 131328 bytes)

## Live DOM audit through CDP on the CLI-launched window
```json
{
  "url": "file:///workspace/chats/0ffb26b229793f0602a6dad3/wt-r5-a01/dist/index.html",
  "shell": "",
  "home": true,
  "mark": "V",
  "markBg": "rgb(139, 92, 246)",
  "start": "Start a new build",
  "title": "What do you want to build?",
  "hasLocalhost": false,
  "hasTerminalQuestionnaire": false,
  "bodyHead": "VORTEX Settings Pro off V HOME · VORTEX 14 What do you want to build? One line is enough. Start a new build, and it shows up here next time. Start a new build No projects yet. Star"
}
```

## Verdict
- Logo V mark: PASS. Muted purple Home card and Start a new build action: PASS. Home screen in the real Electron window: PASS. No terminal questionnaire: PASS. No localhost URL: PASS. CLI close writes only `.vortex/CANCELLED`: PASS.
- A01 can move to PASS on this host for the real Electron fallback window, with the disclosed limit that the window ran on the headless ozone platform (no physical display) and the Windows Tauri/NSIS build is still unproven (Gate 0 Windows stays Jatin-side).

## Raw log
```
# V14-A01 Windows/Electron window proof (2026-12-29T04:46:25.098Z)
Host: linux x64; Electron 45.8.2; headless ozone platform.
PASS screenshot a01-window-1440x900.png: 1440x900, 153244 bytes; Vortex window screenshot: /workspace/chats/0ffb26b229793f0602a6dad3/wt-r5-a01/docs/v14/screenshots/a01-window-1440x900.png (1440x900, electron-fallback)
PASS screenshot a01-window-768x900.png: 768x900, 131328 bytes; Vortex window screenshot: /workspace/chats/0ffb26b229793f0602a6dad3/wt-r5-a01/docs/v14/screenshots/a01-window-768x900.png (768x900, electron-fallback)
CLI window DOM: {"url":"file:///workspace/chats/0ffb26b229793f0602a6dad3/wt-r5-a01/dist/index.html","shell":"","home":true,"mark":"V","markBg":"rgb(139, 92, 246)","start":"Start a new build","title":"What do you want to build?","hasLocalhost":false,"hasTerminalQuestionnaire":false,"bodyHead":"VORTEX Settings Pro off V HOME · VORTEX 14 What do you want to build? One line is enough. Start a new build, and it shows up here next time. Start a new build No projects yet. Star"}
CLI output: Vortex 14.0.0 - opening the Electron fallback window.
CLI project .vortex flags after close: CANCELLED
```
