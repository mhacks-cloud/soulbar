// Cálculo de atributos derivados. Cada fonte (classe, nível, atributos,
// talentos, equipamentos, buffs) é separada e somada aqui.
import type { Attributes, ClassDef, ItemInstance, StatKey, StatMod, Stats } from '../types';

export const ZERO_STATS: Stats = {
  maxHp: 0, maxMp: 0, atk: 0, matk: 0, def: 0, res: 0, crit: 0, critDmg: 0, haste: 0, accuracy: 0, dodge: 0, block: 0,
  hpRegen: 0, mpRegen: 0, moveSpeed: 0, penetration: 0, cdr: 0, xpGain: 0, goldGain: 0, masteryGain: 0, offlineGain: 0, potionEff: 0, sellValue: 0,
};

export function makeStats(p: Partial<Stats> = {}): Stats {
  return { ...ZERO_STATS, ...p };
}

/** Limites para manter o combate legível e evitar valores degenerados. */
const CAPS: Partial<Record<StatKey, [number, number]>> = {
  crit: [0, 0.75], dodge: [0, 0.6], block: [0, 0.6], haste: [0, 1.5], cdr: [0, 0.5], accuracy: [0.5, 1], penetration: [0, 0.8],
};

export function applyMods(base: Stats, mods: StatMod[]): Stats {
  const add: Partial<Record<StatKey, number>> = {};
  const mul: Partial<Record<StatKey, number>> = {};
  for (const m of mods) {
    if (m.op === 'add') add[m.stat] = (add[m.stat] ?? 0) + m.value;
    else mul[m.stat] = (mul[m.stat] ?? 0) + m.value;
  }
  const out = { ...base };
  for (const k of Object.keys(out) as StatKey[]) {
    out[k] = (out[k] + (add[k] ?? 0)) * (1 + (mul[k] ?? 0));
    const cap = CAPS[k];
    if (cap) out[k] = Math.min(cap[1], Math.max(cap[0], out[k]));
  }
  return out;
}

export function baseStatsFor(cls: ClassDef, level: number, attrs: Attributes): Stats {
  const s = makeStats(cls.base);
  const lv = Math.max(0, level - 1);
  for (const [k, v] of Object.entries(cls.perLevel) as [StatKey, number][]) s[k] += v * lv;
  for (const [attr, scaling] of Object.entries(cls.attributeScaling) as [keyof Attributes, Partial<Record<StatKey, number>>][]) {
    const pts = attrs[attr] ?? 0;
    for (const [k, v] of Object.entries(scaling) as [StatKey, number][]) s[k] += v * pts;
  }
  return s;
}

export function equipmentMods(eq: Partial<Record<string, ItemInstance | null>>): StatMod[] {
  return Object.values(eq).flatMap((i) => (i ? i.mods : []));
}
