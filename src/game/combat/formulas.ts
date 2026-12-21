import type { Rng } from '../core/rng';
import { bounded } from '../progression/stats';
import type { Element, StatKey, Stats } from '../types';

const RESISTANCE: Record<Element, StatKey> = {
  fire: 'resFire', frost: 'resFrost', earth: 'resEarth', wind: 'resWind',
  storm: 'resStorm', arcane: 'resArcane', holy: 'resHoly',
};

export function elementalMultiplier(stats: Stats, element?: Element): number {
  return element ? 1 - bounded(stats[RESISTANCE[element]], 0, 0.75) : 1;
}

interface DamageModifiers {
  power: number;
  scaling: 'atk' | 'matk' | 'def';
  element?: Element;
  evade: number;
  attackUp: number;
  damageTaken: number;
  pierce: number;
  guard: number;
  /** Multiplicador dos bônus especiais (1 = sem bônus). */
  bonus?: number;
  /** Chance de crítico extra da habilidade. */
  critBonus?: number;
}

export function rollDamage(rng: Rng, src: Stats, target: Stats, m: DamageModifiers) {
  const hitChance = bounded(src.accuracy - target.dodge - m.evade, 0.05, 1);
  if (!rng.chance(hitChance)) return { amount: 0, guarded: 0, crit: false, dodged: true, blocked: false };

  const def = m.scaling === 'matk' ? target.res : target.def;
  const effectiveDef = bounded(def, 0, 3000) * (1 - bounded(src.penetration, 0, 0.8)) * (1 - bounded(m.pierce, 0, 0.9));
  const variance = rng.range(0.9, 1.1);
  const crit = rng.chance(bounded(src.crit + (m.critBonus ?? 0), 0, 0.75));
  const blocked = rng.chance(bounded(target.block, 0, 0.6));
  const raw = bounded(src[m.scaling], 0, 5000) * bounded(m.power, 0, 10) * (1 + m.attackUp) * (1 + m.damageTaken) * bounded(m.bonus ?? 1, 0, 8);
  const mitigated = raw * variance * 60 / (60 + effectiveDef) * elementalMultiplier(target, m.element)
    * (crit ? bounded(src.critDmg, 1, 3) : 1) * (blocked ? 0.5 : 1);
  const guarded = mitigated * bounded(m.guard, 0, 0.9);
  return { amount: mitigated > 0 ? Math.max(1, Math.round(mitigated - guarded)) : 0, guarded, crit, dodged: false, blocked };
}

export function healAmount(target: Stats, hp: number, amount: number): number {
  return bounded(amount, 0, Math.max(0, target.maxHp - hp));
}
