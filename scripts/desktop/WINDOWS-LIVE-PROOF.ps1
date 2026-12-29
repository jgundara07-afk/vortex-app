# Vortex desktop live proof for Jatin's Windows machine.
# Installs dependencies, builds the desktop UI, opens the real Electron window, walks Home to
# build start with a real provider, runs one edit and one Undo in Iteration, screenshots each
# step at 1440x900 and 375x812, and writes a RESULT.md verdict.
#
# Usage (from the repo root, PowerShell):
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\desktop\WINDOWS-LIVE-PROOF.ps1
# Optional:
#   -SkipInstall        skip npm ci (dependencies already installed)
#   -SkipBuild          skip npm run build (dist already built)
#
# No secrets are collected or printed. The real provider must already be installed and signed in
# on this machine (OpenCode, Claude Code, Codex or Freebuff).

param(
  [switch]$SkipInstall,
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $RepoRoot
Write-Host "Vortex Windows live proof in $RepoRoot"

function Require-Command([string]$name) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    Write-Host "MISSING: $name is not on PATH. Install Node.js 20 or newer from https://nodejs.org and run this script again."
    exit 3
  }
}

Require-Command "node"
Require-Command "npm"
Write-Host ("node " + (node --version) + ", npm " + (npm --version))

if (-not $SkipInstall) {
  Write-Host "== Installing dependencies (npm ci) =="
  npm ci
  if ($LASTEXITCODE -ne 0) { Write-Host "npm ci failed with exit $LASTEXITCODE"; exit $LASTEXITCODE }
}

if (-not $SkipBuild) {
  Write-Host "== Building desktop UI (npm run build) =="
  npm run build
  if ($LASTEXITCODE -ne 0) { Write-Host "npm run build failed with exit $LASTEXITCODE"; exit $LASTEXITCODE }
}

if (-not (Test-Path (Join-Path $RepoRoot "dist\index.html"))) {
  Write-Host "dist\index.html is missing. Run without -SkipBuild."
  exit 3
}

Write-Host "== Opening the desktop app and running the proof =="
node scripts\desktop\win-live-proof.mjs
$code = $LASTEXITCODE

$latest = Join-Path $RepoRoot "docs\live-verdict\WINDOWS-LIVE-RESULT-LATEST.md"
if (Test-Path $latest) {
  Write-Host ""
  Write-Host "== RESULT.md =="
  Get-Content $latest | ForEach-Object { Write-Host $_ }
  Write-Host ""
  Write-Host "Full RESULT.md and screenshots are under docs\live-verdict\windows-live-proof-*"
} else {
  Write-Host "No RESULT.md was written. Exit code $code."
}

# Exit codes: 0 PASS, 1 FAIL (a step ran and did not hold), 2 PARTIAL (a live step was not run or not proven), 3 setup problem.
exit $code
