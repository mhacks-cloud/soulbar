// Cálculo de atributos derivados. Cada fonte (classe, nível, atributos,
// talentos, equipamentos, buffs) é separada e somada aqui.
import type { Attributes, ClassDef, ItemInstance, StatKey, StatMod, Stats } from '../types';

export const ZERO_STATS: Stats = {
  maxHp: 0, maxMp: 0, atk: 0, matk: 0, def: 0, res: 0, crit: 0, critDmg: 0, haste: 0, accuracy: 0, dodge: 0, block: 0,
  hpRegen: 0, mpRegen: 0, moveSpeed: 0, penetration: 0, cdr: 0, xpGain: 0, goldGain: 0, masteryGain: 0, offlineGain: 0, potionEff: 0, sellValue: 0,
  resFire: 0, resFrost: 0, resEarth: 0, resWind: 0, resStorm: 0, resArcane: 0, resHoly: 0,
};

export function makeStats(p: Partial<Stats> = {}): Stats {
  return applyMods({ ...ZERO_STATS, ...p }, []);
}

/** Limites para manter o combate legível e evitar valores degenerados. */
const CAPS: Partial<Record<StatKey, [number, number]>> = {
  crit: [0, 0.75], dodge: [0, 0.6], block: [0, 0.6], haste: [0, 1.5], cdr: [0, 0.5], accuracy: [0.5, 1], penetration: [0, 0.8],
  maxHp: [1, 25_000], maxMp: [0, 10_000], atk: [0, 5_000], matk: [0, 5_000], def: [0, 3_000], res: [0, 3_000],
  critDmg: [1, 3], hpRegen: [0, 500], mpRegen: [0, 250], moveSpeed: [0, 180],
  resFire: [0, 0.75], resFrost: [0, 0.75], resEarth: [0, 0.75], resWind: [0, 0.75],
  resStorm: [0, 0.75], resArcane: [0, 0.75], resHoly: [0, 0.75],
};

/** Limites [mínimo, máximo] de um atributo (os mesmos usados por applyMods). */
export function statCap(k: StatKey): [number, number] {
  return CAPS[k] ?? [0, 3];
}

export function bounded(value: number, min: number, max: number, fallback = min): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback));
}

export function applyMods(base: Stats, mods: StatMod[]): Stats {
  const add: Partial<Record<StatKey, number>> = {};
  const mul: Partial<Record<StatKey, number>> = {};
  for (const m of mods) {
    if (!Object.hasOwn(ZERO_STATS, m.stat) || !Number.isFinite(m.value)) continue;
    if (m.op === 'add') add[m.stat] = (add[m.stat] ?? 0) + bounded(m.value, -25_000, 25_000);
    if (m.op === 'mul') mul[m.stat] = (mul[m.stat] ?? 0) + bounded(m.value, -10, 10);
  }
  const out = { ...base };
  for (const k of Object.keys(ZERO_STATS) as StatKey[]) {
    const [min, max] = CAPS[k] ?? [0, 3];
    const initial = bounded(out[k], min, max);
    out[k] = bounded((initial + (add[k] ?? 0)) * Math.max(0, 1 + (mul[k] ?? 0)), min, max, initial);
  }
  return out;
}

export function baseStatsFor(cls: ClassDef, level: number, attrs: Attributes): Stats {
  const s = makeStats(cls.base);
  const lv = Math.floor(bounded(level, 1, 100)) - 1;
  for (const [k, v] of Object.entries(cls.perLevel) as [StatKey, number][]) s[k] += v * lv;
  for (const [attr, scaling] of Object.entries(cls.attributeScaling) as [keyof Attributes, Partial<Record<StatKey, number>>][]) {
    const pts = Math.floor(bounded(attrs[attr] ?? 0, 0, 300));
    for (const [k, v] of Object.entries(scaling) as [StatKey, number][]) s[k] += v * pts;
  }
  return applyMods(s, []);
}

export function equipmentMods(eq: Partial<Record<string, ItemInstance | null>>): StatMod[] {
  return Object.values(eq).flatMap((i) => (i ? i.mods : []));
}
