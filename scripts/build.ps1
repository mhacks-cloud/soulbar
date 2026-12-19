# SOULBAR — build de produção.
# Roda os testes e usa o atlas versionado para gerar o executável + instalador NSIS em
# src-tauri\target\release\ (soulbar.exe) e src-tauri\target\release\bundle\nsis\.
param([switch]$SkipTests)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path += ";$env:USERPROFILE\.cargo\bin"
if (-not (Test-Path public/assets/atlas.png) -or -not (Test-Path public/assets/atlas.json)) { throw "Atlas aprovado ausente. Restaure public/assets/ do repositório." }
if (-not $SkipTests) {
  npm test
  if ($LASTEXITCODE) { throw "testes TypeScript falharam" }
  npm run test:rust
  if ($LASTEXITCODE) { throw "testes Rust falharam" }
}
npx tauri build
if ($LASTEXITCODE) { throw "build falhou" }
Get-ChildItem src-tauri\target\release\soulbar.exe, src-tauri\target\release\bundle\nsis\*.exe | Format-Table Name, @{n="MB";e={[math]::Round($_.Length/1MB,1)}}, FullName -AutoSize
