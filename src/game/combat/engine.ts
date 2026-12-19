// Motor de combate lateral em tempo real — simulação pura e determinística.
// Não conhece Pixi, React ou Tauri: a renderização apenas observa o estado
// e os eventos emitidos.
import { Rng } from '../core/rng';
import { Emitter } from '../core/emitter';
import { bounded } from '../progression/stats';
import { elementalMultiplier, healAmount, rollDamage } from './formulas';
import type { BasicAttackDef, CombatSettings, EffectiveSkill, Element, PriorityRule, Row, SkillEffect, Stats } from '../types';

export type Side = 'hero' | 'enemy';
export type ActState = 'idle' | 'move' | 'attack' | 'cast' | 'defend' | 'hurt' | 'dead';
export type BuffKind = 'atkUp' | 'guard' | 'slow' | 'burn' | 'bleed' | 'regen' | 'evade' | 'stun' | 'freeze' | 'shield' | 'mark' | 'taunt';

export interface Buff { kind: BuffKind; t: number; value: number; src?: number; extra?: number; damageSinceReport?: number }

interface ActionTiming {
  targets: number[];
  hitAt: number;
  endAt: number;
  hit: boolean;
  anim: 'attack' | 'cast' | 'defend';
  heavy?: boolean;
}

export type Action = ActionTiming & (
  | { kind: 'basic'; basic: BasicAttackDef; skill?: undefined }
  | { kind: 'skill'; skill: EffectiveSkill; basic?: undefined }
);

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
  combatSettings?: CombatSettings;
  state: ActState;
  stateT: number;
  action: Action | null;
  buffs: Buff[];
  facing: 1 | -1;
  isBoss: boolean;
  isElite: boolean;
  eliteName?: string;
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
  element?: Element;
  range?: number;
}

interface Trap {
  from: number;
  x: number;
  radius: number;
  expires: number;
  payload: HitPayload;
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
const ROW_RANK: Record<Row, number> = { front: 0, mid: 1, back: 2 };
const DEBUFFS: readonly BuffKind[] = ['burn', 'bleed', 'slow', 'freeze', 'stun', 'mark', 'taunt'];

function present(u: Combatant): boolean {
  return u.state !== 'dead' && !u.removed;
}

export class CombatSim {
  readonly rng: Rng;
  readonly events = new Emitter<CombatEvent>();
  units: Combatant[] = [];
  projectiles: Projectile[] = [];
  time = 0;
  private nextId = 1;
  private readonly byId = new Map<number, Combatant>();
  private readonly traps: Trap[] = [];
  private readonly sortedHeroes: Combatant[] = [];
  private readonly sortedEnemies: Combatant[] = [];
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
    this.byId.set(c.id, c);
    this.events.emit({ type: 'spawn', id: c.id });
    return c;
  }

  get(id: number) {
    return this.byId.get(id);
  }
  alive(side?: Side) {
    return this.units.filter((u) => present(u) && (!side || u.side === side));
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
    this.tickTraps();
    for (const u of this.units) if (present(u)) this.think(u, dt);
    this.separate();
    let kept = 0;
    for (const u of this.units) {
      if (u.removed && u.side === 'enemy') this.byId.delete(u.id);
      else this.units[kept++] = u;
    }
    this.units.length = kept;
  }

