// Motor de combate lateral em tempo real — simulação pura e determinística.
// Não conhece Pixi, React ou Tauri: a renderização apenas observa o estado
// e os eventos emitidos.
import { Rng } from '../core/rng';
import { Emitter } from '../core/emitter';
import type { BasicAttackDef, EffectiveSkill, PriorityRule, Row, Stats } from '../types';

export type Side = 'hero' | 'enemy';
export type ActState = 'idle' | 'move' | 'attack' | 'cast' | 'defend' | 'hurt' | 'dead';
export type BuffKind = 'atkUp' | 'guard' | 'slow' | 'burn' | 'bleed' | 'regen' | 'evade' | 'stun' | 'shield';

export interface Buff { kind: BuffKind; t: number; value: number; src?: number; extra?: number }

export interface Action {
  kind: 'basic' | 'skill';
  skill?: EffectiveSkill;
  targets: number[];
  hitAt: number;
  endAt: number;
  hit: boolean;
  anim: 'attack' | 'cast' | 'defend';
  heavy?: boolean;
}

export interface Combatant {
  id: number;
  side: Side;
  name: string;
  /** Prefixo da animação no atlas, ex.: `hero_mage` ou `mon_ghoul`. */
  sprite: string;
  classId?: string;
  monsterId?: string;
  ownerId?: string; // jogador dono (multiplayer futuro)
  tags: string[];
  x: number;
  prevX: number;
  homeX: number;
  fly: number;
  width: number;
  row: Row;
  stats: Stats;
  hp: number;
  mp: number;
  basic: BasicAttackDef;
  basicCd: number;
  skills: EffectiveSkill[];
  cds: Record<string, number>;
  priorities: PriorityRule[];
  state: ActState;
  stateT: number;
  action: Action | null;
  buffs: Buff[];
  facing: 1 | -1;
  isBoss: boolean;
  isElite: boolean;
  deadT: number;
  removed: boolean;
  attackCount: number;
  xp: number;
  gold: number;
}

export interface Projectile {
  id: number;
  from: number;
  target: number;
  x: number;
  y: number;
  speed: number;
  sprite: string;
  payload: HitPayload;
  done: boolean;
}

interface HitPayload {
  power: number;
  scaling: 'atk' | 'matk' | 'def';
  aoe: number;
  skill?: EffectiveSkill;
  heal?: boolean;
}

export type CombatEvent =
  | { type: 'spawn'; id: number }
  | { type: 'action'; id: number; anim: 'attack' | 'cast' | 'defend'; skill?: string; skillName?: string; heavy?: boolean }
  | { type: 'projectile'; pid: number; from: number; to: number; sprite: string }
  | { type: 'projectileHit'; pid: number; x: number; y: number; sprite: string }
  | { type: 'damage'; id: number; src: number; amount: number; crit: boolean; dodged: boolean; blocked: boolean; dot?: boolean }
  | { type: 'heal'; id: number; amount: number }
  | { type: 'buff'; id: number; kind: BuffKind }
  | { type: 'death'; id: number; side: Side; killer?: number }
  | { type: 'aoe'; x: number; radius: number; kind: 'fire' | 'holy' | 'frost' | 'slash' };

export interface CombatOptions {
  seed?: number;
  /** Limites horizontais da faixa de combate. */
  minX?: number;
  maxX?: number;
  /** Até onde os heróis avançam (eles seguram a posição na esquerda). */
  heroMaxX?: number;
}

export const GROUND_SPACING = 3;

export class CombatSim {
  readonly rng: Rng;
  readonly events = new Emitter<CombatEvent>();
  units: Combatant[] = [];
  projectiles: Projectile[] = [];
  time = 0;
  private nextId = 1;
  readonly minX: number;
  readonly maxX: number;
  readonly heroMaxX: number;

  constructor(opts: CombatOptions = {}) {
    this.rng = new Rng(opts.seed ?? 1234);
    this.minX = opts.minX ?? 16;
    this.maxX = opts.maxX ?? 620;
    this.heroMaxX = opts.heroMaxX ?? 330;
  }

