# Vortex R6 Windows live proof helper.
# One sitting for A01, A02, A09, A10, A12, A13. No secrets are collected.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows-live-proof.ps1 -GalaxyDir "C:\path\to\galaxy"
param(
  [string]$GalaxyDir = "",
  [string]$OpenCodeModel = "",
  [switch]$SkipFreshInstall,
  [switch]$SkipGalaxy
)

$ErrorActionPreference = "Continue"
$RepoRoot = (Get-Location).Path
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$OutDir = Join-Path $RepoRoot "docs\v14\live-proof\windows-$Stamp"
$Logs = Join-Path $OutDir "logs"
$Shots = Join-Path $OutDir "screenshots"
$Fixture = Join-Path $OutDir "fixture-project"
$Fresh = Join-Path $OutDir "fresh-clone"
$Galaxy = Join-Path $OutDir "galaxy"
foreach ($d in @($OutDir, $Logs, $Shots, $Fixture, $Galaxy)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

$Results = New-Object System.Collections.ArrayList
function Add-Result([string]$id, [string]$status, [string]$note) {
  [void]$Results.Add([pscustomobject]@{ id = $id; status = $status; note = $note; at = (Get-Date).ToString("o") })
  Write-Host ("[{0}] {1} - {2}" -f $status, $id, $note)
}
function Invoke-Logged([string]$name, [string]$exe, [string[]]$arguments, [string]$cwd = $RepoRoot) {
  $log = Join-Path $Logs ("$name.log")
  Write-Host ("RUN {0}: {1} {2}" -f $name, $exe, ($arguments -join " "))
  Push-Location $cwd
  try {
    $out = & $exe @arguments 2>&1 | Out-String
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  "COMMAND: $exe $($arguments -join ' ')`nCWD: $cwd`nEXIT: $code`n`n$out" | Set-Content -Path $log -Encoding UTF8
  return [pscustomobject]@{ code = $code; output = $out; log = $log }
}
function Save-Screen([string]$name) {
  try {
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    $bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
    $gfx = [System.Drawing.Graphics]::FromImage($bmp)
    $gfx.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
    $path = Join-Path $Shots $name
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $gfx.Dispose(); $bmp.Dispose()
    Add-Result $name "CAPTURED" "Saved $path"
  } catch {
    Add-Result $name "FAILED" "Screen capture failed: $($_.Exception.Message)"
  }
}
function Pause-Step([string]$text) {
  Write-Host ""
  Write-Host "==== $text ====" -ForegroundColor Cyan
  Read-Host "Press Enter when this step is done (or Ctrl+C to stop)" | Out-Null
}

Write-Host "Vortex Windows live proof -> $OutDir"
Add-Result "preflight" "INFO" "Node $(node --version), npm $(npm --version), repo $(git rev-parse --short HEAD)"

# ---------- Fresh source build in the working checkout ----------
$r = Invoke-Logged "01-node-npm" "node" @("--version")
$r = Invoke-Logged "01-npm-install" "npm.cmd" @("install")
if ($r.code -ne 0) { Add-Result "A13-npm-install" "FAILED" "npm install exit $($r.code); see logs\01-npm-install.log" }
$r = Invoke-Logged "01-build" "npm.cmd" @("run", "build")
if ($r.code -ne 0) { Add-Result "build" "FAILED" "npm run build exit $($r.code); see logs\01-build.log" }
$r = Invoke-Logged "01-version" "node" @("bin\vortex.mjs", "--version")
$r = Invoke-Logged "01-doctor" "node" @("bin\vortex.mjs", "doctor", "--json")
Copy-Item -Force (Join-Path $Logs "01-doctor.log") (Join-Path $Logs "doctor.json") -ErrorAction SilentlyContinue
$r = Invoke-Logged "01-install-adapters" "node" @("bin\vortex.mjs", "install", "--all")
if ($r.code -eq 0) { Add-Result "A02-adapters" "OK" "Adapters written; see logs\01-install-adapters.log" } else { Add-Result "A02-adapters" "FAILED" "Install adapters exit $($r.code)" }

# ---------- A01 real Electron window screenshots ----------
$electron = Join-Path $RepoRoot "node_modules\.bin\electron.cmd"
if (Test-Path $electron) {
  $main = Join-Path $RepoRoot "desktop\electron\main.cjs"
  foreach ($vp in @(@(1440, 900, "A01-window-1440x900.png"), @(768, 900, "A01-window-768x900.png"))) {
    $shot = Join-Path $Shots $vp[2]
    $r = Invoke-Logged ("a01-" + $vp[2]) $electron @($main, "--idea=private galaxy music library", "--screen=home", "--screenshot=$shot", "--width=$($vp[0])", "--height=$($vp[1])")
    if ((Test-Path $shot) -and $r.code -eq 0) { Add-Result "A01-window" "CAPTURED" ($vp[2] + " real Electron window screenshot") } else { Add-Result "A01-window" "FAILED" ("See logs\a01-" + $vp[2] + ".log") }
  }
} else {
  Add-Result "A01-window" "FAILED" "Electron not found at node_modules\.bin\electron.cmd. Run npm install."
}

# ---------- Fixture project for A02 / A09 / A10 ----------
@"
# Fixture project for Vortex live proof

A small local folder used to prove a live OpenCode background turn, checkpoint and SENT.md.
"@ | Set-Content -Path (Join-Path $Fixture "README.md") -Encoding UTF8
Add-Result "fixture" "OK" "Created $Fixture"

# ---------- A02 live host slash ----------
Write-Host ""
Write-Host "A02: Open a terminal in $Fixture, start OpenCode, run: /vortex a private galaxy music library" -ForegroundColor Yellow
Write-Host "The Vortex window must open prefilled with the idea. Capture that window as screenshots\A02-host-slash.png."
Write-Host "If OpenCode is not installed, record the host error in logs\a02-host.txt and try another host (Claude Code, Codex `$vortex, or Freebuff /skills)."
Pause-Step "After the live host slash opened the app prefilled, save screenshots\A02-host-slash.png, then finish or cancel the window"
if (Test-Path (Join-Path $Shots "A02-host-slash.png")) { Add-Result "A02-host-slash" "CAPTURED" "A02-host-slash.png exists" } else { Add-Result "A02-host-slash" "MISSING" "Save screenshots\A02-host-slash.png and write the host name in logs\a02-host.txt" }
if (Test-Path (Join-Path $Fixture ".vortex\VORTEX-PROMPT.md")) { Add-Result "A02-artifact" "OK" "fixture-project\.vortex\VORTEX-PROMPT.md exists" } else { Add-Result "A02-artifact" "MISSING" "No fixture-project\.vortex\VORTEX-PROMPT.md yet" }
$hostNote = Read-Host "Type the host and slash that worked (for example: opencode /vortex). Leave blank if it failed"
if (-not [string]::IsNullOrWhiteSpace($hostNote)) {
  "host/slash: $hostNote" | Set-Content -Path (Join-Path $Logs "a02-launch.txt") -Encoding UTF8
  Add-Result "A02-launch" "OK" "Host and slash recorded in logs\a02-launch.txt"
} else {
  Add-Result "A02-launch" "MISSING" "No host/slash note; A02 stays PARTIAL until logs\a02-launch.txt is written"
}

# ---------- A09 + A10 live OpenCode turn and loop ----------
Write-Host ""
Write-Host "A09/A10: Launch the app from the fixture folder:" -ForegroundColor Yellow
Write-Host "  Push-Location `"$Fixture`"; node `"$RepoRoot\bin\vortex.mjs`"; Pop-Location"
Write-Host "In the window: turn Pro on, open Build, confirm folder is $Fixture, choose lane 'OpenCode (first)', press Start build."
Write-Host "Wait for the real OpenCode turn and the real checkpoint. Save screenshots\A09-checkpoint.png."
Write-Host "Press Send back with one line (for example: Make the heading shorter). Confirm .vortex\SENT.md appears."
Write-Host "During the run capture A10 live loop as screenshots\A10-live-loop.png (and A10-live-blocked.png if a blocked state appears)."
Pause-Step "After the live OpenCode turn, checkpoint screenshot, Send back / SENT.md and A10 live-loop capture are done"
if (Test-Path (Join-Path $Shots "A09-checkpoint.png")) { Add-Result "A09-checkpoint" "CAPTURED" "A09-checkpoint.png exists" } else { Add-Result "A09-checkpoint" "MISSING" "Save the real checkpoint as screenshots\A09-checkpoint.png" }
if (Test-Path (Join-Path $Shots "A10-live-loop.png")) { Add-Result "A10-live-loop" "CAPTURED" "A10-live-loop.png exists" } else { Add-Result "A10-live-loop" "MISSING" "Save the live loop or blocked state of the installed build; A10 stays PARTIAL" }
$loopNote = Read-Host "Type what the live loop showed: stage labels, percentage boxes, auto/manual, blocked/decision. Leave blank if no live loop view"
if (-not [string]::IsNullOrWhiteSpace($loopNote)) {
  "A10 observed: $loopNote" | Set-Content -Path (Join-Path $Logs "a10-loop.txt") -Encoding UTF8
  Add-Result "A10-loop" "OK" "Observed loop text recorded in logs\a10-loop.txt"
} else {
  Add-Result "A10-loop" "MISSING" "No A10 live-loop note; A10 stays PARTIAL until logs\a10-loop.txt is written"
}
$sent = Join-Path $Fixture ".vortex\SENT.md"
if (Test-Path $sent) {
  Copy-Item -Force $sent (Join-Path $Logs "A09-SENT.md")
  $sentText = Get-Content -Raw $sent
  $hasFields = ($sentText -match "tool") -and ($sentText -match "folder") -and ($sentText -match "session") -and ($sentText -match "text")
  if ($hasFields) { Add-Result "A09-SENT" "OK" "Real SENT.md copied to logs\A09-SENT.md with tool/folder/session/text" } else { Add-Result "A09-SENT" "FAILED" "SENT.md exists but is missing expected fields; copied to logs\A09-SENT.md" }
} else { Add-Result "A09-SENT" "MISSING" "No fixture-project\.vortex\SENT.md. Send back must write it; never call sent false sent." }
foreach ($f in @("history.json", "VORTEX-PROMPT.md")) {
  $src = Join-Path $Fixture ".vortex\$f"
  if (Test-Path $src) { Copy-Item -Force $src (Join-Path $Logs ("A09-" + $f)) }
}
$ocv = Invoke-Logged "a09-opencode-version" "opencode.cmd" @("--version")
if ($ocv.code -eq 0) { Add-Result "A09-OpenCode" "OK" ("OpenCode " + $ocv.output.Trim()) } else { Add-Result "A09-OpenCode" "FAILED" "opencode --version failed; see logs\a09-opencode-version.log" }

# ---------- A12 Galaxy through-app delta ----------
if (-not $SkipGalaxy -and $GalaxyDir -and (Test-Path $GalaxyDir)) {
  $g = (Resolve-Path $GalaxyDir).Path
  $r = Invoke-Logged "a12-galaxy-before-status" "git" @("-C", $g, "status", "--short")
  Copy-Item -Force (Join-Path $Logs "a12-galaxy-before-status.log") (Join-Path $Galaxy "before-status.txt")
  $r = Invoke-Logged "a12-galaxy-before-commit" "git" @("-C", $g, "rev-parse", "HEAD")
  Write-Host ""
  Write-Host "A12: Run the design delta and metadata delta through the Vortex app in $g with the live OpenCode turn." -ForegroundColor Yellow
  Write-Host "  Push-Location `"$g`"; node `"$RepoRoot\bin\vortex.mjs`" --cwd `"$g`"; Pop-Location"
  Write-Host "Save before/after screenshots as screenshots\A12-galaxy-before.png and A12-galaxy-after.png."
  Pause-Step "After the Galaxy through-app delta and section 12 functional checks are done"
  if (Test-Path (Join-Path $Shots "A12-galaxy-before.png") -and (Test-Path (Join-Path $Shots "A12-galaxy-after.png"))) { Add-Result "A12-screenshots" "CAPTURED" "before/after screenshots exist" } else { Add-Result "A12-screenshots" "MISSING" "Save A12-galaxy-before.png and A12-galaxy-after.png" }
  $r = Invoke-Logged "a12-galaxy-after-status" "git" @("-C", $g, "status", "--short")
  Copy-Item -Force (Join-Path $Logs "a12-galaxy-after-status.log") (Join-Path $Galaxy "after-status.txt")
  $r = Invoke-Logged "a12-galaxy-diff" "git" @("-C", $g, "diff")
  Copy-Item -Force (Join-Path $Logs "a12-galaxy-diff.log") (Join-Path $Galaxy "galaxy-diff.patch")
  $r = Invoke-Logged "a12-galaxy-diff-stat" "git" @("-C", $g, "diff", "--stat")
  Copy-Item -Force (Join-Path $Logs "a12-galaxy-diff-stat.log") (Join-Path $Galaxy "diff-stat.txt")
  if ((Get-Item (Join-Path $Galaxy "galaxy-diff.patch")).Length -gt 0) { Add-Result "A12-diff" "OK" "Galaxy diff captured in galaxy\galaxy-diff.patch" } else { Add-Result "A12-diff" "MISSING" "Galaxy diff is empty; no through-app delta was recorded" }
} else {
  Add-Result "A12" "SKIPPED" "No -GalaxyDir given or folder missing; A12 stays PARTIAL"
}

# ---------- A13 fresh clone / install / doctor / NSIS ----------
if (-not $SkipFreshInstall) {
  $r = Invoke-Logged "a13-git-clone" "git" @("clone", "https://github.com/jgundara07-afk/vortex-app.git", $Fresh) $OutDir
  if ($r.code -eq 0) {
    $r = Invoke-Logged "a13-npm-install" "npm.cmd" @("install") $Fresh
    $r = Invoke-Logged "a13-build" "npm.cmd" @("run", "build") $Fresh
    $r = Invoke-Logged "a13-version" "node" @("bin\vortex.mjs", "--version") $Fresh
    $r = Invoke-Logged "a13-doctor" "node" @("bin\vortex.mjs", "doctor") $Fresh
    Copy-Item -Force (Join-Path $Logs "a13-doctor.log") (Join-Path $Fresh "doctor.txt") -ErrorAction SilentlyContinue
    $r = Invoke-Logged "a13-install-adapters" "node" @("bin\vortex.mjs", "install", "--all") $Fresh
    $r = Invoke-Logged "a13-npm-pack" "npm.cmd" @("pack") $Fresh
    Copy-Item -Force (Join-Path $Logs "a13-npm-pack.log") (Join-Path $Fresh "pack.txt") -ErrorAction SilentlyContinue
    $r = Invoke-Logged "a13-electron-builder-install" "npm.cmd" @("install", "--no-save", "electron-builder") $Fresh
    $r = Invoke-Logged "a13-desktop-dist-win" "npm.cmd" @("run", "desktop:dist:win") $Fresh
    Copy-Item -Force (Join-Path $Logs "a13-desktop-dist-win.log") (Join-Path $Fresh "desktop-dist-win.log") -ErrorAction SilentlyContinue
    $exe = Get-ChildItem -Path (Join-Path $Fresh "release") -Filter "Vortex-Setup-*.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($exe) { Add-Result "A13-NSIS" "BUILT" $exe.FullName } else { Add-Result "A13-NSIS" "FAILED" "No release\Vortex-Setup-*.exe; see logs\a13-desktop-dist-win.log" }
    $r = Invoke-Logged "a13-tauri" "npm.cmd" @("run", "desktop:build") $Fresh
    Copy-Item -Force (Join-Path $Logs "a13-tauri.log") (Join-Path $Fresh "tauri.log") -ErrorAction SilentlyContinue
    if ($r.code -eq 0) { Add-Result "A13-Tauri" "BUILT" "Tauri build exit 0" } else { Add-Result "A13-Tauri" "FAILED" "Tauri build exit $($r.code); see fresh-clone\tauri.log" }
    Write-Host "A13: If the NSIS installer built, run it once, open Vortex from Start menu, run 'vortex doctor' in a new PowerShell, and save screenshots\A13-doctor.png and A13-installed-app.png."
    Pause-Step "After the NSIS installer / Start-menu app / fresh PowerShell doctor checks are done"
    foreach ($p in @("A13-doctor.png", "A13-installed-app.png")) {
      if (Test-Path (Join-Path $Shots $p)) { Add-Result $p "CAPTURED" "Screenshot exists" } else { Add-Result $p "MISSING" "Save screenshots\$p if the installer ran" }
    }
  } else {
    Add-Result "A13" "FAILED" "Fresh clone failed; see logs\a13-git-clone.log"
  }
} else {
  Add-Result "A13" "SKIPPED" "Fresh install skipped by flag; A13 stays PARTIAL"
}

# ---------- Summary, RESULT.md, zip ----------
$Results | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $OutDir "summary.json") -Encoding UTF8
$md = New-Object System.Collections.Generic.List[string]
$md.Add("# Vortex Windows live proof result - $Stamp")
$md.Add("")
$md.Add("- Repo: ``$RepoRoot``")
$md.Add("- Output: ``$OutDir``")
$md.Add("- Rules: no secrets collected. A02, A09, A10, A12, A13 stay PARTIAL until reviewed live artifacts exist.")
$md.Add("")
$md.Add("| Item | Status | Note |")
$md.Add("|---|---|---|")
foreach ($item in $Results) { $md.Add("| $($item.id) | $($item.status) | $($item.note -replace '\|', '/') |") }
$md.Add("")
$md.Add("## Files in this folder")
foreach ($f in (Get-ChildItem -Recurse -File $OutDir | Where-Object { $_.FullName -notlike "*\fresh-clone\*" } | Select-Object -ExpandProperty FullName)) { $md.Add("- ``$($f.Replace($OutDir, '.'))``") }
$md -join "`n" | Set-Content -Path (Join-Path $OutDir "RESULT.md") -Encoding UTF8
$zip = "$OutDir.zip"
try {
  Compress-Archive -Path (Join-Path $OutDir "*") -DestinationPath $zip -Force
  Write-Host "Wrote $zip"
} catch {
  Write-Host "Zip failed: $($_.Exception.Message). Zip the folder manually."
}
Write-Host ""
Write-Host "Send back: $zip and the RESULT.md result line. Do not send secrets." -ForegroundColor Green
