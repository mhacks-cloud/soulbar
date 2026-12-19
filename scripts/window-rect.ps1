# Utilitário de teste: imprime posição/tamanho físico da janela do SOULBAR e seus estilos.
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public static class SbWin {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
}
"@
[SbWin]::SetProcessDPIAware() | Out-Null
$proc = Get-Process soulbar -ErrorAction Stop | Select-Object -First 1
$script:found = $null
$cb = [SbWin+EnumProc]{ param($h, $l)
  $p = 0; [SbWin]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($p -eq $proc.Id) {
    $sb = New-Object System.Text.StringBuilder 64; [SbWin]::GetWindowText($h, $sb, 64) | Out-Null
    if ($sb.ToString() -eq "SOULBAR") { $script:found = $h; return $false }
  }
  return $true }
[SbWin]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
if (-not $script:found) { "janela: nao encontrada"; exit 1 }
$r = New-Object SbWin+RECT; [SbWin]::GetWindowRect($script:found, [ref]$r) | Out-Null
$ex = [SbWin]::GetWindowLong($script:found, -20)
[pscustomobject]@{
  x = $r.L; y = $r.T; w = $r.R - $r.L; h = $r.B - $r.T
  visivel = [SbWin]::IsWindowVisible($script:found)
  topmost = (($ex -band 0x8) -ne 0)
  toolwindow = (($ex -band 0x80) -ne 0)
  layered = (($ex -band 0x80000) -ne 0)
} | ConvertTo-Json -Compress
