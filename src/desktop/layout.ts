// Geometria da janela do SOULBAR (pura, testável).
//
// A janela tem a faixa do jogo (proporção 3:1, 570x190 lógicos) ancorada na
// base e uma área livre acima dela para os menus expandirem. Essa área é
// totalmente transparente e deixa os cliques passarem, então os menus abrem
// "acima" do jogo sem redimensionar a janela — o chão nunca se move.

export const STAGE_W = 570;
export const STAGE_H = 190;
export const ASPECT = STAGE_W / STAGE_H; // 3:1
/** Altura (em px do jogo) reservada acima da faixa para os menus. */
export const MENU_HEADROOM = 250;

export const SCALE_MIN = 0.75;
export const SCALE_MAX = 3;
export const SCALE_PRESETS = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];

export function clampScale(s: number): number {
  if (!Number.isFinite(s)) return 1;
  return Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round(s * 100) / 100));
}

export interface WindowLayout {
  scale: number;
  /** Tamanho lógico (CSS px) da janela inteira. */
  windowW: number;
  windowH: number;
  /** Retângulo lógico da faixa do jogo dentro da janela. */
  stageX: number;
  stageY: number;
  stageW: number;
  stageH: number;
  headroom: number;
}

export function computeLayout(scale: number): WindowLayout {
  const s = clampScale(scale);
  const stageW = Math.round(STAGE_W * s);
  const stageH = Math.round(stageW / ASPECT);
  const headroom = Math.round(MENU_HEADROOM * s);
  return { scale: s, windowW: stageW, windowH: stageH + headroom, stageX: 0, stageY: headroom, stageW, stageH, headroom };
}

/** Resolução interna do canvas: múltiplo inteiro para pixels nítidos. */
export function renderResolution(scale: number, devicePixelRatio: number): number {
  const total = clampScale(scale) * (devicePixelRatio || 1);
  return Math.max(1, Math.ceil(total - 0.01));
}

/** Converte coordenadas da janela (CSS px) para coordenadas do jogo (570x190). */
export function windowToStage(layout: WindowLayout, x: number, y: number) {
  return { x: (x - layout.stageX) / layout.scale, y: (y - layout.stageY) / layout.scale };
}

/** Aproximação do tamanho físico em centímetros (96 dpi = 100%). */
export function physicalCm(layout: WindowLayout, dpi = 96) {
  return { w: (layout.stageW / dpi) * 2.54, h: (layout.stageH / dpi) * 2.54 };
}
