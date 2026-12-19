// Visualização do combate: observa a simulação (estado + eventos) e anima.
import { Container, Graphics, Sprite } from 'pixi.js';
import { SCENES, SKILLS } from '@/game/data';
import type { Combatant, CombatEvent } from '@/game/combat/engine';
import type { Hunt } from '@/game/hunt/hunt';
import { Actor } from './actor';
import type { Atlas } from './atlas';
import { SceneView, type HitEntry } from './sceneView';

interface UnitVisual {
  actor: Actor;
  shadow: Sprite;
  bar: Graphics;
  barKey: number;
  hit: HitEntry;
  elite: Sprite | null;
  flash: number;
  lastState: string;
  shield: Sprite | null;
}

interface Floater { c: Container; t: number; x: number; y: number; life: number }
const ELEMENT_TINT: Record<string, number> = {
  fire: 0xff9350, frost: 0x9fdcff, earth: 0xd3ac78, wind: 0xacdfda,
  storm: 0xd0a0ff, arcane: 0xd7adff, holy: 0xffdf9a,
};

export class CombatView {
  view: SceneView;
  private units = new Map<number, UnitVisual>();
  private projectiles = new Map<number, Actor>();
  private hits: HitEntry[] = [];
  private floaters: Floater[] = [];
  private fxs: Actor[] = [];
  private unsub: () => void;
  private paused = false;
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
      const hit = { sprite: actor.sprite, frame: () => actor.frame };
      this.view.actors.addChild(shadow, actor.sprite);
      this.view.overlay.addChild(bar);
      const elite = u.isElite && !u.isBoss ? new Sprite(this.atlas.tex('icon_swords')) : null;
      if (elite) {
        elite.anchor.set(0.5);
        elite.scale.set(0.4375);
        elite.tint = 0xffcf77;
        this.view.overlay.addChild(elite);
      }
      v = { actor, shadow, bar, barKey: -1, hit, elite, flash: 0, lastState: '', shield: null };
      this.hits.push(hit);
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
    if (this.paused) return;
    const sim = this.hunt.sim;
    const gy = this.view.scene.groundY;
    if (e.type === 'damage') {
      const u = sim.get(e.id);
      const v = this.units.get(e.id);
      if (!u || !v) return;
      if (!e.dodged) v.flash = 0.12;
      if (!e.dot && !e.dodged) this.spawnFx('fx_hit', u.x + (Math.random() - 0.5) * 6, gy - 22 - u.fly, e.blocked ? 0xa8cbe5 : undefined);
      if (this.showNumbers) {
        const variant = e.dodged ? 'w' : u.side === 'hero' ? 'r' : e.crit ? 'y' : 'w';
        this.floatText(e.dodged ? '0' : `${e.amount}${e.crit ? '!' : ''}`, variant, u.x, gy - 46 - u.fly - (u.isBoss ? 26 : 0));
      }
    } else if (e.type === 'heal') {
      const u = sim.get(e.id);
      if (!u) return;
      this.spawnFx('fx_heal', u.x, gy);
      if (this.showNumbers) this.floatText(`+${e.amount}`, 'g', u.x, gy - 48);
    } else if (e.type === 'action' && e.anim === 'cast' && e.skill && !this.view.reduced) {
      const u = sim.get(e.id);
      const element = SKILLS[e.skill]?.element;
      if (u && element) this.spawnFx('fx_hit', u.x + 12 * u.facing, gy - 24 - u.fly, ELEMENT_TINT[element]);
    } else if (e.type === 'projectileHit') {
      const a = this.projectiles.get(e.pid);
      if (a) {
        a.sprite.destroy();
        this.projectiles.delete(e.pid);
      }
    } else if (e.type === 'aoe') {
      const n = this.view.reduced ? 1 : Math.max(1, Math.min(8, Math.round(e.radius / 16)));
      for (let i = 0; i < n; i++) this.spawnFx('fx_hit', e.x + (i - (n - 1) / 2) * 14, gy - 10 - Math.random() * 14, ELEMENT_TINT[e.kind]);
    }
  }

  private spawnFx(anim: string, x: number, y: number, tint = 0xffffff) {
    if (this.fxs.length >= (this.view.reduced ? 6 : 24) || x < -16 || x > this.view.scene.width + 16) return;
    const a = new Actor(this.atlas, '', anim);
    a.sprite.position.set(Math.round(x), Math.round(y));
    a.sprite.tint = tint;
    this.view.fx.addChild(a.sprite);
    this.fxs.push(a);
  }

  private floatText(text: string, variant: string, x: number, y: number) {
    if (this.floaters.length >= (this.view.reduced ? 6 : 24) || x < 0 || x >= this.view.scene.width) return;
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
    for (const u of sim.units) {
      if (u.removed && u.side !== 'hero') continue;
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
      v.bar.visible = u.state !== 'dead' && !u.isBoss;
      if (v.elite) v.elite.visible = v.bar.visible;
      if (v.bar.visible) {
        const w = 16, frac = Math.max(0, u.hp / u.stats.maxHp);
        const top = gy - (u.side === 'hero' ? 54 : u.monsterId === 'wolf' ? 34 : 46) - u.fly;
        const hp = Math.max(1, Math.round(w * frac));
        const mp = u.side === 'hero' && u.stats.maxMp > 0 ? Math.round(w * (u.mp / u.stats.maxMp)) : 0;
        const key = hp * (w + 1) + mp;
        v.bar.position.set(x, top);
        if (v.elite) v.elite.position.set(x, top - 6);
        if (v.barKey !== key) {
          v.barKey = key;
          v.bar.clear();
          v.bar.rect(-w / 2 - 1, -1, w + 2, 4).fill(0x1a1418);
          v.bar.rect(-w / 2, 0, w, 2).fill(0x3a2f36);
          v.bar.rect(-w / 2, 0, hp, 2).fill(u.side === 'hero' ? 0x86cc48 : u.isElite ? 0xffcf77 : 0xd93a4b);
          if (mp > 0) v.bar.rect(-w / 2, 2, mp, 1).fill(0x7cc3d8);
        }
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
      const u = sim.get(id);
      if (!u || (u.removed && u.side !== 'hero')) {
        v.actor.sprite.destroy();
        v.shadow.destroy();
        v.bar.destroy();
        v.shield?.destroy();
        v.elite?.destroy();
        this.hits.splice(this.hits.indexOf(v.hit), 1);
        this.units.delete(id);
      }
    }
    // projéteis seguem a posição simulada
    for (const p of sim.projectiles) {
      let a = this.projectiles.get(p.id);
      if (!a) {
        if (!this.atlas.json.animations[p.sprite]) continue;
        a = new Actor(this.atlas, '', p.sprite);
        this.view.fx.addChild(a.sprite);
        this.projectiles.set(p.id, a);
      }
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
    for (let i = this.fxs.length - 1; i >= 0; i--) {
      const a = this.fxs[i];
      a.update(dt);
      if (a.done) {
        a.sprite.destroy();
        this.fxs.splice(i, 1);
      }
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      f.c.position.set(Math.round(f.x), Math.round(f.y - f.t * 14));
      f.c.alpha = f.t < f.life * 0.6 ? 1 : Math.max(0, 1 - (f.t - f.life * 0.6) / (f.life * 0.4));
      if (f.t > f.life) {
        f.c.destroy({ children: true });
        this.floaters.splice(i, 1);
      }
    }
    this.view.update(dt);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) return;
    for (const a of this.fxs) a.sprite.destroy();
    for (const f of this.floaters) f.c.destroy({ children: true });
    this.fxs.length = 0;
    this.floaters.length = 0;
  }

  hitTest(x: number, y: number) {
    return this.view.hitTest(x, y, this.hits);
  }

  destroy() {
    this.unsub();
    this.view.destroy();
  }
}
