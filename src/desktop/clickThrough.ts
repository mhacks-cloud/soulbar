// Click-through por pixel.
//
// A sonda nativa informa a posição do cursor sobre a janela (mesmo quando a
// janela está ignorando o mouse). Para cada posição decidimos se o pixel é
// "sólido" (sprite opaco ou elemento de interface). Se não for, a janela
// passa a ignorar cliques e o Windows os entrega ao que estiver por baixo.

export interface HitSources {
  /** Elemento de interface interativo sob o ponto (coordenadas da janela)? */
  ui(x: number, y: number): boolean;
  /** Pixel opaco do jogo sob o ponto (coordenadas da janela)? */
  stage(x: number, y: number): boolean;
}

export class ClickThroughController {
  private current: boolean | null = null;
  private buttonsDown = 0;
  private forced = false;
  lastDecision = { x: -1, y: -1, solid: false };

  constructor(private sources: HitSources, private apply: (passThrough: boolean) => void) {}

  /** Retorna true se o ponto deve capturar o mouse. */
  isSolid(x: number, y: number): boolean {
    return this.sources.ui(x, y) || this.sources.stage(x, y);
  }

  /** Atualiza a decisão para uma posição do cursor. */
  probe(x: number, y: number, inside: boolean) {
    let pass: boolean;
    if (this.forced || this.buttonsDown > 0) pass = false;
    else if (!inside) pass = true;
    else {
      const solid = this.isSolid(x, y);
      this.lastDecision = { x, y, solid };
      pass = !solid;
    }
    this.set(pass);
  }

  /** Durante um clique/arraste não alternamos o modo (evita "soltar" no meio). */
  pointerDown() {
    this.buttonsDown++;
    this.set(false);
  }
  pointerUp() {
    this.buttonsDown = Math.max(0, this.buttonsDown - 1);
  }

  /** Força captura (ex.: um modal precisa de todos os cliques). */
  force(on: boolean) {
    this.forced = on;
    if (on) this.set(false);
  }

  private set(pass: boolean) {
    if (this.current === pass) return;
    this.current = pass;
    this.apply(pass);
  }

  get passThrough() {
    return this.current;
  }
}
