// Geometria da janela: proporção 3:1, escala, área de menus e conversões.
import { describe, expect, it } from 'vitest';
import {
  ASPECT, MENU_HEADROOM, SCALE_MAX, SCALE_MIN, SCALE_PRESETS, STAGE_H, STAGE_W,
  clampScale, computeLayout, physicalCm, renderResolution, windowToStage,
} from '../src/desktop/layout';

describe('layout da janela', () => {
  it('a faixa lógica é 570x190 (3:1)', () => {
    expect(STAGE_W).toBe(570);
    expect(STAGE_H).toBe(190);
    expect(ASPECT).toBe(3);
  });

  it('mantém 3:1 em todas as escalas predefinidas', () => {
    for (const s of SCALE_PRESETS) {
      const l = computeLayout(s);
      expect(Math.abs(l.stageW / l.stageH - 3)).toBeLessThan(0.02);
      expect(l.windowW).toBe(l.stageW);
      expect(l.windowH).toBe(l.stageH + l.headroom);
      // a faixa fica sempre colada na base da janela
      expect(l.stageY + l.stageH).toBe(l.windowH);
    }
  });

  it('escala 1 = 570x190 com área de menus acima', () => {
    const l = computeLayout(1);
    expect(l).toMatchObject({ stageW: 570, stageH: 190, headroom: MENU_HEADROOM, windowH: 190 + MENU_HEADROOM, stageY: MENU_HEADROOM });
  });

  it('limita a escala e ignora valores inválidos', () => {
    expect(clampScale(0.1)).toBe(SCALE_MIN);
    expect(clampScale(99)).toBe(SCALE_MAX);
    expect(clampScale(Number.NaN)).toBe(1);
    expect(clampScale(1.234)).toBe(1.23);
  });

  it('resolução do canvas é inteira e cobre escala × DPI', () => {
    expect(renderResolution(1, 1)).toBe(1);
    expect(renderResolution(1, 1.25)).toBe(2);
    expect(renderResolution(1.25, 1.25)).toBe(2);
    expect(renderResolution(2, 1.5)).toBe(3);
    expect(renderResolution(1, 0)).toBe(1);
  });

  it('converte coordenadas da janela para o jogo', () => {
    const l = computeLayout(2);
    expect(windowToStage(l, 0, l.stageY)).toEqual({ x: 0, y: 0 });
    expect(windowToStage(l, l.stageW, l.windowH)).toEqual({ x: 570, y: 190 });
    // pontos na área de menus têm y negativo (fora da faixa)
    expect(windowToStage(l, 10, 0).y).toBeLessThan(0);
  });

  it('em 100% de DPI e escala 1 a faixa tem ~15 cm de largura', () => {
    const cm = physicalCm(computeLayout(1));
    expect(cm.w).toBeGreaterThan(14.5);
    expect(cm.w).toBeLessThan(15.5);
    expect(cm.w / cm.h).toBeCloseTo(3, 1);
  });
});
