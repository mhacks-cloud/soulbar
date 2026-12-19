# Utilitário de teste: clica com o botão esquerdo em coordenadas físicas da tela.
# Uso: .\scripts\click-at.ps1 -X 100 -Y 200 [-X2 .. -Y2 para arrastar]
param([int]$X, [int]$Y, [int]$X2 = -1, [int]$Y2 = -1)
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class SbMouse {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
}
"@
[SbMouse]::SetProcessDPIAware() | Out-Null
[SbMouse]::SetCursorPos($X, $Y) | Out-Null
Start-Sleep -Milliseconds 400   # dá tempo para a sonda de cursor desligar a passagem de cliques
[SbMouse]::mouse_event(0x2, 0, 0, 0, [UIntPtr]::Zero)
if ($X2 -ge 0) {
  $steps = 20
  for ($i = 1; $i -le $steps; $i++) {
    [SbMouse]::SetCursorPos([int]($X + ($X2 - $X) * $i / $steps), [int]($Y + ($Y2 - $Y) * $i / $steps)) | Out-Null
    Start-Sleep -Milliseconds 15
  }
}
Start-Sleep -Milliseconds 60
[SbMouse]::mouse_event(0x4, 0, 0, 0, [UIntPtr]::Zero)
