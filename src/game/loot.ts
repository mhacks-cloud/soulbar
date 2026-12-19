// Geração de itens (base + raridade). Preparado para crafting/desmontagem.
import { DROP_TABLES, ITEM_BASES, RARITIES } from './data';
import type { Rng } from './core/rng';
import type { ItemInstance, RarityId } from './types';

const RARITY_WEIGHTS: [RarityId, number][] = [
  ['common', 60], ['uncommon', 25], ['rare', 10], ['epic', 4], ['legendary', 0.9], ['profane', 0.09], ['ancestral', 0.01],
];

export function rollRarity(rng: Rng, bonus = 0): RarityId {
  const total = RARITY_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  // o bônus desloca o sorteio para o fim da tabela (raridades maiores)
  const b = Math.min(0.5, Math.max(0, bonus));
  let r = total * (b + (1 - b) * rng.next());
  for (const [id, w] of RARITY_WEIGHTS) {
    if (r < w) return id;
    r -= w;
  }
  return 'common';
}

let uidCounter = 0;
export function makeItem(baseId: string, rarity: RarityId, level: number, rng: Rng): ItemInstance {
  const base = ITEM_BASES.find((b) => b.id === baseId);
  if (!base) throw new Error(`item base desconhecido: ${baseId}`);
  const mult = RARITIES.find((r) => r.id === rarity)!.statMult * (1 + level * 0.05);
  return {
    uid: `${Date.now().toString(36)}-${(uidCounter++).toString(36)}-${Math.floor(rng.next() * 1e6).toString(36)}`,
    base: base.id,
    name: base.name,
    slot: base.slot,
    rarity,
    level,
    mods: base.mods.map((m) => ({ ...m, value: m.op === 'add' && Math.abs(m.value) >= 1 ? Math.round(m.value * mult) : +(m.value * mult).toFixed(3) })),
  };
}

export function rollDrops(stageId: string, rng: Rng, level: number, eliteOrBoss = false): ItemInstance[] {
  const table = DROP_TABLES[stageId] ?? [];
  const out: ItemInstance[] = [];
  for (const d of table) if (rng.chance(d.chance * 0.35 * (eliteOrBoss ? 6 : 1))) out.push(makeItem(d.base, rollRarity(rng, eliteOrBoss ? 0.3 : 0), level, rng));
  return out.slice(0, eliteOrBoss ? 2 : 1);
}
