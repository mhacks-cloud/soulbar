# SOULBAR — todos os testes automatizados.
#   .\scripts\test.ps1           TypeScript (Vitest) + Rust (cargo test) + checagem de tipos
#   .\scripts\test.ps1 -Native   também o teste de click-through na janela real
#                                (o SOULBAR precisa estar aberto; o cursor é movido por ~5 s)
param([switch]$Native, [switch]$WithHud)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path += ";$env:USERPROFILE\.cargo\bin"
npx tsc --noEmit; if ($LASTEXITCODE) { throw "checagem de tipos falhou" }
npm test;          if ($LASTEXITCODE) { throw "Vitest falhou" }
npm run test:rust; if ($LASTEXITCODE) { throw "cargo test falhou" }
if ($Native) {
  if ($WithHud) { & "$PSScriptRoot\test-clickthrough.ps1" -WithHud } else { & "$PSScriptRoot\test-clickthrough.ps1" }
}
