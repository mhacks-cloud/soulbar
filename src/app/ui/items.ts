// Mochila: categorias, filtros, busca e ordenação (lógica pura, testável).
// As categorias vêm dos slots que o jogo já tem; nada é inventado.
import { ITEM_BASES, RARITIES, SLOTS } from '@/game/data';
import { slotsFor } from '@/game/equipment';
import type { GameState } from '@/game/state/state';
import type { EquipmentPreset, ItemInstance, SlotId, StatKey } from '@/game/types';
import { itemFrame, itemTierFor } from './itemTier';

export type ItemCategory = 'weapon' | 'offhand' | 'armor' | 'accessory';
export type BagFilter = 'all' | ItemCategory | 'material';
export type BagSort = 'recent' | 'rarity' | 'level' | 'category' | 'value';

export const CATEGORY_OF_SLOT: Record<SlotId, ItemCategory> = {
  mainHand: 'weapon', offHand: 'offhand', head: 'armor', chest: 'armor', hands: 'armor', legs: 'armor', feet: 'armor',
  neck: 'accessory', ring1: 'accessory', ring2: 'accessory', artifact: 'accessory',
};

/** Filtros da mochila. Consumíveis não existem no jogo atual e por isso não aparecem. */
export const BAG_FILTERS: { id: BagFilter; label: string; icon: string }[] = [
  { id: 'all', label: 'Todos', icon: 'cat_all' },
  { id: 'weapon', label: 'Armas', icon: 'cat_weapon' },
  { id: 'offhand', label: 'Secundárias e escudos', icon: 'cat_offhand' },
  { id: 'armor', label: 'Armaduras', icon: 'cat_armor' },
  { id: 'accessory', label: 'Acessórios', icon: 'cat_accessory' },
  { id: 'material', label: 'Materiais', icon: 'cat_material' },
];

export const SORT_LABEL: Record<BagSort, string> = {
  recent: 'Recentes', rarity: 'Raridade', level: 'Nível', category: 'Categoria', value: 'Valor',
};

const bases = new Map(ITEM_BASES.map((b) => [b.id, b]));
export const rarityRank = (item: Pick<ItemInstance, 'rarity'>) => RARITIES.findIndex((r) => r.id === item.rarity);
export const rarityOf = (item: Pick<ItemInstance, 'rarity'>) => RARITIES.find((r) => r.id === item.rarity);
export const categoryOf = (item: ItemInstance): ItemCategory => CATEGORY_OF_SLOT[slotsFor(item)[0]];
export const slotName = (slot: SlotId) => SLOTS.find((s) => s.id === slot)?.name ?? slot;
export const baseOf = (item: ItemInstance) => bases.get(item.base);
export const requiredLevel = (item: ItemInstance) => Math.max(item.level, baseOf(item)?.minLevel ?? 1);
/** Ícone de uma base num nível e raridade (biblioteca de itens: quatro estágios por base). */
export const baseIcon = (base: string, level = 1, rarity = 'common') => {
  const def = bases.get(base);
  return def ? itemFrame(base, itemTierFor(level, rarity, def.minLevel ?? 1)) : 'cat_all';
};
/** Ícone do item no atlas da interface, pelo estágio visual (nível e raridade). */
export const itemIcon = (item: Pick<ItemInstance, 'base' | 'level' | 'rarity'>) => baseIcon(item.base, item.level, item.rarity);
/** Base pelo nome (entradas antigas do relatório de loot não guardavam a base). */
export const baseByName = (name: string) => ITEM_BASES.find((b) => b.name === name)?.id;

/** Itens de um preset de equipamento que ainda existem (mochila ou equipados), na ordem dos slots. */
export function presetItems(character: Pick<GameState['character'], 'inventory' | 'equipment'>, preset: EquipmentPreset | undefined): ItemInstance[] {
  if (!preset) return [];
  const owned = new Map<string, ItemInstance>();
  for (const item of character.inventory) owned.set(item.uid, item);
  for (const item of Object.values(character.equipment) as (ItemInstance | undefined)[]) if (item) owned.set(item.uid, item);
  return SLOTS.map((s) => preset[s.id]).filter((uid): uid is string => !!uid).map((uid) => owned.get(uid)).filter((i): i is ItemInstance => !!i);
}
export const slotSilhouette = (slot: SlotId) => `sil_${slot === 'ring1' || slot === 'ring2' ? 'ring' : slot}`;

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function matchesSearch(item: ItemInstance, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return normalize(`${item.name} ${rarityOf(item)?.name ?? ''} ${baseOf(item)?.name ?? ''}`).includes(q);
}

