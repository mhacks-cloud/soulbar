// Gerenciador de painéis (lógica pura, testável): posição inicial, limites da
// janela e ordem de sobreposição. Coordenadas em px do jogo (a janela tem
// 570 x 440: a faixa de 570 x 190 na base e 250 px de área de menus acima).
import { MENU_HEADROOM, STAGE_H, STAGE_W } from '@/desktop/layout';

export const WINDOW_W = STAGE_W;
export const WINDOW_H = STAGE_H + MENU_HEADROOM;
/** Os painéis abrem acima da faixa, com esta folga sobre o chão. */
export const PANEL_GAP = 3;

export interface Size { w: number; h: number }
export interface Rect extends Size { x: number; y: number }
export interface Bounds { w: number; h: number }
export const WINDOW_BOUNDS: Bounds = { w: WINDOW_W, h: WINDOW_H };

/** Mantém o retângulo inteiro dentro da janela (que já fica na área útil do monitor). */
export function clampRect<T extends Rect>(r: T, bounds: Bounds = WINDOW_BOUNDS): T {
  const x = Math.round(Math.min(Math.max(0, r.x), Math.max(0, bounds.w - r.w)));
  const y = Math.round(Math.min(Math.max(0, r.y), Math.max(0, bounds.h - r.h)));
  return { ...r, x, y };
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Posição de um painel novo: na base da área de menus (acima da faixa), no
 * primeiro espaço horizontal livre; sozinho, centralizado. Sem espaço livre,
 * em cascata sobre o painel do topo.
 */
export function placePanel(size: Size, others: Rect[], bounds: Bounds = WINDOW_BOUNDS, headroom = MENU_HEADROOM): { x: number; y: number } {
  const y = Math.max(0, headroom - size.h - PANEL_GAP);
  if (!others.length) return clampRect({ ...size, x: (bounds.w - size.w) / 2, y }, bounds);
  const candidates = [0, bounds.w - size.w, ...others.flatMap((o) => [o.x + o.w + 2, o.x - size.w - 2])]
    .filter((x) => x >= 0 && x + size.w <= bounds.w)
    .sort((a, b) => a - b);
  for (const x of candidates) {
    const rect = { ...size, x, y };
    if (!others.some((o) => overlaps(rect, o))) return { x, y };
  }
  const top = others[others.length - 1];
  return clampRect({ ...size, x: top.x + 14, y: top.y - 14 }, bounds);
}

/**
 * Lado a lado: se os painéis cabem numa fileira, devolve as posições
 * centralizadas na base da área de menus, na ordem dada. Senão, null.
 */
export function arrangeRow(sizes: Size[], bounds: Bounds = WINDOW_BOUNDS, headroom = MENU_HEADROOM): { x: number; y: number }[] | null {
  if (!sizes.length) return [];
  const total = sizes.reduce((t, s) => t + s.w, 0) + PANEL_GAP * (sizes.length - 1);
  if (total > bounds.w) return null;
  let x = Math.round((bounds.w - total) / 2);
  return sizes.map((s) => {
    const pos = { x, y: Math.max(0, headroom - s.h - PANEL_GAP) };
    x += s.w + PANEL_GAP;
    return pos;
  });
}

/** Traz o painel para o primeiro plano (último da lista). */
export function bringToFront(order: string[], id: string): string[] {
  return order[order.length - 1] === id ? order : [...order.filter((other) => other !== id), id];
}

/**
 * Posição de uma dica: à direita do alvo, ou à esquerda se não couber; abaixo
 * do topo do alvo, subindo se passar da base. Sempre dentro da janela.
 */
export function placeTooltip(anchor: Rect, size: Size, bounds: Bounds = WINDOW_BOUNDS, gap = 4): { x: number; y: number } {
  let x = anchor.x + anchor.w + gap;
  if (x + size.w > bounds.w) x = anchor.x - size.w - gap;
  if (x < 0) x = Math.max(0, Math.min(bounds.w - size.w, anchor.x + anchor.w / 2 - size.w / 2));
  let y = anchor.y;
  if (y + size.h > bounds.h) y = bounds.h - size.h;
  if (x < anchor.x + anchor.w && x + size.w > anchor.x && y < anchor.y + anchor.h && y + size.h > anchor.y) {
    // ainda sobrepõe (janela estreita): vai para cima ou para baixo do alvo
    y = anchor.y - size.h - gap >= 0 ? anchor.y - size.h - gap : Math.min(bounds.h - size.h, anchor.y + anchor.h + gap);
  }
  return { x: Math.round(Math.max(0, x)), y: Math.round(Math.max(0, y)) };
}
