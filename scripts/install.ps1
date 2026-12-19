# SOULBAR — instalação do ambiente de desenvolvimento (Windows 10/11).
# Verifica Node, Rust e o compilador MSVC; instala as dependências npm e
# usa o atlas de sprites versionado. Não instala nada no sistema sem avisar.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

function Test-Cmd($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }
$env:Path += ";$env:USERPROFILE\.cargo\bin"

$missing = @()
if (-not (Test-Cmd node))  { $missing += "Node.js 22.12+ ou 24+ (https://nodejs.org)" }
if (-not (Test-Cmd cargo)) { $missing += "Rust (https://rustup.rs) — toolchain stable-x86_64-pc-windows-msvc" }
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$hasMsvc = (Test-Path $vswhere) -and (& $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath)
if (-not $hasMsvc) { $missing += "Visual Studio Build Tools com 'Desenvolvimento para desktop com C++' (winget install Microsoft.VisualStudio.2022.BuildTools)" }
$wv2 = Get-ItemProperty "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" -ErrorAction SilentlyContinue
if (-not $wv2) { $wv2 = Get-ItemProperty "HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" -ErrorAction SilentlyContinue }
if (-not $wv2) { $missing += "Microsoft Edge WebView2 Runtime (já vem no Windows 11)" }

if ($missing.Count) {
  Write-Host "Pré-requisitos ausentes:" -ForegroundColor Yellow
  $missing | ForEach-Object { Write-Host "  - $_" }
  Write-Host "Instale-os e rode este script novamente."
  exit 1
}

Write-Host "node $(node --version) · $(cargo --version)" -ForegroundColor DarkGray
npm install
if ($LASTEXITCODE) { throw "npm install falhou" }
if (-not (Test-Path public/assets/atlas.png) -or -not (Test-Path public/assets/atlas.json)) { throw "Atlas aprovado ausente. Restaure public/assets/ do repositório." }
Write-Host "Pronto. Use .\scripts\dev.ps1 para rodar o jogo." -ForegroundColor Green
