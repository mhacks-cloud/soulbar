// Constrói um cenário (JSON) em camadas Pixi, com animações ambientais e
// partículas leves (pétalas, brasas, névoa). O céu é sempre transparente.
import { Container, Point, Sprite } from 'pixi.js';
import type { SceneDef } from '@/game/data';
import { Actor, setTex } from './actor';
import type { Atlas } from './atlas';

interface Particle {
  s: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  phase: number;
  state: 'fall' | 'rest' | 'rise' | 'drift';
  emitter: number;
}

export interface HitEntry {
  sprite: Sprite;
  frame: () => string;
  /** Atlas do quadro (padrão: o atlas da cena). */
  atlas?: Atlas;
}

/** Objeto da cena já posicionado (a jornada usa a lista para o parallax). */
export interface PlacedObject {
  sprite: Sprite;
  x: number;
  layer: 'back' | 'front';
}

const HIT_SAMPLES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const NO_HITS: readonly HitEntry[] = [];

/** Gerador pseudoaleatório leve para variação visual (não afeta a simulação). */
function vrng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class SceneView {
  readonly root = new Container();
  readonly back = new Container();
  readonly ground = new Container();
  readonly actors = new Container();
  readonly fx = new Container();
  readonly front = new Container();
  readonly overlay = new Container();
  private anims: Actor[] = [];
  private glows: { s: Sprite; base: number; phase: number }[] = [];
  private steamSources: { x: number; y: number; t: number }[] = [];
  private steam: { a: Actor; t: number; x: number; y: number }[] = [];
  private particles: Particle[] = [];
  private emitAcc: number[] = [];
  private particleCounts: number[] = [];
  private pool: Sprite[] = [];
  readonly hits: HitEntry[] = [];
  readonly placed: PlacedObject[] = [];
  /** Multiplicadores das emissões (variação por estágio). */
  emitMul = { embers: 1, fog: 1 };
  private rand = vrng(1234);
  reduced = false;

  constructor(readonly atlas: Atlas, readonly scene: SceneDef) {
    this.root.addChild(this.back, this.ground, this.actors, this.fx, this.front, this.overlay);
    this.actors.sortableChildren = true;
    const g = new Sprite(atlas.tex(scene.ground.sprite));
    g.position.set(scene.ground.x, scene.ground.y);
    this.ground.addChild(g);
    this.hits.push({ sprite: g, frame: () => scene.ground.sprite });

    const objs = [...scene.objects].sort((a, b) => a.z - b.z);
    for (const o of objs) {
      const layer = o.z >= 30 ? this.front : this.back;
      let sprite: Sprite;
      let frame: () => string;
      if (o.anim) {
        const a = new Actor(atlas, '', o.anim, this.rand() * 3);
        this.anims.push(a);
        sprite = a.sprite;
        frame = () => a.frame;
      } else {
        sprite = new Sprite(atlas.tex(o.sprite!));
        const name = o.sprite!;
        frame = () => name;
      }
      sprite.position.set(o.x, o.y);
      sprite.scale.set((o.flip ? -1 : 1) * (o.scale ?? 1), o.scale ?? 1);
      if (o.glow) {
        const halo = new Sprite(atlas.tex('fx_glow'));
        halo.blendMode = 'add';
        halo.position.set(o.x, o.y - 17);
        this.back.addChild(halo);
        this.glows.push({ s: halo, base: 0.75, phase: this.rand() * 6 });
        this.placed.push({ sprite: halo, x: o.x, layer: 'back' });
      }
      if (o.steam) this.steamSources.push({ x: o.x, y: o.y - 6, t: 0 });
      layer.addChild(sprite);
      this.hits.push({ sprite, frame });
      this.placed.push({ sprite, x: o.x, layer: layer === this.front ? 'front' : 'back' });
    }
    this.emitAcc = scene.emitters.map(() => 0);
    this.particleCounts = scene.emitters.map(() => 0);
    // pétalas iniciais já espalhadas, para a cena não "começar vazia"
    scene.emitters.forEach((e, i) => {
      if (e.type === 'petals') for (let k = 0; k < e.max / 2; k++) this.spawn(i, true);
    });
  }

  private take(frame: string): Sprite {
    const s = this.pool.pop() ?? new Sprite();
    setTex(s, this.atlas.tex(frame));
    s.alpha = 1;
    s.visible = true;
    s.blendMode = 'normal';
    s.scale.set(1);
    this.fx.addChild(s);
    return s;
  }

  private release(p: Particle) {
    p.s.visible = false;
    this.fx.removeChild(p.s);
    this.pool.push(p.s);
    this.particleCounts[p.emitter]--;
  }

  private mulOf(i: number) {
    const t = this.scene.emitters[i].type;
    return t === 'embers' ? this.emitMul.embers : t === 'fog' ? this.emitMul.fog : 1;
  }

  /** O chão avançou `dx` px: partículas próximas acompanham parte do movimento. */
  drift(dx: number) {
    if (!dx) return;
    for (const p of this.particles) p.x -= dx * (p.state === 'drift' ? 0.4 : p.state === 'rest' ? 1 : 0.7);
  }

  private spawn(i: number, scatter = false) {
    const e = this.scene.emitters[i];
    const live = this.particleCounts[i];
    if (live >= e.max * (this.reduced ? 0.4 : 1) * Math.max(1, this.mulOf(i))) return;
    this.particleCounts[i]++;
    const r = this.rand;
    if (e.type === 'petals') {
      const s = this.take('petal_0');
      const y = scatter ? e.y + r() * (this.scene.groundY - e.y) : e.y + r() * e.h;
      this.particles.push({ s, x: e.x + r() * e.w, y, vx: -3 - r() * 6, vy: 7 + r() * 7, t: 0, life: 99, phase: r() * 6, state: 'fall', emitter: i });
    } else if (e.type === 'embers') {
      const s = this.take('ember_0');
      s.blendMode = 'add';
      this.particles.push({ s, x: e.x + r() * e.w, y: e.y + e.h, vx: (r() - 0.5) * 4, vy: -(6 + r() * 10), t: 0, life: 3 + r() * 3, phase: r() * 6, state: 'rise', emitter: i });
    } else {
      const s = this.take('fx_fog');
      this.particles.push({ s, x: e.x + r() * e.w, y: e.y + r() * e.h, vx: 2 + r() * 3, vy: 0, t: 0, life: 10 + r() * 6, phase: 0, state: 'drift', emitter: i });
    }
  }

  update(dt: number) {
    for (const a of this.anims) a.update(dt);
    for (const g of this.glows) {
      g.phase += dt * 2.3;
      g.s.alpha = g.base + Math.sin(g.phase) * 0.12 + Math.sin(g.phase * 3.7) * 0.06;
    }
    // vapor da fonte termal
    for (const src of this.steamSources) {
      src.t -= dt;
      if (src.t <= 0 && !this.reduced) {
        src.t = 0.9 + this.rand() * 0.8;
        const a = new Actor(this.atlas, '', 'steam');
        a.sprite.alpha = 0.8;
        this.fx.addChild(a.sprite);
        this.steam.push({ a, t: 0, x: src.x - 14 + this.rand() * 28, y: src.y });
      }
    }
    this.steam = this.steam.filter((s) => {
      s.t += dt;
      s.a.update(dt);
      s.a.sprite.position.set(Math.round(s.x + Math.sin(s.t * 2) * 2), Math.round(s.y - s.t * 9));
      s.a.sprite.alpha = Math.max(0, 0.8 - s.t * 0.7);
      if (s.t > 1.1) {
        this.fx.removeChild(s.a.sprite);
        s.a.sprite.destroy();
        return false;
      }
      return true;
    });

    this.scene.emitters.forEach((e, i) => {
      this.emitAcc[i] += dt * e.rate * this.mulOf(i);
      while (this.emitAcc[i] >= 1) {
        this.emitAcc[i] -= 1;
        this.spawn(i);
      }
    });
    const gy = this.scene.groundY;
    this.particles = this.particles.filter((p) => {
      p.t += dt;
      if (p.state === 'fall') {
        p.phase += dt * 2.4;
        p.x += (p.vx + Math.sin(p.phase) * 10) * dt;
        p.y += p.vy * dt;
        setTex(p.s, this.atlas.tex(`petal_${Math.floor(p.t * 6) % 4}`));
        if (p.y >= gy - 1 - (p.phase % 2)) {
          p.state = 'rest';
          p.t = 0;
          p.y = gy - 1 - Math.floor(p.phase % 2);
        }
      } else if (p.state === 'rest') {
        p.s.alpha = Math.max(0, 1 - Math.max(0, p.t - 2.5) / 1.5);
        if (p.t > 4) {
          this.release(p);
          return false;
        }
      } else if (p.state === 'rise') {
        p.x += (p.vx + Math.sin(p.t * 3 + p.phase) * 3) * dt;
        p.y += p.vy * dt;
        setTex(p.s, this.atlas.tex(`ember_${Math.min(3, Math.floor((p.t / p.life) * 4))}`));
        p.s.alpha = 1 - p.t / p.life;
        if (p.t > p.life) {
          this.release(p);
          return false;
        }
      } else {
        p.x += p.vx * dt;
        const k = p.t / p.life;
        p.s.alpha = Math.sin(Math.min(1, k) * Math.PI) * 0.9;
        if (p.t > p.life) {
          this.release(p);
          return false;
        }
      }
      if (p.x < -8 || p.x > this.scene.width + 8) {
        this.release(p);
        return false;
      }
      p.s.position.set(Math.round(p.x), Math.round(p.y));
      return true;
    });
  }

  private tmp = new Point();
  /** Teste de pixel em coordenadas do jogo (570x190). */
  hitTest(x: number, y: number, extra: readonly HitEntry[] = NO_HITS): boolean {
    this.tmp.set(x, y);
    return this.hitEntries(extra) || this.hitEntries(this.hits);
  }

  private local = new Point();
  private hitEntries(entries: readonly HitEntry[]): boolean {
    for (const h of entries) {
      const s = h.sprite;
      if (!s.visible || s.alpha < 0.2 || !s.parent) continue;
      const f = h.frame();
      const at = h.atlas ?? this.atlas;
      const fd = at.json.frames[f];
      if (!fd) continue;
      const local = s.toLocal(this.tmp, undefined, this.local);
      const lx = local.x + fd.ax, ly = local.y + fd.ay;
      // tolerância de 1px (dilatação) para não exigir precisão absurda
      for (const [dx, dy] of HIT_SAMPLES)
        if (at.alphaAt(f, lx + dx, ly + dy) > 40) return true;
    }
    return false;
  }

  destroy() {
    for (const sprite of this.pool) sprite.destroy();
    this.root.destroy({ children: true });
  }
}
