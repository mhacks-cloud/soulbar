// Visualização do combate: observa a simulação (estado + eventos) e anima.
import { Container, Graphics, Sprite } from 'pixi.js';
import { MONSTERS, SCENES, SKILLS } from '@/game/data';
import type { Combatant, CombatEvent } from '@/game/combat/engine';
import type { Hunt, HuntEvent } from '@/game/hunt/hunt';
import { Actor } from './actor';
import type { Atlas } from './atlas';
import { JourneyLayers, pixelText, titlePlate } from './journey';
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
  /** Recuo visual ao levar dano (px, só renderização). */
  recoil: number;
  dustT: number;
  tough: Sprite | null;
}

interface Fx { a: Actor; grounded: boolean; vy: number }
interface Banner { c: Container; t: number; life: number; kind: 'boss' | 'title' | 'clear' }

interface Floater { c: Container; t: number; x: number; y: number; life: number; pop?: number }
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
  private fxs: Fx[] = [];
  private banners: Banner[] = [];
  private bossBanner: Banner | null = null;
  private unsub: () => void;
  private unsubHunt: () => void;
  private paused = false;
  readonly layers: JourneyLayers | null = null;
  private lastD = 0;
  showNumbers = true;

  constructor(private atlas: Atlas, private hunt: Hunt, private journey: Atlas | null = null, intro: 'stage' | 'world' = 'stage') {
    this.view = new SceneView(atlas, SCENES[hunt.stage.scene] ?? SCENES.chaos_1_0);
    if (journey) {
      this.layers = new JourneyLayers(journey, this.view, hunt.stage);
      // silhuetas e objetos novos seguram o clique como os objetos originais
      this.hits.push(...this.layers.hits);
    }
    this.lastD = hunt.distance;
    this.unsub = hunt.simEvents.on((e) => this.onEvent(e));
    this.unsubHunt = hunt.events.on((e) => this.onHunt(e));
    if (journey) this.showTitle(intro);
  }

  // ------------------------------------------------------------ avisos e títulos

  private showTitle(intro: 'stage' | 'world') {
    const j = this.journey!;
    const st = this.hunt.stage;
    const c = new Container();
    if (intro === 'world') {
      // troca de mundo: duas faixas e o nome do mundo, mais demorado
      const world = st.world === 'chaos' ? 'MUNDO DO CAOS' : 'NOVO MUNDO';
      this.bandRow(c, 64, 0.9);
      const t = pixelText(j, world, 'w');
      t.position.set(Math.round((this.view.scene.width - t.width) / 2), 69);
      c.addChild(t);
      const plate = titlePlate(j, `${st.id} · ${st.name}`, 'g');
      plate.position.set(Math.round((this.view.scene.width - plate.width) / 2), 92);
      c.addChild(plate);
      this.pushBanner(c, 4.2, 'title');
    } else {
      const plate = titlePlate(j, `${st.id} · ${st.name}`, 'w');
      plate.position.set(Math.round((this.view.scene.width - plate.width) / 2), 70);
      c.addChild(plate);
      this.pushBanner(c, 2.6, 'title');
    }
  }

  private bandRow(c: Container, y: number, alpha: number) {
    const j = this.journey!;
    const w = j.tex('ui_warn_band').frame.width;
    for (let x = 0; x < this.view.scene.width; x += w) {
      const b = new Sprite(j.tex('ui_warn_band'));
      b.position.set(x, y);
      b.alpha = alpha;
      c.addChild(b);
    }
  }

  private pushBanner(c: Container, life: number, kind: Banner['kind']) {
    c.alpha = 0;
    this.view.overlay.addChild(c);
    const b = { c, t: 0, life, kind };
    this.banners.push(b);
    return b;
  }

  private onHunt(e: HuntEvent) {
    if (this.paused || !this.journey) return;
    const j = this.journey;
    if (e.type === 'bossIncoming') {
      const c = new Container();
      this.bandRow(c, 72, 0.92);
      const name = this.hunt.stage.boss ? (this.bossName() ?? 'CHEFE') : 'CHEFE';
      const t = pixelText(j, `${name} SE APROXIMA`, 'w');
      const skullL = new Sprite(j.tex('ui_warn_skull'));
      const skullR = new Sprite(j.tex('ui_warn_skull'));
      const cx = Math.round(this.view.scene.width / 2);
      t.position.set(Math.round(cx - t.width / 2), 77);
      skullL.position.set(Math.round(cx - t.width / 2) - 14, 83);
      skullR.position.set(Math.round(cx + t.width / 2) + 13, 83);
      c.addChild(t, skullL, skullR);
      this.bossBanner = this.pushBanner(c, e.seconds + 0.4, 'boss');
    } else if (e.type === 'stageCleared') {
      const plate = titlePlate(j, 'ETAPA CONCLUÍDA', 'g');
      plate.position.set(Math.round((this.view.scene.width - plate.width) / 2), 70);
      this.pushBanner(plate, 2.2, 'clear');
    }
  }

  private bossName() {
    const boss = this.hunt.stage.boss;
    return boss ? (MONSTERS[boss]?.name ?? null) : null;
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
      const tough = u.isTough ? new Sprite(this.atlas.tex('icon_heart')) : null;
      if (tough) {
        tough.anchor.set(0.5);
        tough.scale.set(0.375);
        tough.tint = 0xb5bac8;
        this.view.overlay.addChild(tough);
      }
      v = { actor, shadow, bar, barKey: -1, hit, elite, flash: 0, lastState: '', shield: null, recoil: 0, dustT: 0, tough };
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
    const j = this.journey;
    if (e.type === 'damage') {
      const u = sim.get(e.id);
      const v = this.units.get(e.id);
      if (!u || !v) return;
      if (!e.dodged) {
        v.flash = 0.12;
        // reação ao golpe: recua 1-3 px (só visual)
        if (!e.dot) v.recoil = Math.min(3, v.recoil + (e.crit ? 2.5 : 1.5));
      }
      if (!e.dot && !e.dodged) {
        const x = u.x + (Math.random() - 0.5) * 6, y = gy - 22 - u.fly - (u.isBoss ? 10 : 0);
        if (j && !e.blocked) this.spawnFx(e.crit ? 'fx_impact_big' : 'fx_impact', x, y, undefined, j);
        else this.spawnFx('fx_hit', x, y, e.blocked ? 0xa8cbe5 : undefined);
        if (j && e.crit && !this.view.reduced) this.spawnFx('fx_crit', x + 6, y - 14, undefined, j);
      }
      if (this.showNumbers) {
        const variant = e.dodged ? 'w' : u.side === 'hero' ? 'r' : e.crit ? 'y' : 'w';
        this.floatText(e.dodged ? '0' : `${e.amount}${e.crit ? '!' : ''}`, variant, u.x, gy - 46 - u.fly - (u.isBoss ? 26 : 0), e.crit);
      }
    } else if (e.type === 'heal') {
      const u = sim.get(e.id);
      if (!u) return;
      this.spawnFx('fx_heal', u.x, gy);
      if (j && !this.view.reduced) this.spawnFx('fx_heal_ring', u.x, gy - 2, undefined, j);
      if (this.showNumbers) this.floatText(`+${e.amount}`, 'g', u.x, gy - 48);
    } else if (e.type === 'action' && e.anim === 'attack') {
      // rastro da lâmina nos golpes corpo a corpo (o sprite e a animação originais seguem iguais)
      const u = sim.get(e.id);
      if (!u || !j || this.view.reduced) return;
      const sk = e.skill ? SKILLS[e.skill] : undefined;
      const melee = sk ? !sk.projectile && sk.range < 60 : !u.basic.projectile && u.basic.range < 60;
      if (melee) {
        const heavy = !!e.heavy || u.isBoss || (sk?.power ?? 0) >= 1.6;
        const fx = this.spawnFx(heavy ? 'fx_slash_heavy' : 'fx_slash', u.x + u.facing * (heavy ? 12 : 10), gy - 18 - u.fly - (u.isBoss ? 8 : 0), u.side === 'hero' ? undefined : 0xff8a8a, j, 0.1);
        if (fx) fx.a.flip = u.facing < 0;
      }
    } else if (e.type === 'action' && e.anim === 'cast' && e.skill && !this.view.reduced) {
      const u = sim.get(e.id);
      const element = SKILLS[e.skill]?.element;
      if (u && element) this.spawnFx('fx_hit', u.x + 12 * u.facing, gy - 24 - u.fly, ELEMENT_TINT[element]);
    } else if (e.type === 'death') {
      const u = sim.get(e.id);
      if (!u || !j || u.side !== 'enemy') return;
      const fx = this.spawnFx('fx_soul', u.x, gy - 16 - u.fly, u.isBoss ? 0xffd0d0 : undefined, j, 0.35);
      if (fx) fx.vy = -14;
      if (u.isBoss && !this.view.reduced) this.spawnFx('fx_burst', u.x, gy - 26, 0xff9aa0, j);
    } else if (e.type === 'projectileHit') {
      const a = this.projectiles.get(e.pid);
      if (a) {
        a.sprite.destroy();
        this.projectiles.delete(e.pid);
      }
    } else if (e.type === 'aoe') {
      if (j) {
        // magia de área: explosão tingida pelo elemento; sagrado desce como coluna de luz
        if (e.kind === 'holy') {
          const n = this.view.reduced ? 1 : Math.max(1, Math.min(4, Math.round(e.radius / 28)));
          for (let i = 0; i < n; i++) this.spawnFx('fx_holy_rays', e.x + (i - (n - 1) / 2) * 20, gy, undefined, j);
        } else {
          const fx = this.spawnFx('fx_burst', e.x, gy - 14, e.kind === 'slash' ? 0xf2f2f2 : ELEMENT_TINT[e.kind], j);
          if (fx) fx.a.sprite.scale.set(Math.max(0.7, Math.min(2.2, e.radius / 30)));
        }
        return;
      }
      const n = this.view.reduced ? 1 : Math.max(1, Math.min(8, Math.round(e.radius / 16)));
      for (let i = 0; i < n; i++) this.spawnFx('fx_hit', e.x + (i - (n - 1) / 2) * 14, gy - 10 - Math.random() * 14, ELEMENT_TINT[e.kind]);
    }
  }

  private spawnFx(anim: string, x: number, y: number, tint = 0xffffff, atlas: Atlas = this.atlas, alpha = 1): Fx | null {
    if (this.fxs.length >= (this.view.reduced ? 6 : 28) || x < -16 || x > this.view.scene.width + 16) return null;
    if (!atlas.json.animations[anim]) return null;
    const a = new Actor(atlas, '', anim);
    a.sprite.position.set(Math.round(x), Math.round(y));
    a.sprite.tint = tint;
    a.sprite.alpha = alpha === 1 ? 1 : Math.max(0.3, 1 - alpha * 0.5);
    this.view.fx.addChild(a.sprite);
    const fx = { a, grounded: anim === 'fx_dust', vy: 0 };
    this.fxs.push(fx);
    return fx;
  }

  private floatText(text: string, variant: string, x: number, y: number, crit = false) {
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
    this.floaters.push({ c, t: 0, x: x + (Math.random() - 0.5) * 8, y, life: crit ? 1.1 : 0.9, ...(crit ? { pop: 1 } : {}) });
  }

  update(dt: number, alpha: number) {
    const sim = this.hunt.sim;
    const gy = this.view.scene.groundY;
    // parallax: distância interpolada entre dois passos da simulação
    const d = this.hunt.prevDistance + (this.hunt.distance - this.hunt.prevDistance) * alpha;
    const dd = d - this.lastD;
    this.lastD = d;
    if (this.layers) {
      this.layers.setDistance(d);
      this.layers.update(dt);
    }
    for (const u of sim.units) {
      if (u.removed && u.side !== 'hero') continue;
      const v = this.ensure(u);
      const anim = this.animFor(u);
      if (u.state !== v.lastState || (anim !== 'idle' && anim !== 'walk' && anim !== 'run' && v.actor.done && u.state !== 'dead')) {
        v.actor.play(anim, u.state !== v.lastState);
        v.lastState = u.state;
      }
      v.actor.update(dt);
      v.recoil = Math.max(0, v.recoil - dt * 14);
      // passo de pixel físico (como as camadas): o retorno à vaga sai contínuo
      const res = this.layers?.resolution ?? 1;
      const x = Math.round((u.prevX + (u.x - u.prevX) * alpha - u.facing * v.recoil) * res) / res;
      // poeira dos passos enquanto o grupo caminha
      if (this.journey && u.side === 'hero' && u.state === 'move' && !this.view.reduced) {
        v.dustT -= dt;
        if (v.dustT <= 0) {
          v.dustT = this.hunt.marching ? 0.32 : 0.45;
          this.spawnFx('fx_dust', x - u.facing * 5, gy, undefined, this.journey);
        }
      }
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
      if (v.tough) v.tough.visible = v.bar.visible;
      if (v.bar.visible) {
        const w = 16, frac = Math.max(0, u.hp / u.stats.maxHp);
        const top = gy - (u.side === 'hero' ? 54 : MONSTERS[u.monsterId ?? '']?.height ?? (u.monsterId === 'wolf' ? 34 : 46)) - u.fly;
        const hp = Math.max(1, Math.round(w * frac));
        const mp = u.side === 'hero' && u.stats.maxMp > 0 ? Math.round(w * (u.mp / u.stats.maxMp)) : 0;
        const key = hp * (w + 1) + mp;
        v.bar.position.set(x, top);
        if (v.elite) v.elite.position.set(x, top - 6);
        if (v.tough) v.tough.position.set(x - 12, top + 1);
        if (v.barKey !== key) {
          v.barKey = key;
          v.bar.clear();
          v.bar.rect(-w / 2 - 1, -1, w + 2, 4).fill(0x1a1418);
          v.bar.rect(-w / 2, 0, w, 2).fill(0x3a2f36);
          v.bar.rect(-w / 2, 0, hp, 2).fill(u.side === 'hero' ? 0x86cc48 : u.isElite ? 0xffcf77 : u.isTough ? 0xb5bac8 : 0xd93a4b);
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
        v.tough?.destroy();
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
      const f = this.fxs[i];
      f.a.update(dt);
      if (f.grounded && dd) f.a.sprite.x -= dd;
      if (f.vy) {
        f.a.sprite.y += f.vy * dt;
        f.a.sprite.alpha = Math.max(0, f.a.sprite.alpha - dt * 0.7);
      }
      const gone = f.vy ? f.a.sprite.alpha <= 0.02 : f.a.done;
      if (gone) {
        f.a.sprite.destroy();
        this.fxs.splice(i, 1);
      }
    }
    this.updateBanners(dt);
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      f.c.position.set(Math.round(f.x), Math.round(f.y - f.t * 14));
      if (f.pop) f.c.scale.set(f.t < 0.12 ? 1.5 : 1);
      f.c.alpha = f.t < f.life * 0.6 ? 1 : Math.max(0, 1 - (f.t - f.life * 0.6) / (f.life * 0.4));
      if (f.t > f.life) {
        f.c.destroy({ children: true });
        this.floaters.splice(i, 1);
      }
    }
    this.view.update(dt);
  }

  private updateBanners(dt: number) {
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.t += dt;
      const fadeIn = b.kind === 'boss' ? 0.18 : 0.35, fadeOut = 0.45;
      let a = b.t < fadeIn ? b.t / fadeIn : b.t > b.life - fadeOut ? Math.max(0, (b.life - b.t) / fadeOut) : 1;
      if (b.kind === 'boss') {
        a *= 0.82 + Math.sin(b.t * 9) * 0.18;
        // a faixa entra deslizando pela direita
        b.c.x = Math.round(Math.max(0, (1 - b.t / 0.25) * 60));
      }
      b.c.alpha = a;
      if (b.t >= b.life) {
        b.c.destroy({ children: true });
        this.banners.splice(i, 1);
        if (b === this.bossBanner) this.bossBanner = null;
      }
    }
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) return;
    for (const b of this.banners) b.c.destroy({ children: true });
    this.banners.length = 0;
    this.bossBanner = null;
    for (const f of this.fxs) f.a.sprite.destroy();
    for (const f of this.floaters) f.c.destroy({ children: true });
    this.fxs.length = 0;
    this.floaters.length = 0;
  }

  hitTest(x: number, y: number) {
    return this.view.hitTest(x, y, this.hits);
  }

  destroy() {
    this.unsub();
    this.unsubHunt();
    this.layers?.destroy();
    this.view.destroy();
  }
}
