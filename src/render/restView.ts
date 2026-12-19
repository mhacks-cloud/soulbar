// Área de Descanso: cenário japonês + personagens descansando/caminhando.
import { Sprite } from 'pixi.js';
import { SCENES } from '@/game/data';
import type { RestSim } from '@/game/rest/restSim';
import { Actor } from './actor';
import type { Atlas } from './atlas';
import { SceneView, type HitEntry } from './sceneView';

interface RestVisual { actor: Actor; shadow: Sprite; zTimer: number }

export class RestView {
  readonly view: SceneView;
  private vis = new Map<string, RestVisual>();
  private zs: { s: Sprite; t: number; x: number; y: number }[] = [];

  constructor(private atlas: Atlas, private sim: RestSim) {
    this.view = new SceneView(atlas, SCENES.rest_area);
  }

  get root() {
    return this.view.root;
  }

  private ensure(id: string, cls: string): RestVisual {
    let v = this.vis.get(id);
    if (!v) {
      const actor = new Actor(this.atlas, `hero_${cls}`, 'idle', Math.random() * 2);
      const shadow = new Sprite(this.atlas.tex('fx_shadow'));
      this.view.actors.addChild(shadow, actor.sprite);
      v = { actor, shadow, zTimer: 1 + Math.random() * 2 };
      this.vis.set(id, v);
    }
    return v;
  }

  update(dt: number, alpha: number) {
    const gy = this.view.scene.groundY;
    for (const a of this.sim.actors) {
      const v = this.ensure(a.id, a.classId);
      v.actor.play(a.activity);
      v.actor.update(dt);
      const x = Math.round(a.prevX + (a.x - a.prevX) * alpha);
      v.actor.sprite.position.set(x, gy);
      v.actor.flip = a.facing < 0;
      v.actor.sprite.zIndex = a.isPlayer ? 2 : 1;
      v.shadow.position.set(x + (a.activity === 'rest' ? 4 : 0), gy);
      // "Z" flutuando sobre quem está descansando
      if (a.activity === 'rest') {
        v.zTimer -= dt;
        if (v.zTimer <= 0) {
          v.zTimer = 2.2 + Math.random();
          const s = new Sprite(this.atlas.tex('fx_z'));
          this.view.fx.addChild(s);
          this.zs.push({ s, t: 0, x: x + 2, y: gy - 44 });
        }
      }
    }
    this.zs = this.zs.filter((z) => {
      z.t += dt;
      z.s.position.set(Math.round(z.x + Math.sin(z.t * 2) * 3 + z.t * 3), Math.round(z.y - z.t * 7));
      z.s.alpha = Math.max(0, 1 - z.t / 2);
      if (z.t > 2) {
        z.s.destroy();
        return false;
      }
      return true;
    });
    this.view.update(dt);
  }

  hitEntries(): HitEntry[] {
    return [...this.vis.values()].map((v) => ({ sprite: v.actor.sprite, frame: () => v.actor.frame }));
  }

  hitTest(x: number, y: number) {
    return this.view.hitTest(x, y, this.hitEntries());
  }

  destroy() {
    this.view.destroy();
  }
}
