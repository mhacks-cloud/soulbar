// Simulação leve da Área de Descanso: personagens descansam, caminham e
// conversam. Puramente lógica (posições/estados) — sem renderização.
import { Rng } from '../core/rng';
import type { ClassId } from '../types';

export type RestActivity = 'idle' | 'walk' | 'rest';

export interface RestActor {
  id: string;
  classId: ClassId;
  x: number;
  prevX: number;
  target: number;
  facing: 1 | -1;
  activity: RestActivity;
  timer: number;
  isPlayer: boolean;
  speed: number;
}

export class RestSim {
  actors: RestActor[] = [];
  private rng: Rng;
  constructor(private minX: number, private maxX: number, seed = 9) {
    this.rng = new Rng(seed);
  }

  add(id: string, classId: ClassId, x: number, isPlayer: boolean, activity: RestActivity = 'idle') {
    const a: RestActor = { id, classId, x, prevX: x, target: x, facing: isPlayer ? 1 : -1, activity, timer: 2 + this.rng.range(0, 4), isPlayer, speed: 16 + this.rng.range(0, 6) };
    this.actors.push(a);
    return a;
  }

  step(dt: number) {
    for (const a of this.actors) {
      a.prevX = a.x;
      a.timer -= dt;
      if (a.activity === 'walk') {
        const d = a.target - a.x;
        const stepX = Math.sign(d) * Math.min(Math.abs(d), a.speed * dt);
        a.x += stepX;
        if (Math.abs(stepX) > 0) a.facing = stepX > 0 ? 1 : -1;
        if (Math.abs(a.target - a.x) < 0.5) { a.activity = 'idle'; a.timer = 2 + this.rng.range(0, 3); }
      } else if (a.timer <= 0) {
        const r = this.rng.next();
        if (r < 0.45) {
          a.activity = 'walk';
          const span = 90;
          a.target = Math.max(this.minX, Math.min(this.maxX, a.x + this.rng.range(-span, span)));
          // evita parar exatamente em cima de outro personagem
          for (const o of this.actors) if (o !== a && Math.abs(o.x - a.target) < 22) a.target += a.target < o.x ? -24 : 24;
          a.target = Math.max(this.minX, Math.min(this.maxX, a.target));
        } else if (r < 0.75) {
          a.activity = 'rest';
          a.timer = 8 + this.rng.range(0, 10);
        } else {
          a.activity = 'idle';
          a.timer = 3 + this.rng.range(0, 4);
          a.facing = this.rng.chance(0.5) ? 1 : -1;
        }
      }
    }
  }
}
