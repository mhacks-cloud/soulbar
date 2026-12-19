// Decisão de click-through por pixel (lado TypeScript; o lado nativo é
// validado por scripts/test-clickthrough.ps1 com a janela real).
import { describe, expect, it } from 'vitest';
import { ClickThroughController } from '../src/desktop/clickThrough';

function make(solid: (x: number, y: number) => boolean, ui: (x: number, y: number) => boolean = () => false) {
  const calls: boolean[] = [];
  const c = new ClickThroughController({ ui, stage: solid }, (p) => calls.push(p));
  return { c, calls };
}

describe('ClickThroughController', () => {
  const opaqueBox = (x: number, y: number) => x >= 10 && x < 20 && y >= 10 && y < 20;

  it('deixa passar em pixels transparentes e captura em opacos', () => {
    const { c, calls } = make(opaqueBox);
    c.probe(0, 0, true);
    expect(c.passThrough).toBe(true);
    c.probe(15, 15, true);
    expect(c.passThrough).toBe(false);
    expect(calls).toEqual([true, false]);
  });

  it('elementos de interface também capturam', () => {
    const { c } = make(() => false, (x) => x > 100);
    c.probe(150, 0, true);
    expect(c.passThrough).toBe(false);
  });

  it('cursor fora da janela => passa', () => {
    const { c } = make(() => true);
    c.probe(15, 15, false);
    expect(c.passThrough).toBe(true);
  });

  it('só chama o sistema quando o estado muda', () => {
    const { c, calls } = make(opaqueBox);
    for (let i = 0; i < 5; i++) c.probe(1, 1, true);
    for (let i = 0; i < 5; i++) c.probe(12, 12, true);
    expect(calls).toEqual([true, false]);
  });

  it('não solta o mouse no meio de um clique/arraste', () => {
    const { c } = make(opaqueBox);
    c.probe(15, 15, true);
    c.pointerDown();
    c.probe(0, 0, true); // arrastando para fora do sprite
    expect(c.passThrough).toBe(false);
    c.pointerUp();
    c.probe(0, 0, true);
    expect(c.passThrough).toBe(true);
  });

  it('captura forçada (modais) ignora a transparência', () => {
    const { c } = make(() => false);
    c.force(true);
    c.probe(0, 0, true);
    expect(c.passThrough).toBe(false);
    c.force(false);
    c.probe(0, 0, true);
    expect(c.passThrough).toBe(true);
  });
});
