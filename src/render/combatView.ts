// Visualização do combate: observa a simulação (estado + eventos) e anima.
import { Container, Graphics, Sprite } from 'pixi.js';
import { SCENES } from '@/game/data';
import type { Combatant, CombatEvent } from '@/game/combat/engine';
import type { Hunt } from '@/game/hunt/hunt';
import { Actor } from './actor';
import type { Atlas } from './atlas';
import { SceneView, type HitEntry } from './sceneView';

interface UnitVisual {
  actor: Actor;
  shadow: Sprite;
  bar: Graphics;
  flash: number;
  lastState: string;
  shield: Sprite | null;
}

interface Floater { c: Container; t: number; x: number; y: number; life: number }
interface Fx { a: Actor; x: number; y: number }

export class CombatView {
  view: SceneView;
  private units = new Map<number, UnitVisual>();
  private projectiles = new Map<number, Actor>();
  private floaters: Floater[] = [];
  private fxs: Fx[] = [];
  private unsub: () => void;
  showNumbers = true;

  constructor(private atlas: Atlas, private hunt: Hunt) {
    this.view = new SceneView(atlas, SCENES[hunt.stage.scene] ?? SCENES.chaos_1_0);
    this.unsub = hunt.simEvents.on((e) => this.onEvent(e));
  }

  get root() {
    return this.view.root;
  }

  private ensure(u: Combatant): UnitVisual {
    let v = this.units.get(u.id);
    if (!v) {
      const actor = new Actor(this.atlas, u.sprite, 'idle', Math.random());
      const shadow = new Sprite(this.atlas.tex('fx_shadow'));
      if (u.isBoss) shadow.scale.set(1.6, 1.3);
      const bar = new Graphics();
      this.view.actors.addChild(shadow, actor.sprite);
      this.view.overlay.addChild(bar);
      v = { actor, shadow, bar, flash: 0, lastState: '', shield: null };
      this.units.set(u.id, v);
    }
    return v;
  }

  private animFor(u: Combatant): string {
    switch (u.state) {
      case 'move': return u.side === 'hero' && u.stats.moveSpeed > 45 ? 'run' : 'walk';
      case 'attack': return 'attack';
      case 'cast': return this.atlas.json.animations[`${u.sprite}_cast`] ? 'cast' : 'attack';
      case 'defend': return this.atlas.json.animations[`${u.sprite}_defend`] ? 'defend' : 'idle';
      case 'hurt': return 'hurt';
      case 'dead': return 'death';
      default: return 'idle';
    }
  }

  private onEvent(e: CombatEvent) {
    const sim = this.hunt.sim;
    if (e.type === 'damage') {
      const u = sim.get(e.id);
      const v = this.units.get(e.id);
      if (!u || !v) return;
      if (!e.dodged) v.flash = 0.12;
      if (!e.dot) this.spawnFx('fx_hit', u.x + (Math.random() - 0.5) * 6, 172 - 22 - u.fly);
      if (this.showNumbers) {
        const variant = e.dodged ? 'w' : u.side === 'hero' ? 'r' : e.crit ? 'y' : 'w';
        this.floatText(e.dodged ? '0' : `${e.amount}${e.crit ? '!' : ''}`, variant, u.x, 172 - 46 - u.fly - (u.isBoss ? 26 : 0));
      }
    } else if (e.type === 'heal') {
      const u = sim.get(e.id);
      if (!u) return;
      this.spawnFx('fx_heal', u.x, 172);
      if (this.showNumbers) this.floatText(`+${e.amount}`, 'g', u.x, 172 - 48);
    } else if (e.type === 'projectile') {
      const p = sim.projectiles.find((q) => q.id === e.pid);
      if (!p) return;
      if (!this.atlas.json.animations[e.sprite]) return;
      const actor = new Actor(this.atlas, '', e.sprite);
      this.view.fx.addChild(actor.sprite);
      this.projectiles.set(e.pid, actor);
    } else if (e.type === 'projectileHit') {
      const a = this.projectiles.get(e.pid);
      if (a) {
        a.sprite.destroy();
        this.projectiles.delete(e.pid);
      }
    } else if (e.type === 'aoe') {
      const n = Math.max(1, Math.round(e.radius / 16));
      for (let i = 0; i < n; i++) this.spawnFx('fx_hit', e.x + (i - (n - 1) / 2) * 14, 172 - 10 - Math.random() * 14);
    }
  }

  private spawnFx(anim: string, x: number, y: number) {
    if (this.view.reduced && this.fxs.length > 6) return;
    const a = new Actor(this.atlas, '', anim);
    a.sprite.position.set(Math.round(x), Math.round(y));
    this.view.fx.addChild(a.sprite);
    this.fxs.push({ a, x, y });
  }

  private floatText(text: string, variant: string, x: number, y: number) {
    const c = new Container();
    let cx = 0;
    for (const ch of text) {
      const key = ch === '+' ? 'plus' : ch === '!' ? 'bang' : ch;
      const name = `digit_${variant}_${key}`;
      if (!this.atlas.has(name)) continue;
      const s = new Sprite(this.atlas.tex(name));
      s.anchor.set(0);
      s.x = cx;
      cx += 5;
      c.addChild(s);
    }
    c.pivot.x = Math.round(cx / 2);
    this.view.overlay.addChild(c);
    this.floaters.push({ c, t: 0, x: x + (Math.random() - 0.5) * 8, y, life: 0.9 });
  }