const CATEGORY_ORDER: ItemCategory[] = ['weapon', 'offhand', 'armor', 'accessory'];

/** Ordena sem alterar a lista original. `recent` = mais novos primeiro. */
export function sortItems(items: ItemInstance[], sort: BagSort, value: (item: ItemInstance) => number): ItemInstance[] {
  const list = [...items].reverse();
  const slotIndex = (item: ItemInstance) => SLOTS.findIndex((s) => s.id === slotsFor(item)[0]);
  switch (sort) {
    case 'rarity': return list.sort((a, b) => rarityRank(b) - rarityRank(a) || b.level - a.level);
    case 'level': return list.sort((a, b) => b.level - a.level || rarityRank(b) - rarityRank(a));
    case 'category': return list.sort((a, b) => CATEGORY_ORDER.indexOf(categoryOf(a)) - CATEGORY_ORDER.indexOf(categoryOf(b)) || slotIndex(a) - slotIndex(b) || rarityRank(b) - rarityRank(a));
    case 'value': return list.sort((a, b) => value(b) - value(a) || rarityRank(b) - rarityRank(a));
    default: return list;
  }
}

export function filterItems(items: ItemInstance[], filter: BagFilter, query: string, extra: (item: ItemInstance) => boolean = () => true): ItemInstance[] {
  if (filter === 'material') return [];
  return items.filter((item) => (filter === 'all' || categoryOf(item) === filter) && matchesSearch(item, query) && extra(item));
}

export const STAT_LABEL: Record<StatKey, string> = {
  atk: 'Dano físico', matk: 'Dano mágico', def: 'Defesa física', res: 'Resistência mágica', maxHp: 'Vida máxima', maxMp: 'Mana máxima',
  crit: 'Chance crítica', critDmg: 'Multiplicador crítico', haste: 'Velocidade de ataque', block: 'Bloqueio', moveSpeed: 'Movimento',
  hpRegen: 'Regeneração de vida', mpRegen: 'Regeneração de mana', dodge: 'Esquiva', accuracy: 'Precisão', cdr: 'Redução de recargas',
  penetration: 'Penetração', xpGain: 'Bônus de experiência', goldGain: 'Bônus de ouro', masteryGain: 'Ganho de maestria', offlineGain: 'Eficiência offline',
  potionEff: 'Eficácia de poções', sellValue: 'Valor de venda', resFire: 'Resistência a fogo', resFrost: 'Resistência a gelo', resEarth: 'Resistência a terra',
  resWind: 'Resistência a vento', resStorm: 'Resistência a tempestade', resArcane: 'Resistência arcana', resHoly: 'Resistência sagrada',
};
/** Atributos mostrados como número (os demais são porcentagens). */
export const FLAT_STATS = new Set<StatKey>(['atk', 'matk', 'def', 'res', 'maxHp', 'maxMp', 'moveSpeed', 'hpRegen', 'mpRegen']);
const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

/** Valor de um atributo. `critDmg` é multiplicador (1,5 = ×1,5). */
export function formatStat(stat: StatKey, value: number): string {
  if (stat === 'critDmg') return `×${num.format(value)}`;
  if (FLAT_STATS.has(stat)) return stat === 'hpRegen' || stat === 'mpRegen' ? `${num.format(value)}/s` : num.format(value);
  return `${num.format(value * 100)}%`;
}

/** Variação de um atributo (com sinal). `percent` força a leitura percentual (mods `mul`). */
export function formatDelta(stat: StatKey, value: number, percent = false): string {
  if (!percent && FLAT_STATS.has(stat)) return signed.format(value);
  return `${signed.format(value * 100)}%`;
}
