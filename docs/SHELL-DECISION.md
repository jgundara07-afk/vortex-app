# Shell decision record: Electron versus Tauri

Date: 2026-12-28. Owner: Jatin. Built from Vortex rules. No model lane ran.

## Decision

Keep the **Electron fallback window as the Windows release shell for now**. Keep the Tauri source and config in the repo as an alternate path, but do not switch the shell in Gate 6 turn 2. Ship the Windows installer as an Electron NSIS installer (current-user install) from `desktop/electron/electron-builder.yml`.

## Reasons

- **Feature parity today.** The Electron main process already carries the working IPC: save design, doctor, build lanes and history, app screenshot, local compiled-project history, and cancel. The Tauri library exposes only `cancel_launch` and sets `window.vortexDesktop` to an empty frozen object, so a Tauri build would open the UI without those paths.
- **Build toolchain on hand.** The Electron path uses Node and npm, which are already required. A Tauri build needs Rust, Cargo, MSVC Build Tools and the WebView2 runtime; `tauri info` here reports `rustc`, `Cargo` and the Linux WebKit/rsvg prerequisites missing. None of those can be verified here.
- **One shell to test.** A single Windows person maintaining this app should not carry two shells with different IPC and two installer paths until Tauri reaches parity.
- **Electron bundles Chromium.** No WebView2 dependency or network bootstrapper is needed at install time on Windows.

## Cost

- Electron adds roughly 80–120 MB to the installer and around 150–300 MB RAM for one window; Tauri uses the installed WebView2 and is smaller at rest.
- Electron needs periodic runtime security updates, and the app ships one more runtime to keep current.
- Packaging needs `electron-builder` (not currently in `package.json`; install it on the build machine or add it later) plus Windows or Wine. The NSIS installer is unsigned unless a code-signing certificate is bought, so SmartScreen will warn on first run.
- Keeping the Tauri source until parity costs a little maintenance and a second config to keep honest.

## Risk on Jatin's machine (Windows, Intel Arc 140V, 8 GB RAM, Node 24)

- **Intel Arc 140V (Xe2) GPU:** Chromium/Electron uses hardware acceleration. Current Arc drivers are fine, but some older drivers can cause flicker or a blank window. Mitigation: if that happens, launch with `--disable-gpu` (add the flag in `main.cjs` or the shortcut) and record the result. This is unverified on the actual laptop.
- **8 GB RAM:** Electron plus a browser and an editor can get tight, but one Vortex window stays lighter than a full IDE. The 8 GB limit argues for measuring real memory before deciding on Tauri, not for switching blind now. If the CLI runs on Node 24, it is compatible (`engines` is `>=22.18`).
- **WebView2 and Tauri:** Tauri would lean on Edge WebView2, which is usually present on Windows 11 and can be embedded or bootstrapped, but that is another unknown on this machine. Electron avoids that dependency by bundling Chromium.
- **Installer risk:** unsigned NSIS gives a SmartScreen "unknown publisher" warning. A current-user install avoids UAC admin prompts. Antivirus false positives are possible with unsigned Electron installers and must be checked on the laptop.
- **Node 24:** the CLI, `vortex install --all` and `vortex doctor` need Node 22.18 or newer; Node 24 works. Electron bundles its own Node for the window, so the window does not depend on the system Node at runtime.

## What would change the decision

1. Tauri reaches IPC parity: save design, local history, doctor, build lanes, app screenshot and cancel all work, with tests on the packaged window.
2. Jatin installs Rust, Cargo and the MSVC build tools, and a Tauri NSIS installer builds and runs on the Windows laptop.
3. Measured evidence on the 8 GB / Intel Arc 140V laptop shows Tauri uses meaningfully less RAM or starts much faster, with no rendering problem on Arc drivers.
4. Electron shows a real blocker on that laptop (Arc rendering bug, SmartScreen/antivirus block, or installer size that cannot be accepted), and Tauri clears the parity bar above.

Until then: Electron ships; Tauri stays source-only and unproven.

## Verification limits

Here on Linux I can check the package tarball, the installed `vortex` entry, `vortex install --all`, `vortex doctor` output and the config files. I cannot build or run the Electron window in this container (the Electron binary needs `libglib-2.0.so.0`, which is missing), cannot build the NSIS installer, and cannot run anything on Windows. Windows execution, the NSIS install/uninstall flow, arc-driver rendering and SmartScreen remain unproven until tried on Jatin's laptop.