  update(dt: number, alpha: number) {
    const sim = this.hunt.sim;
    const gy = this.view.scene.groundY;
    const alive = new Set<number>();
    for (const u of sim.units) {
      if (u.removed && u.side !== 'hero') continue;
      alive.add(u.id);
      const v = this.ensure(u);
      const anim = this.animFor(u);
      if (u.state !== v.lastState || (anim !== 'idle' && anim !== 'walk' && anim !== 'run' && v.actor.done && u.state !== 'dead')) {
        v.actor.play(anim, u.state !== v.lastState);
        v.lastState = u.state;
      }
      v.actor.update(dt);
      const x = Math.round(u.prevX + (u.x - u.prevX) * alpha);
      const bob = u.fly ? Math.round(Math.sin(sim.time * 3 + u.id) * 2) : 0;
      v.actor.sprite.position.set(x, gy - u.fly + bob);
      v.actor.flip = u.facing < 0;
      v.actor.sprite.tint = v.flash > 0 ? 0xff8080 : 0xffffff;
      v.flash -= dt;
      v.actor.sprite.alpha = u.state === 'dead' ? Math.max(0, 1 - Math.max(0, u.deadT - 0.8) / 0.8) : 1;
      v.actor.sprite.zIndex = u.side === 'hero' ? 2 : 1;
      v.shadow.position.set(x, gy);
      v.shadow.visible = u.state !== 'dead';
      // barra de vida compacta (o chefe usa a barra grande do HUD)
      v.bar.clear();
      if (u.state !== 'dead' && !u.isBoss) {
        const w = 16, frac = Math.max(0, u.hp / u.stats.maxHp);
        const top = gy - (u.side === 'hero' ? 54 : u.monsterId === 'wolf' ? 34 : 46) - u.fly;
        v.bar.rect(x - w / 2 - 1, top - 1, w + 2, 4).fill(0x1a1418);
        v.bar.rect(x - w / 2, top, w, 2).fill(0x3a2f36);
        v.bar.rect(x - w / 2, top, Math.max(1, Math.round(w * frac)), 2).fill(u.side === 'hero' ? 0x86cc48 : 0xd93a4b);
        if (u.side === 'hero' && u.stats.maxMp > 0) v.bar.rect(x - w / 2, top + 2, Math.round(w * (u.mp / u.stats.maxMp)), 1).fill(0x7cc3d8);
      }
      // escudo/guarda visível
      const guarded = u.buffs.some((b) => b.kind === 'guard' || b.kind === 'shield');
      if (guarded && !v.shield) {
        v.shield = new Sprite(this.atlas.tex('fx_glow'));
        v.shield.tint = 0xbfe9f2;
        v.shield.blendMode = 'add';
        this.view.fx.addChild(v.shield);
      }
      if (v.shield) {
        v.shield.visible = guarded;
        v.shield.position.set(x + 4, gy - 22);
        v.shield.scale.set(1.6, 2.2);
        v.shield.alpha = 0.5 + Math.sin(sim.time * 8) * 0.15;
      }
    }
    for (const [id, v] of this.units) {
      if (!alive.has(id)) {
        v.actor.sprite.destroy();
        v.shadow.destroy();
        v.bar.destroy();
        v.shield?.destroy();
        this.units.delete(id);
      }
    }
    // projéteis seguem a posição simulada
    for (const p of sim.projectiles) {
      const a = this.projectiles.get(p.id);
      if (!a) continue;
      a.update(dt);
      const t = sim.get(p.target);
      a.flip = !!t && t.x < p.x;
      a.sprite.position.set(Math.round(p.x), Math.round(gy - p.y));
    }
    for (const [id, a] of this.projectiles) {
      if (!sim.projectiles.some((p) => p.id === id)) {
        a.sprite.destroy();
        this.projectiles.delete(id);
      }
    }
    this.fxs = this.fxs.filter((f) => {
      f.a.update(dt);
      if (f.a.done) {
        f.a.sprite.destroy();
        return false;
      }
      return true;
    });
    this.floaters = this.floaters.filter((f) => {
      f.t += dt;
      f.c.position.set(Math.round(f.x), Math.round(f.y - f.t * 14));
      f.c.alpha = f.t < f.life * 0.6 ? 1 : Math.max(0, 1 - (f.t - f.life * 0.6) / (f.life * 0.4));
      if (f.t > f.life) {
        f.c.destroy({ children: true });
        return false;
      }
      return true;
    });
    this.view.update(dt);
  }

  hitEntries(): HitEntry[] {
    return [...this.units.values()].map((v) => ({ sprite: v.actor.sprite, frame: () => v.actor.frame }));
  }

  hitTest(x: number, y: number) {
    return this.view.hitTest(x, y, this.hitEntries());
  }

  destroy() {
    this.unsub();
    this.view.destroy();
  }
}
