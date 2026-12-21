// Geração determinística de equipamentos usando a tabela de cada estágio.
import { AFFIXES, DROP_TABLES, ITEM_BASES, RARITIES, STAGES } from './data';
import type { Rng } from './core/rng';
import { MAX_LEVEL } from './progression/leveling';
import type { ItemInstance, RarityId } from './types';

const RARITY_WEIGHTS: [RarityId, number][] = [
  ['common', 60], ['uncommon', 25], ['rare', 10], ['epic', 4], ['legendary', 0.9], ['profane', 0.09], ['ancestral', 0.01],
];
const TOTAL_WEIGHT = RARITY_WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0);
const AFFIX_COUNT: Record<RarityId, number> = { common: 0, uncommon: 1, rare: 1, epic: 2, legendary: 2, profane: 3, ancestral: 3 };

export function rollRarity(rng: Rng, bonus = 0): RarityId {
  const offset = Number.isFinite(bonus) ? Math.min(0.7, Math.max(0, bonus)) : 0;
  let roll = TOTAL_WEIGHT * (offset + (1 - offset) * rng.next());
  for (const [id, weight] of RARITY_WEIGHTS) {
    if (roll < weight) return id;
    roll -= weight;
  }
  return 'ancestral';
}

function normalizedLevel(level: number) {
  return Number.isFinite(level) ? Math.min(MAX_LEVEL, Math.max(1, Math.floor(level))) : 1;
}

export function makeItem(baseId: string, rarity: RarityId, level: number, rng: Rng): ItemInstance {
  const base = ITEM_BASES.find((candidate) => candidate.id === baseId);
  if (!base) throw new Error(`Item base desconhecido: ${baseId}`);
  const rarityDef = RARITIES.find((candidate) => candidate.id === rarity);
  if (!rarityDef) throw new Error(`Raridade desconhecida: ${rarity}`);
  const itemLevel = Math.max(base.minLevel ?? 1, normalizedLevel(level));
  const multiplier = rarityDef.statMult * (1 + 0.035 * (itemLevel - 1));
  const pool = AFFIXES.filter((affix) => !affix.slots || affix.slots.includes(base.slot));
  const affixes = Array.from({ length: Math.min(AFFIX_COUNT[rarity], pool.length) }, () => pool.splice(rng.int(0, pool.length - 1), 1)[0]);
  const mods = [...base.mods, ...(base.secondaryMods ?? []), ...affixes.flatMap((affix) => affix.mods)];
  const uid = [rng.state, rng.int(0, 0xffffffff)].map((part) => part.toString(36)).join('-');
  return {
    uid,
    base: base.id,
    name: base.name,
    slot: base.slot,
    rarity,
    level: itemLevel,
    affixes: affixes.map((affix) => affix.id),
    mods: mods.map((mod) => ({ ...mod, value: mod.op === 'add' && Math.abs(mod.value) >= 1 ? Math.round(mod.value * multiplier) : +(mod.value * multiplier).toFixed(3) })),
  };
}

type DropGrade = 'normal' | 'elite' | 'boss';

export function rollDrops(stageId: string, rng: Rng, level: number, grade: DropGrade | boolean = 'normal', rarityBonus = 0): ItemInstance[] {
  const kind = typeof grade === 'boolean' ? (grade ? 'elite' : 'normal') : grade;
  const playerLevel = normalizedLevel(level);
  const stageLevel = STAGES[stageId]?.level ?? 1;
  const extra = Number.isFinite(rarityBonus) ? Math.min(0.3, Math.max(0, rarityBonus)) : 0;
  const bonus = (kind === 'boss' ? 0.62 : kind === 'elite' ? 0.3 : 0) + extra;
  const cap = stageLevel + (kind === 'boss' ? 6 : kind === 'elite' ? 4 : 3);
  const dropLevel = Math.min(playerLevel, cap);
  const table = (DROP_TABLES[stageId] ?? []).filter((drop) => (ITEM_BASES.find((base) => base.id === drop.base)?.minLevel ?? 1) <= dropLevel);
  const hits = table.filter((drop) => rng.chance(drop.chance * (kind === 'normal' ? 0.35 : 2.1)));
  if (!hits.length && table.length && kind === 'boss') hits.push(rng.pick(table));
  const out: ItemInstance[] = [];
  const count = kind === 'normal' ? 1 : 2;
  while (hits.length && out.length < count) {
    const [drop] = hits.splice(rng.int(0, hits.length - 1), 1);
    out.push(makeItem(drop.base, rollRarity(rng, bonus), dropLevel, rng));
  }
  return out;
}