  private tickUnit(u: Combatant, dt: number) {
    const haste = 1 + u.stats.haste;
    u.basicCd = Math.max(0, u.basicCd - dt * haste);
    for (const k in u.cds) if (u.cds[k] > 0) u.cds[k] = Math.max(0, u.cds[k] - dt);
    const recovery = u.side === 'hero' && !this.hasEnemies() ? 2 : 1;
    u.hp = Math.min(u.stats.maxHp, u.hp + u.stats.hpRegen * dt * recovery);
    u.mp = Math.min(u.stats.maxMp, u.mp + u.stats.mpRegen * dt * recovery);
    let kept = 0;
    for (const b of u.buffs) {
      const appliedFor = Math.min(dt, b.t);
      b.t -= dt;
      if (b.kind === 'burn' || b.kind === 'bleed') {
        const applied = this.applyRaw(u, b.value * appliedFor, b.src ?? 0);
        b.damageSinceReport = (b.damageSinceReport ?? 0) + applied;
        const elapsed = Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2);
        if ((elapsed || b.t <= 0 || !present(u)) && b.damageSinceReport >= 1) {
          this.events.emit({ type: 'damage', id: u.id, src: b.src ?? 0, amount: Math.round(b.damageSinceReport), crit: false, dodged: false, blocked: false, dot: true });
          b.damageSinceReport = 0;
        }
        if (!present(u)) return;
      }
      if (b.kind === 'regen') this.heal(u, b.value * appliedFor, true);
      if (b.t > 0 && !(b.kind === 'shield' && b.value <= 0)) u.buffs[kept++] = b;
    }
    u.buffs.length = kept;
    if (u.state === 'hurt' && u.stateT > 0.25) this.setState(u, 'idle');
    // ação em andamento
    const a = u.action;
    if (a) {
      const t = u.stateT;
      if (!a.hit && t >= a.hitAt) {
        a.hit = true;
        this.resolveAction(u, a);
        if (!present(u)) return;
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
    for (const buff of u.buffs) if (buff.kind === k) return buff;
    return undefined;
  }

  hasEnemies() {
    for (const unit of this.units) if (unit.side === 'enemy' && present(unit)) return true;
    return false;
  }

  // ------------------------------------------------------------ IA

  private enemiesOf(u: Combatant) {
    return this.alive(u.side === 'hero' ? 'enemy' : 'hero');
  }

  private dist(a: Combatant, b: Combatant) {
    return Math.max(0, Math.abs(a.x - b.x) - (a.width + b.width) / 2);
  }

  private pickTarget(u: Combatant, range: number, rule?: PriorityRule, tracking = false) {
    const taunted = this.get(this.hasBuff(u, 'taunt')?.src ?? 0);
    if (taunted && present(taunted)) return this.dist(u, taunted) <= range ? taunted : undefined;
    const targeting = tracking ? 'nearest' : u.combatSettings?.targeting ?? (u.classId === 'archer' ? 'weakest' : 'nearest');
    let best: Combatant | undefined;
    let bestScore = Infinity;
    let bestDistance = Infinity;
    for (const e of this.units) {
      if (e.side === u.side || !present(e)) continue;
      if ((rule?.context === 'boss' || rule?.condition.type === 'targetIsBoss') && !e.isBoss) continue;
      if ((rule?.context === 'normal' || rule?.condition.type === 'targetIsNormal') && e.isBoss) continue;
      const dist = this.dist(u, e);
      if (dist > range) continue;
      const hp = e.hp / e.stats.maxHp;
      if (rule?.condition.type === 'targetHpBelow' && hp >= rule.condition.value) continue;
      const score = targeting === 'boss' ? Number(!e.isBoss) : targeting === 'weakest' ? hp : 0;
      if (score < bestScore || (score === bestScore && dist < bestDistance)) {
        best = e;
        bestScore = score;
        bestDistance = dist;
      }
    }
    return best;
  }

  private skillTargets(u: Combatant, sk: EffectiveSkill, rule?: PriorityRule): Combatant[] {
    if (sk.target === 'self') return [u];
    if (sk.target === 'ally' || sk.target === 'allies') {
      const team = this.alive(u.side).filter((a) => this.dist(a, u) <= sk.range);
      if (sk.target === 'allies') return team;
      team.sort((a, b) => a.hp / a.stats.maxHp - b.hp / b.stats.maxHp);
      return team.slice(0, 1);
    }
    const target = this.pickTarget(u, sk.range, rule);
    if (!target) return [];
    if (sk.target === 'enemy' || !sk.maxTargets) return [target];
    const additional = this.enemiesOf(u)
      .filter((e) => e !== target && this.dist(u, e) <= sk.range)
      .sort((a, b) => this.dist(u, a) - this.dist(u, b));
    return [target, ...additional.slice(0, sk.maxTargets - 1)];
  }

  private conditionOk(u: Combatant, rule: PriorityRule, sk: EffectiveSkill, targets: Combatant[]) {
    const c = rule.condition;
    const offensive = sk.target === 'enemy' || sk.target === 'enemies';
    if (!offensive && rule.context && rule.context !== 'all' && !this.pickTarget(u, Infinity, rule)) return false;
    switch (c.type) {
      case 'always': return true;
      case 'selfHpBelow': return u.hp / u.stats.maxHp < c.value;
      case 'allyHpBelow': return targets.some((a) => a.side === u.side && a.hp / a.stats.maxHp < c.value);
      case 'enemiesAtLeast': {
        if (!offensive) return this.enemiesOf(u).filter((e) => this.dist(u, e) <= (sk.range || 130)).length >= c.value;
        if (!sk.aoe) return targets.length >= c.value;
        return this.areaVictims(u, targets[0], sk.aoe, sk.anim === 'attack' && !sk.projectile && sk.range < 55 ? sk.range : undefined).length >= c.value;
      }
      case 'targetIsBoss':
      case 'targetIsNormal':
      case 'targetHpBelow': return offensive ? targets.length > 0 : !!this.pickTarget(u, Infinity, rule);
      case 'bossCasting': return this.units.some((e) => e.side !== u.side && present(e) && e.isBoss && e.action?.heavy && !e.action.hit);
    }
  }

  private skillReady(u: Combatant, sk: EffectiveSkill, reserve = 0): boolean {
    return (u.cds[sk.id] ?? 0) <= 1e-9 && u.mp - sk.mpCost + 1e-9 >= reserve;
  }

  private manualAction(u: Combatant, id: string) {
    if (u.side !== 'hero' || this.get(u.id) !== u || !this.canAct(u)) return undefined;
    const sk = u.skills.find((candidate) => candidate.id === id);
    if (!sk || !this.skillReady(u, sk)) return undefined;
    const targets = this.skillTargets(u, sk);
    return targets.length ? { sk, targets } : undefined;
  }

  canUseSkill(u: Combatant, skillId: string): boolean {
    return !!this.manualAction(u, skillId);
  }

  useSkill(u: Combatant, skillId: string): boolean {
    const command = this.manualAction(u, skillId);
    if (!command) return false;
    this.beginSkill(u, command.sk, command.targets);
    return true;
  }

  private canAct(u: Combatant) {
    return present(u) && !u.action && u.state !== 'hurt' && !this.hasBuff(u, 'stun') && !this.hasBuff(u, 'freeze');
  }

  private usefulSkill(sk: EffectiveSkill, targets: Combatant[]) {
    if (sk.kind === 'heal' && !targets.some((a) => a.hp < a.stats.maxHp * 0.95)) return false;
    if (sk.effects?.some((effect) => effect.kind === 'purify'))
      return targets.some((a) => a.buffs.some((b) => DEBUFFS.includes(b.kind)));
    return true;
  }

  private think(u: Combatant, dt: number) {
    if (!this.canAct(u)) return;
    const nearby = this.pickTarget(u, Infinity, undefined, true);

    if (u.side === 'hero' && nearby) {
      const reserve = bounded(u.combatSettings?.manaReserve ?? 0, 0, 1) * u.stats.maxMp;
      for (const rule of u.priorities) {
        if (!rule.enabled) continue;
        const sk = u.skills.find((s) => s.id === rule.skill);
        if (!sk || !this.skillReady(u, sk, reserve)) continue;
        const targets = this.skillTargets(u, sk, rule);
        if (!targets.length || !this.conditionOk(u, rule, sk, targets) || !this.usefulSkill(sk, targets)) continue;
        this.beginSkill(u, sk, targets);
        return;
      }
    } else if (nearby) {
      for (const sk of u.skills) {
        if (!this.skillReady(u, sk) || (sk.kind === 'defend' && u.hp > u.stats.maxHp * 0.72)) continue;
        const targets = this.skillTargets(u, sk);
        if (!targets.length) continue;
        this.beginSkill(u, sk, targets);
        return;
      }
    }

    const target = this.pickTarget(u, u.basic.range);
    if (target && u.basicCd <= 1e-9) {
      this.beginBasic(u, target);
      return;
    }
    this.move(u, dt, nearby, target);
  }

  private move(u: Combatant, dt: number, enemy?: Combatant, targetInRange?: Combatant) {
    let desired = u.x;
    if (!enemy) {
      desired = u.homeX;
    } else if (u.side === 'hero') {
      const d = this.dist(u, enemy);
      const range = u.basic.range;
      if (targetInRange) desired = u.x;
      else desired = enemy.x + Math.sign(u.x - enemy.x || -1) * ((u.width + enemy.width) / 2 + range * 0.8);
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
    const heroes = this.sortedHeroes;
    const foes = this.sortedEnemies;
    heroes.length = 0;
    foes.length = 0;
    for (const u of this.units) if (present(u)) (u.side === 'hero' ? heroes : foes).push(u);
    heroes.sort((a, b) => ROW_RANK[a.row] - ROW_RANK[b.row] || b.x - a.x);
    foes.sort((a, b) => a.x - b.x);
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
    const rear = heroes.at(-1);
    if (rear && rear.x < this.minX) {
      const offset = this.minX - rear.x;
      for (const u of heroes) u.x += offset;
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
  }

  // ------------------------------------------------------------ ações

  private beginBasic(u: Combatant, target: Combatant) {
    const basic = u.basic;
    u.attackCount++;
    const heavy = u.isBoss && !u.skills.some((sk) => sk.heavy) && u.attackCount % 3 === 0;
    const wind = basic.windup * (heavy ? 2.2 : 1);
    const anim = basic.kind === 'magic' ? 'cast' : 'attack';
    u.action = { kind: 'basic', basic, targets: [target.id], hitAt: wind, endAt: wind + 0.3, hit: false, anim, heavy };
    u.basicCd = basic.cooldown * (heavy ? 1.5 : 1);
    u.facing = target.x > u.x ? 1 : -1;
    this.setState(u, anim === 'cast' ? 'cast' : 'attack');
    u.stateT = 0;
    this.events.emit({ type: 'action', id: u.id, anim, heavy });
  }

  private beginSkill(u: Combatant, sk: EffectiveSkill, targets: Combatant[]) {
    u.mp = Math.max(0, u.mp - sk.mpCost);
    u.cds[sk.id] = Math.max(0.25, sk.cooldown * (1 - u.stats.cdr));
    const hitAt = sk.windup ?? (sk.anim === 'defend' ? 0.1 : sk.anim === 'cast' ? 0.45 : 0.25);
    u.action = { kind: 'skill', skill: sk, targets: targets.map((target) => target.id), hitAt, endAt: hitAt + 0.35, hit: false, anim: sk.anim, heavy: sk.heavy };
    this.face(u, targets[0]);
    this.setState(u, sk.anim);
    u.stateT = 0;
    this.events.emit({ type: 'action', id: u.id, anim: sk.anim, skill: sk.id, skillName: sk.name, heavy: sk.heavy });
  }

  private face(u: Combatant, t: Combatant) {
    if (t.x !== u.x) u.facing = t.x > u.x ? 1 : -1;
  }

  private resolveAction(u: Combatant, a: Action) {
    const first = this.get(a.targets[0]);
    if (a.kind === 'basic') {
      const basic = a.basic;
      if (!first || !present(first) || this.dist(u, first) > basic.range) return;
      this.face(u, first);
      const payload: HitPayload = {
        power: basic.power * (a.heavy ? 1.8 : 1), scaling: basic.kind === 'magic' ? 'matk' : 'atk',
        aoe: a.heavy ? 40 : basic.aoe ?? 0, element: basic.element,
        range: basic.projectile ? undefined : basic.range,
      };
      if (basic.projectile) this.spawnProjectile(u, first, basic.projectile, payload);
      else this.hit(u, first, payload);
      return;
    }

    const sk = a.skill;
    const trap = sk.effects?.find((effect) => effect.kind === 'trap');
    const payload: HitPayload = {
      power: sk.power, scaling: sk.scaling, aoe: sk.aoe ?? 0, skill: sk, element: sk.element,
      range: sk.anim === 'attack' && !sk.projectile && sk.range < 55 ? sk.range : undefined,
    };
    for (const id of a.targets) {
      const target = this.get(id);
      if (!target || !present(target) || this.dist(u, target) > sk.range) continue;
      if (sk.kind !== 'damage') {
        if (sk.kind === 'heal') this.heal(target, u.stats[sk.scaling] * sk.power);
        this.applyEffects(u, target, sk);
        continue;
      }

      this.face(u, target);
      const dash = sk.effects?.find((effect) => effect.kind === 'dash');
      if (dash?.kind === 'dash') {
        const near = target.x - u.facing * ((u.width + target.width) / 2 + 2);
        const amount = bounded((near - u.x) * u.facing, 0, dash.value);
        u.x = bounded(u.x + u.facing * amount, this.minX, this.maxX);
      }
      if (trap) {
        this.traps.push({ from: u.id, x: u.x + (target.x - u.x) * 0.7, radius: trap.radius,
          expires: this.time + trap.duration, payload });
      } else if (sk.projectile) this.spawnProjectile(u, target, sk.projectile, payload);
      else this.hit(u, target, payload);
    }
  }

  private addBuff(u: Combatant, buff: Buff) {
    if (!present(u) || buff.t <= 0 || buff.value <= 0) return;
    const existing = this.hasBuff(u, buff.kind);
    if (existing && existing.value > buff.value && existing.t >= buff.t) return;
    if (existing) Object.assign(existing, buff);
    else u.buffs.push(buff);
    if ((buff.kind === 'stun' || buff.kind === 'freeze') && !u.isBoss) {
      u.action = null;
      if (u.state !== 'hurt') this.setState(u, 'idle');
    }
    this.events.emit({ type: 'buff', id: u.id, kind: buff.kind });
  }

  private applyEffects(u: Combatant, target: Combatant, sk: EffectiveSkill) {
    if (!present(target)) return;
    for (const effect of sk.effects ?? []) this.applyEffect(u, target, sk, effect);
    if (sk.dot > 0 && sk.behaviors.includes('regen')) {
      this.addBuff(target, { kind: 'regen', t: 4, value: u.stats[sk.scaling] * sk.dot / 2 });
    }
    const burn = sk.behaviors.includes('burn');
    if (sk.dot > 0 && (burn || sk.behaviors.includes('bleed'))) {
      const base = sk.effects?.find((effect) => effect.kind === (burn ? 'burn' : 'bleed'));
      const baseValue = base && 'value' in base ? base.value : 0;
      const value = (baseValue + sk.dot / 2) * u.stats[sk.scaling] * elementalMultiplier(target.stats, sk.element);
      this.addBuff(target, { kind: burn ? 'burn' : 'bleed', t: 4, value, src: u.id });
    }
  }

  private applyEffect(u: Combatant, target: Combatant, sk: EffectiveSkill, effect: SkillEffect) {
    switch (effect.kind) {
      case 'purify':
        target.buffs = target.buffs.filter((b) => !DEBUFFS.includes(b.kind));
        return;
      case 'retreat':
        target.x = bounded(target.x - target.facing * effect.value, this.minX, this.maxX);
        return;
      case 'dash':
      case 'trap':
      case 'pierce':
      case 'undeadBonus':
        return;
      case 'attackUp':
        this.addBuff(target, { kind: 'atkUp', t: effect.duration, value: effect.value });
        return;
      case 'guard':
        this.addBuff(target, { kind: 'guard', t: sk.duration ?? effect.duration, value: effect.value, extra: effect.reflect ?? sk.reflect });
        return;
      case 'shield':
        this.addBuff(target, { kind: 'shield', t: effect.duration, value: u.stats[sk.scaling] * sk.power * effect.value });
        return;
      case 'burn':
      case 'bleed':
      case 'regen': {
        const resist = effect.kind === 'regen' ? 1 : elementalMultiplier(target.stats, sk.element);
        this.addBuff(target, { kind: effect.kind, t: effect.duration, value: u.stats[sk.scaling] * effect.value * resist, src: u.id });
        return;
      }
      case 'stun':
      case 'freeze':
      case 'taunt':
        this.addBuff(target, { kind: effect.kind, t: effect.duration * (target.isBoss ? 0.35 : 1), value: effect.value, src: u.id });
        return;
      case 'evade':
      case 'mark':
      case 'slow':
        this.addBuff(target, { kind: effect.kind, t: effect.duration, value: effect.value, src: u.id });
        return;
    }
  }

  private spawnProjectile(u: Combatant, t: Combatant, sprite: string, payload: HitPayload) {
    const p: Projectile = { id: this.nextId++, from: u.id, target: t.id, x: u.x + u.facing * 8, y: 22 + u.fly, speed: sprite === 'fx_arrow' ? 260 : 180, sprite, payload, done: false };
    this.projectiles.push(p);
    this.events.emit({ type: 'projectile', pid: p.id, from: u.id, to: t.id, sprite });
  }

  private tickProjectiles(dt: number) {
    let kept = 0;
    for (const p of this.projectiles) {
      const t = this.get(p.target);
      const src = this.get(p.from);
      if (!t || !present(t) || !src || src.removed) continue;
      const dx = t.x - p.x;
      const step = p.speed * dt;
      p.y += ((18 + t.fly) - p.y) * Math.min(1, dt * 6);
      if (Math.abs(dx) <= step + t.width / 3) {
        p.done = true;
        this.events.emit({ type: 'projectileHit', pid: p.id, x: t.x, y: p.y, sprite: p.sprite });
        this.hit(src, t, p.payload);
      } else {
        p.x += Math.sign(dx) * step;
        this.projectiles[kept++] = p;
      }
    }
    this.projectiles.length = kept;
  }

  private tickTraps() {
    let kept = 0;
    for (const trap of this.traps) {
      const src = this.get(trap.from);
      if (!src || !present(src) || this.time >= trap.expires) continue;
      const hit = this.units.find((u) => u.side !== src.side && present(u) && Math.abs(u.x - trap.x) <= trap.radius);
      if (hit) this.hit(src, hit, trap.payload);
      else this.traps[kept++] = trap;
    }
    this.traps.length = kept;
  }

  private areaVictims(src: Combatant, primary: Combatant, radius: number, range?: number) {
    return this.enemiesOf(src).filter((e) => Math.abs(e.x - primary.x) <= radius && (range === undefined || this.dist(src, e) <= range));
  }

  /** Um projétil em área aplica a explosão uma vez; tiros múltiplos atingem alvos distintos. */
  private hit(src: Combatant, primary: Combatant, pl: HitPayload) {
    const sk = pl.skill;
    const victims = pl.aoe > 0 ? this.areaVictims(src, primary, pl.aoe, pl.range) : [primary];
    if (pl.aoe > 0) {
      const kind = pl.element === 'holy' ? 'holy' : pl.element === 'frost' ? 'frost' : pl.element === 'fire' ? 'fire' : 'slash';
      this.events.emit({ type: 'aoe', x: primary.x, radius: pl.aoe, kind });
    }
    let hitPrimary = false;
    for (const v of victims) {
      if (!this.damage(src, v, pl)) continue;
      if (v === primary) hitPrimary = true;
      if (sk) this.applyEffects(src, v, sk);
    }
    const pierce = sk?.effects?.find((effect) => effect.kind === 'pierce');
    if (hitPrimary && sk?.projectile && pierce?.carry) {
      const direction = Math.sign(primary.x - src.x);
      const others = this.enemiesOf(src).filter((e) => {
        const behind = (e.x - primary.x) * direction;
        return behind > 0 && this.dist(src, e) <= sk.range && behind <= 42;
      }).sort((a, b) => Math.abs(a.x - primary.x) - Math.abs(b.x - primary.x));
      for (const extra of others.slice(0, pierce.carry)) this.damage(src, extra, { ...pl, power: pl.power * 0.65, aoe: 0 });
    }
    // As explosões secundárias aprovadas continuam disponíveis para os saves antigos.
    if (hitPrimary && sk && sk.secondary > 0 && sk.behaviors.includes('secondary')) {
      const others = this.areaVictims(src, primary, (sk.aoe ?? 22) + 42).filter((e) => e.id !== primary.id).slice(0, sk.secondary);
      for (const o of others) {
        this.events.emit({ type: 'aoe', x: o.x, radius: 14, kind: 'fire' });
        this.damage(src, o, { power: sk.power * 0.4, scaling: sk.scaling, aoe: 0, element: sk.element });
      }
    }
  }

  damage(src: Combatant, t: Combatant, pl: HitPayload): boolean {
    if (!present(t)) return false;
    const sk = pl.skill;
    const guard = this.hasBuff(t, 'guard');
    const pierce = sk?.effects?.find((effect) => effect.kind === 'pierce');
    const undeadBonus = sk?.effects?.find((effect) => effect.kind === 'undeadBonus');
    const holyBonus = undeadBonus?.kind === 'undeadBonus' ? undeadBonus.value : 0;
    const damageTaken = (this.hasBuff(t, 'mark')?.value ?? 0) + (t.tags.includes('undead') ? (sk?.vsUndead ?? 0) + holyBonus : 0);
    const { amount, guarded, crit, dodged, blocked } = rollDamage(this.rng, src.stats, t.stats, {
      power: pl.power,
      scaling: pl.scaling,
      element: pl.element,
      evade: this.hasBuff(t, 'evade')?.value ?? 0,
      attackUp: this.hasBuff(src, 'atkUp')?.value ?? 0,
      damageTaken,
      pierce: pierce?.value ?? 0,
      guard: guard?.value ?? 0,
    });
    if (dodged) {
      this.events.emit({ type: 'damage', id: t.id, src: src.id, amount, crit, dodged, blocked });
      return false;
    }
    const reflected = Math.round(guarded * (guard?.extra ?? 0));
    if (reflected > 0) this.applyRaw(src, reflected, t.id, { crit: false, dodged: false, blocked: false });
    const dealt = this.applyRaw(t, amount, src.id, { crit, dodged, blocked });
    if (present(t) && !t.action && !t.isBoss && t.state !== 'defend' && dealt > t.stats.maxHp * 0.08) this.setState(t, 'hurt');
    return true;
  }

  private applyRaw(t: Combatant, damage: number, srcId: number, hit?: { crit: boolean; dodged: boolean; blocked: boolean }): number {
    if (!present(t)) return 0;
    let dmg = bounded(damage, 0, 250_000);
    const shield = this.hasBuff(t, 'shield');
    if (shield) {
      const absorbed = Math.min(shield.value, dmg);
      shield.value -= absorbed;
      dmg -= absorbed;
    }
    t.hp = Math.max(0, t.hp - dmg);
    if (hit) this.events.emit({ type: 'damage', id: t.id, src: srcId, amount: Math.round(dmg), ...hit });
    if (t.hp <= 0) {
      t.action = null;
      this.setState(t, 'dead');
      this.events.emit({ type: 'death', id: t.id, side: t.side, killer: srcId });
    }
    return dmg;
  }

  heal(t: Combatant, amount: number, quiet = false) {
    if (!present(t)) return;
    const healed = healAmount(t.stats, t.hp, amount);
    t.hp += healed;
    if (!quiet && healed >= 1) this.events.emit({ type: 'heal', id: t.id, amount: Math.round(healed) });
  }

  /** Revive um herói (usado pelo controlador de caçada). */
  revive(u: Combatant, frac = 1) {
    u.hp = u.stats.maxHp * frac;
    u.mp = u.stats.maxMp * frac;
    u.removed = false;
    u.deadT = 0;
    u.buffs = [];
    this.traps.length = 0;
    this.projectiles.length = 0;
    u.action = null;
    u.state = 'idle';
    u.stateT = 0;
    u.x = u.homeX;
    u.prevX = u.x;
  }
}