  add(u: Omit<Combatant, 'id' | 'prevX' | 'state' | 'stateT' | 'action' | 'buffs' | 'deadT' | 'removed' | 'attackCount' | 'cds' | 'basicCd'> & Partial<Pick<Combatant, 'cds' | 'basicCd'>>): Combatant {
    const c: Combatant = {
      ...u,
      id: this.nextId++,
      prevX: u.x,
      state: 'idle',
      stateT: 0,
      action: null,
      buffs: [],
      deadT: 0,
      removed: false,
      attackCount: 0,
      cds: u.cds ?? {},
      basicCd: u.basicCd ?? 0.3,
    };
    this.units.push(c);
    this.events.emit({ type: 'spawn', id: c.id });
    return c;
  }

  get(id: number) {
    return this.units.find((u) => u.id === id);
  }
  alive(side?: Side) {
    return this.units.filter((u) => u.state !== 'dead' && !u.removed && (!side || u.side === side));
  }

  // ------------------------------------------------------------ passo

  step(dt: number) {
    this.time += dt;
    for (const u of this.units) u.prevX = u.x;

    for (const u of this.units) {
      if (u.removed) continue;
      u.stateT += dt;
      if (u.state === 'dead') {
        u.deadT += dt;
        if (u.deadT > 1.6) u.removed = true;
        continue;
      }
      this.tickUnit(u, dt);
    }
    this.tickProjectiles(dt);
    for (const u of this.units) if (!u.removed && u.state !== 'dead') this.think(u, dt);
    this.separate();
    this.units = this.units.filter((u) => !u.removed || u.side === 'hero');
  }

  private tickUnit(u: Combatant, dt: number) {
    const haste = 1 + u.stats.haste;
    u.basicCd = Math.max(0, u.basicCd - dt * haste);
    for (const k of Object.keys(u.cds)) u.cds[k] = Math.max(0, u.cds[k] - dt);
    u.hp = Math.min(u.stats.maxHp, u.hp + u.stats.hpRegen * dt);
    u.mp = Math.min(u.stats.maxMp, u.mp + u.stats.mpRegen * dt);
    for (const b of u.buffs) {
      b.t -= dt;
      if (b.kind === 'burn' || b.kind === 'bleed') {
        const dmg = b.value * dt;
        this.applyRaw(u, dmg, b.src ?? 0, true);
      }
      if (b.kind === 'regen') this.heal(u, b.value * dt, true);
    }
    u.buffs = u.buffs.filter((b) => b.t > 0 && !(b.kind === 'shield' && b.value <= 0));
    if (u.state === 'hurt' && u.stateT > 0.25) this.setState(u, 'idle');
    // ação em andamento
    const a = u.action;
    if (a) {
      const t = u.stateT;
      if (!a.hit && t >= a.hitAt) {
        a.hit = true;
        this.resolveAction(u, a);
      }
      if (t >= a.endAt) {
        u.action = null;
        this.setState(u, 'idle');
      }
    }
  }

  private setState(u: Combatant, s: ActState) {
    if (u.state !== s) {
      u.state = s;
      u.stateT = 0;
    }
  }

  private hasBuff(u: Combatant, k: BuffKind) {
    return u.buffs.find((b) => b.kind === k);
  }

  // ------------------------------------------------------------ IA

  private enemiesOf(u: Combatant) {
    return this.alive(u.side === 'hero' ? 'enemy' : 'hero');
  }
  private alliesOf(u: Combatant) {
    return this.alive(u.side);
  }
  private dist(a: Combatant, b: Combatant) {
    return Math.max(0, Math.abs(a.x - b.x) - (a.width + b.width) / 2);
  }

