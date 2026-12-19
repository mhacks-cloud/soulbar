/**
 * Relógio de passo fixo: a simulação avança em passos constantes,
 * independentemente do FPS de renderização.
 */
export class FixedStepClock {
  private acc = 0;
  constructor(readonly stepSec = 1 / 20, readonly maxCatchUpSec = 2) {}

  /** Acumula `dtSec` e retorna quantos passos devem ser simulados. */
  advance(dtSec: number): number {
    if (!Number.isFinite(dtSec) || dtSec < 0) return 0;
    this.acc += Math.min(dtSec, this.maxCatchUpSec);
    const steps = Math.floor(this.acc / this.stepSec + 1e-9);
    this.acc -= steps * this.stepSec;
    return steps;
  }

  /** Fração [0,1) do próximo passo — usada para interpolar a renderização. */
  get alpha() {
    return this.acc / this.stepSec;
  }
}
