# Teste nativo do click-through por pixel (Windows).
# Move o cursor para pontos transparentes e opacos da janela do SOULBAR e
# pergunta ao Windows (WindowFromPoint) qual janela receberia o clique.
# Requer o SOULBAR em execução. Restaura a posição do cursor no final.
# -WithHud: classe já escolhida (botões de menu do HUD visíveis).
param([string]$Report = "docs/clickthrough-report.json", [switch]$WithHud)
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
}
"@
[W]::SetProcessDPIAware() | Out-Null
$proc = Get-Process soulbar -ErrorAction Stop | Select-Object -First 1
$target = [IntPtr]::Zero
$cb = [W+EnumProc]{ param($h, $l)
  $p = 0; [W]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($p -eq $proc.Id -and [W]::IsWindowVisible($h)) {
    $sb = New-Object System.Text.StringBuilder 64; [W]::GetWindowText($h, $sb, 64) | Out-Null
    if ($sb.ToString() -eq "SOULBAR") { $script:target = $h; return $false }
  }
  return $true }
[W]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
if ($target -eq [IntPtr]::Zero) { throw "janela do SOULBAR não encontrada" }
$r = New-Object W+RECT; [W]::GetWindowRect($target, [ref]$r) | Out-Null
$w = $r.R - $r.L; $h = $r.B - $r.T
$k = $w / 570.0                     # px físicos por px do jogo
$headroom = $h - [Math]::Round(190 * $k)
function StagePt($sx, $sy) { @{ X = [int]($r.L + $sx * $k); Y = [int]($r.T + $headroom + $sy * $k) } }
$points = @(
  @{ name = "ceu entre as arvores (transparente)"; pt = StagePt 200 40;  expectSoulbar = $false },
  @{ name = "copa da cerejeira esquerda (opaco)"; pt = StagePt 60 95;    expectSoulbar = $true },
  @{ name = "chao de grama (opaco)";              pt = StagePt 300 178;  expectSoulbar = $true },
  @{ name = "vao entre as vigas do torii (transparente)"; pt = StagePt 340 104;  expectSoulbar = $false },
  @{ name = "abaixo da ponta arredondada do chao (transparente)"; pt = StagePt 1 188; expectSoulbar = $false },
  @{ name = "area de menus vazia (transparente)"; pt = @{ X = [int]($r.L + 20 * $k); Y = [int]($r.T + 10 * $k) }; expectSoulbar = $false },
  @{ name = "placa da area no HUD (interativo)"; pt = StagePt 40 14; expectSoulbar = $true }
)
if ($WithHud) {
  $points += @(
    @{ name = "botao Configuracoes do HUD (interativo)"; pt = StagePt 554 16; expectSoulbar = $true },
    @{ name = "botao Personagem do HUD (interativo)";    pt = StagePt 400 16; expectSoulbar = $true },
    @{ name = "vao entre HUD e arvore (transparente)";   pt = StagePt 440 40; expectSoulbar = $false }
  )
}
$orig = New-Object W+POINT; [W]::GetCursorPos([ref]$orig) | Out-Null
$results = @()
foreach ($p in $points) {
  [W]::SetCursorPos($p.pt.X, $p.pt.Y) | Out-Null
  Start-Sleep -Milliseconds 450
  $pp = New-Object W+POINT; $pp.X = $p.pt.X; $pp.Y = $p.pt.Y
  $hw = [W]::GetAncestor([W]::WindowFromPoint($pp), 2)
  $pid2 = 0; [W]::GetWindowThreadProcessId($hw, [ref]$pid2) | Out-Null
  $ex = [W]::GetWindowLong($target, -20)
  $isSb = ($pid2 -eq $proc.Id)
  $results += [pscustomobject]@{ ponto = $p.name; x = $p.pt.X; y = $p.pt.Y; janelaEhSoulbar = $isSb; esperado = $p.expectSoulbar; ok = ($isSb -eq $p.expectSoulbar); wsExTransparent = (($ex -band 0x20) -ne 0) }
}
[W]::SetCursorPos($orig.X, $orig.Y) | Out-Null
$summary = [pscustomobject]@{ data = (Get-Date).ToString("s"); janela = @{ x = $r.L; y = $r.T; w = $w; h = $h; pxPorPxJogo = $k }; resultados = $results; aprovado = (@($results | Where-Object { -not $_.ok }).Count -eq 0) }
$summary | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $Report
$results | Format-Table -AutoSize | Out-String -Width 200
"APROVADO: $($summary.aprovado)"
