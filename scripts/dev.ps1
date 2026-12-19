# SOULBAR — modo desenvolvimento.
#   .\scripts\dev.ps1          janela nativa transparente (Tauri + Vite com recarga)
#   .\scripts\dev.ps1 -Web     só o navegador em http://localhost:1420 (simula a área de trabalho)
#   .\scripts\dev.ps1 -Editor  editor de cenas em http://localhost:1420/?editor
param([switch]$Web, [switch]$Editor)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path += ";$env:USERPROFILE\.cargo\bin"
if (-not (Test-Path node_modules)) { npm install }
if (-not (Test-Path public/assets/atlas.png) -or -not (Test-Path public/assets/atlas.json)) { throw "Atlas aprovado ausente. Restaure public/assets/ do repositório." }
if ($Web -or $Editor) {
  if ($Editor) { Write-Host "Abra http://localhost:1420/?editor" -ForegroundColor Cyan }
  npm run dev
} else {
  npm run dev:desktop
}