  private nearestEnemy(u: Combatant) {
    let best: Combatant | undefined, bd = Infinity;
    for (const e of this.enemiesOf(u)) {
      const d = this.dist(u, e);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  /** Alvo preferido: inimigo enfraquecido ao alcance, senão o mais próximo. */
  private pickTarget(u: Combatant, range: number) {
    const inRange = this.enemiesOf(u).filter((e) => this.dist(u, e) <= range);
    if (!inRange.length) return undefined;
    const weak = inRange.filter((e) => e.hp / e.stats.maxHp < 0.3);
    const pool = weak.length ? weak : inRange;
    return pool.reduce((a, b) => (this.dist(u, a) <= this.dist(u, b) ? a : b));
  }

  private conditionOk(u: Combatant, rule: PriorityRule, target?: Combatant): boolean {
    const c = rule.condition;
    switch (c.type) {
      case 'always': return true;
      case 'selfHpBelow': return u.hp / u.stats.maxHp < c.value;
      case 'allyHpBelow': return this.alliesOf(u).some((a) => a.hp / a.stats.maxHp < c.value);
      case 'enemiesAtLeast': return this.enemiesOf(u).filter((e) => this.dist(u, e) <= 200).length >= c.value;
      case 'targetIsBoss': return !!target?.isBoss;
      case 'targetHpBelow': return !!target && target.hp / target.stats.maxHp < c.value;
      case 'bossCasting': return this.enemiesOf(u).some((e) => e.isBoss && e.action?.heavy && !e.action.hit);
    }
  }

  private think(u: Combatant, dt: number) {
    if (u.action || u.state === 'hurt') return;
    if (this.hasBuff(u, 'stun')) return;

    if (u.side === 'hero') {
      // 1) regras de prioridade configuradas pelo jogador
      for (const rule of u.priorities) {
        if (!rule.enabled) continue;
        const sk = u.skills.find((s) => s.id === rule.skill);
        if (!sk || (u.cds[sk.id] ?? 0) > 0 || u.mp < sk.mpCost) continue;
        const target = sk.target === 'enemy' || sk.target === 'enemies' ? this.pickTarget(u, sk.range) : undefined;
        if ((sk.target === 'enemy' || sk.target === 'enemies') && !target) continue;
        if (!this.conditionOk(u, rule, target)) continue;
        if (sk.target === 'ally' && !this.alliesOf(u).some((a) => a.hp < a.stats.maxHp * 0.95)) continue;
        this.beginSkill(u, sk, target);
        return;
      }
    }
    // 2) ataque básico
    const target = this.pickTarget(u, u.basic.range);
    if (target && u.basicCd <= 0) {
      this.beginBasic(u, target);
      return;
    }
    // 3) movimento / posicionamento
    this.move(u, dt, target);
  }

  private move(u: Combatant, dt: number, targetInRange?: Combatant) {
    const enemy = this.nearestEnemy(u);
    let desired = u.x;
    if (!enemy) {
      desired = u.homeX;
    } else if (u.side === 'hero') {
      const d = this.dist(u, enemy);
      const range = u.basic.range;
      if (targetInRange) desired = u.x;
      else desired = enemy.x - (u.width + enemy.width) / 2 - range * 0.8;
      // recuar quando um inimigo encosta em quem é de longo alcance
      if (u.row !== 'front' && d < Math.min(30, range * 0.3)) desired = u.x - 40;
      // limite de avanço: só vale enquanto nenhum inimigo está engajado
      if (d > 140) desired = Math.min(desired, this.heroMaxX + (u.row === 'front' ? 0 : u.row === 'mid' ? -35 : -70));
    } else {
      // corpo a corpo encosta; atiradores mantêm parte do alcance
      const keep = u.basic.projectile ? 0.7 : 0.4;
      if (targetInRange) desired = u.x;
      else desired = enemy.x + (u.width + enemy.width) / 2 + u.basic.range * keep;
    }
    desired = Math.max(this.minX, Math.min(this.maxX, desired));
    const slow = this.hasBuff(u, 'slow');
    const spd = u.stats.moveSpeed * (slow ? 1 - slow.value : 1);
    const delta = Math.max(-spd * dt, Math.min(spd * dt, desired - u.x));
    u.x += delta;
    if (Math.abs(delta) > 0.05) {
      u.facing = delta > 0 ? 1 : -1;
      this.setState(u, 'move');
    } else {
      if (enemy) u.facing = enemy.x > u.x ? 1 : -1;
      else u.facing = u.side === 'hero' ? 1 : -1;
      if (u.state === 'move') this.setState(u, 'idle');
    }
  }

  /**
   * Impede sobreposição. Varredura determinística: heróis são empurrados
   * para trás (esquerda) a partir do mais avançado; inimigos para a direita a
   * partir do mais próximo. Depois garante a frente de batalha entre os lados.
   */
  private separate() {
    const heroes = this.alive('hero').sort((a, b) => b.x - a.x);
    const foes = this.alive('enemy').sort((a, b) => a.x - b.x);
    const sweepFoes = () => {
      for (let i = 1; i < foes.length; i++) {
        const a = foes[i - 1], b = foes[i];
        const min = (a.width + b.width) / 2 + GROUND_SPACING;
        if (b.x - a.x < min) b.x = a.x + min;
      }
    };
    for (let i = 1; i < heroes.length; i++) {
      const a = heroes[i - 1], b = heroes[i];
      const min = (a.width + b.width) / 2 + GROUND_SPACING;
      if (a.x - b.x < min) b.x = a.x - min;
    }
    sweepFoes();
    if (heroes.length && foes.length) {
      const hMax = heroes[0], eMin = foes[0];
      const min = (hMax.width + eMin.width) / 2;
      if (eMin.x - hMax.x < min) {
        eMin.x = hMax.x + min;
        sweepFoes();
      }
    }
    for (const u of heroes) u.x = Math.max(this.minX, u.x);
  }

  // ------------------------------------------------------------ ações

  private beginBasic(u: Combatant, target: Combatant) {
    u.attackCount++;
    const heavy = u.isBoss && u.attackCount % 3 === 0;
    const wind = u.basic.windup * (heavy ? 2.2 : 1);
    const anim = u.basic.kind === 'magic' ? 'cast' : 'attack';
    u.action = { kind: 'basic', targets: [target.id], hitAt: wind, endAt: wind + 0.3, hit: false, anim, heavy };
    u.basicCd = u.basic.cooldown * (heavy ? 1.5 : 1);
    u.facing = target.x > u.x ? 1 : -1;
    this.setState(u, anim === 'cast' ? 'cast' : 'attack');
    this.events.emit({ type: 'action', id: u.id, anim, heavy });
  }

  private beginSkill(u: Combatant, sk: EffectiveSkill, target?: Combatant) {
    u.mp -= sk.mpCost;
    u.cds[sk.id] = sk.cooldown * (1 - u.stats.cdr);
    const targets: number[] = [];
    if (sk.target === 'self') targets.push(u.id);
    else if (sk.target === 'ally') {
      const ally = this.alliesOf(u).reduce((a, b) => (a.hp / a.stats.maxHp <= b.hp / b.stats.maxHp ? a : b));
      targets.push(ally.id);
    } else if (target) {
      if (sk.target === 'enemies' && sk.maxTargets) {
        const list = this.enemiesOf(u).filter((e) => this.dist(u, e) <= sk.range).sort((a, b) => this.dist(u, a) - this.dist(u, b));
        targets.push(...list.slice(0, sk.maxTargets).map((e) => e.id));
      } else targets.push(target.id);
    }
    const hitAt = sk.anim === 'defend' ? 0.1 : sk.anim === 'cast' ? 0.45 : 0.25;
    u.action = { kind: 'skill', skill: sk, targets, hitAt, endAt: hitAt + 0.35, hit: false, anim: sk.anim };
    if (target) u.facing = target.x > u.x ? 1 : -1;
    this.setState(u, sk.anim === 'defend' ? 'defend' : sk.anim === 'cast' ? 'cast' : 'attack');
    this.events.emit({ type: 'action', id: u.id, anim: sk.anim, skill: sk.id, skillName: sk.name });
  }

  private resolveAction(u: Combatant, a: Action) {
    const sk = a.skill;
    if (!sk) {
      const t = this.get(a.targets[0]);
      if (!t || t.state === 'dead') return;
      const payload: HitPayload = { power: u.basic.power * (a.heavy ? 1.8 : 1), scaling: u.basic.kind === 'magic' ? 'matk' : 'atk', aoe: a.heavy ? 40 : u.basic.aoe ?? 0 };
      if (u.basic.projectile) this.spawnProjectile(u, t, u.basic.projectile, payload);
      else this.hit(u, t, payload);
      return;
    }
    if (sk.kind === 'buff') {
      u.buffs.push({ kind: 'atkUp', t: sk.duration ?? 5, value: sk.power });
      this.events.emit({ type: 'buff', id: u.id, kind: 'atkUp' });
      return;
    }
    if (sk.kind === 'defend') {
      if (sk.scaling === 'matk') {
        const amount = u.stats.matk * sk.power * 3;
        u.buffs.push({ kind: 'shield', t: sk.duration ?? 5, value: amount });
        this.events.emit({ type: 'buff', id: u.id, kind: 'shield' });
      } else if (u.classId === 'archer') {
        u.x = Math.max(this.minX, u.x - 40);
        u.buffs.push({ kind: 'evade', t: sk.duration ?? 2, value: sk.power });
        this.events.emit({ type: 'buff', id: u.id, kind: 'evade' });
      } else {
        u.buffs.push({ kind: 'guard', t: sk.duration ?? 3, value: sk.power, extra: sk.reflect });
        this.events.emit({ type: 'buff', id: u.id, kind: 'guard' });
      }
      return;
    }
    if (sk.kind === 'heal') {
      const t = this.get(a.targets[0]);
      if (!t || t.state === 'dead') return;
      this.heal(t, u.stats.matk * sk.power);
      if (sk.behaviors.includes('regen') && sk.dot > 0) t.buffs.push({ kind: 'regen', t: 4, value: (u.stats.matk * sk.dot) / 2 });
      return;
    }
    // dano
    const payload: HitPayload = { power: sk.power, scaling: sk.scaling, aoe: sk.aoe ?? 0, skill: sk };
    if (sk.id === 'w_charge') {
      const t = this.get(a.targets[0]);
      if (t) {
        u.x = Math.min(this.heroMaxX + 40, t.x - (u.width + t.width) / 2 - 2);
        t.buffs.push({ kind: 'stun', t: 1, value: 1 });
      }
    }
    for (const id of a.targets) {
      const t = this.get(id);
      if (!t || t.state === 'dead') continue;
      if (sk.projectile) this.spawnProjectile(u, t, sk.projectile, payload);
      else this.hit(u, t, payload);
    }
  }

  private spawnProjectile(u: Combatant, t: Combatant, sprite: string, payload: HitPayload) {
    const p: Projectile = { id: this.nextId++, from: u.id, target: t.id, x: u.x + u.facing * 8, y: 22 + u.fly, speed: sprite === 'fx_arrow' ? 260 : 180, sprite, payload, done: false };
    this.projectiles.push(p);
    this.events.emit({ type: 'projectile', pid: p.id, from: u.id, to: t.id, sprite });
  }

  private tickProjectiles(dt: number) {
    for (const p of this.projectiles) {
      const t = this.get(p.target);
      const src = this.get(p.from);
      if (!t || t.state === 'dead' || !src) {
        p.done = true;
        continue;
      }
      const dx = t.x - p.x;
      const step = p.speed * dt;
      p.y += ((18 + t.fly) - p.y) * Math.min(1, dt * 6);
      if (Math.abs(dx) <= step + t.width / 3) {
        p.done = true;
        this.events.emit({ type: 'projectileHit', pid: p.id, x: t.x, y: p.y, sprite: p.sprite });
        this.hit(src, t, p.payload);
      } else p.x += Math.sign(dx) * step;
    }
    this.projectiles = this.projectiles.filter((p) => !p.done);
  }

  /** Aplica um acerto (com área, se houver). */
  private hit(src: Combatant, primary: Combatant, pl: HitPayload) {
    const victims = pl.aoe > 0 ? this.enemiesOf(src).filter((e) => Math.abs(e.x - primary.x) <= pl.aoe) : [primary];
    if (pl.aoe > 0) {
      const kind = pl.skill?.id.startsWith('h_') ? 'holy' : pl.skill?.id === 'm_frostnova' ? 'frost' : pl.skill?.id.startsWith('m_') ? 'fire' : 'slash';
      this.events.emit({ type: 'aoe', x: primary.x, radius: pl.aoe, kind });
    }
    for (const v of victims) {
      this.damage(src, v, pl);
      const sk = pl.skill;
      if (sk?.effect === 'slow') v.buffs.push({ kind: 'slow', t: 3, value: 0.5 });
      if (sk && sk.dot > 0 && (sk.behaviors.includes('burn') || sk.behaviors.includes('bleed'))) {
        v.buffs.push({ kind: sk.behaviors.includes('burn') ? 'burn' : 'bleed', t: 4, value: (src.stats[sk.scaling === 'matk' ? 'matk' : 'atk'] * sk.dot) / 2, src: src.id });
      }
    }
    // explosões secundárias (comportamento alterado por aprimoramento)
    const sk = pl.skill;
    if (sk && sk.secondary > 0 && sk.behaviors.includes('secondary')) {
      const others = this.enemiesOf(src).filter((e) => e.id !== primary.id).slice(0, sk.secondary);
      for (const o of others) {
        this.events.emit({ type: 'aoe', x: o.x, radius: 14, kind: 'fire' });
        this.damage(src, o, { power: sk.power * 0.4, scaling: sk.scaling, aoe: 0 });
      }
    }
  }

  damage(src: Combatant, t: Combatant, pl: HitPayload) {
    if (t.state === 'dead') return;
    const r = this.rng;
    const evade = this.hasBuff(t, 'evade')?.value ?? 0;
    const hitChance = src.stats.accuracy - t.stats.dodge - evade;
    if (!r.chance(Math.max(0.05, hitChance))) {
      this.events.emit({ type: 'damage', id: t.id, src: src.id, amount: 0, crit: false, dodged: true, blocked: false });
      return;
    }
    const atkUp = this.hasBuff(src, 'atkUp')?.value ?? 0;
    const base = pl.scaling === 'matk' ? src.stats.matk : src.stats.atk;
    let dmg = base * pl.power * (1 + atkUp) * r.range(0.9, 1.1);
    if (pl.skill && pl.skill.vsUndead > 0 && t.tags.includes('undead')) dmg *= 1 + pl.skill.vsUndead;
    const mit = (pl.scaling === 'matk' ? t.stats.res : t.stats.def) * (1 - src.stats.penetration);
    dmg *= 60 / (60 + Math.max(0, mit));
    const crit = r.chance(src.stats.crit);
    if (crit) dmg *= src.stats.critDmg;
    const blocked = r.chance(t.stats.block);
    if (blocked) dmg *= 0.5;
    const guard = this.hasBuff(t, 'guard');
    let reflected = 0;
    if (guard) {
      reflected = dmg * guard.value * (guard.extra ?? 0);
      dmg *= 1 - guard.value;
    }
    dmg = Math.max(1, Math.round(dmg));
    if (reflected >= 1) {
      this.events.emit({ type: 'damage', id: src.id, src: t.id, amount: Math.round(reflected), crit: false, dodged: false, blocked: false });
      this.applyRaw(src, Math.round(reflected), t.id, false);
    }
    this.events.emit({ type: 'damage', id: t.id, src: src.id, amount: dmg, crit, dodged: false, blocked });
    this.applyRaw(t, dmg, src.id, false);
    if ((t.state as ActState) !== 'dead' && !t.action && !t.isBoss && t.state !== 'defend' && dmg > t.stats.maxHp * 0.08) this.setState(t, 'hurt');
  }

  private applyRaw(t: Combatant, dmg: number, srcId: number, dot: boolean) {
    if (t.state === 'dead') return;
    const shield = this.hasBuff(t, 'shield');
    if (shield) {
      const abs = Math.min(shield.value, dmg);
      shield.value -= abs;
      dmg -= abs;
    }
    t.hp -= dmg;
    if (dot && dmg >= 1 && Math.floor(this.time * 2) !== Math.floor((this.time - 0.05) * 2)) {
      this.events.emit({ type: 'damage', id: t.id, src: srcId, amount: Math.round(dmg * 10), crit: false, dodged: false, blocked: false, dot: true });
    }
    if (t.hp <= 0) {
      t.hp = 0;
      t.action = null;
      this.setState(t, 'dead');
      this.events.emit({ type: 'death', id: t.id, side: t.side, killer: srcId });
    }
  }

  heal(t: Combatant, amount: number, quiet = false) {
    if (t.state === 'dead') return;
    const before = t.hp;
    t.hp = Math.min(t.stats.maxHp, t.hp + amount);
    if (!quiet && t.hp - before >= 1) this.events.emit({ type: 'heal', id: t.id, amount: Math.round(t.hp - before) });
  }

  /** Revive um herói (usado pelo controlador de caçada). */
  revive(u: Combatant, frac = 1) {
    u.hp = u.stats.maxHp * frac;
    u.mp = u.stats.maxMp * frac;
    u.removed = false;
    u.deadT = 0;
    u.buffs = [];
    u.action = null;
    u.state = 'idle';
    u.stateT = 0;
    u.x = u.homeX;
    u.prevX = u.x;
  }
}
