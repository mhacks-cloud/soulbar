// Loot automático: decide o que sai quando um achado encontra a mochila cheia.
// Só enxerga a mochila. Itens equipados nunca chegam aqui.
import { RARITIES } from './data';
import { equipRestriction } from './equipment';
import { MAX_LEVEL } from './progression/leveling';
import type { Build, ClassId, ItemInstance, LootAction, LootReport, LootReportEntry, LootRules, RarityId } from './types';

export const LOOT_REPORT_LIMIT = 40;

const RANK = new Map<RarityId, number>(RARITIES.map((rarity, index) => [rarity.id, index]));
const rank = (rarity: RarityId) => RANK.get(rarity) ?? 0;

export function normalizeLootRules(rules?: Partial<LootRules>): LootRules {
  const chosen = Array.isArray(rules?.sellRarities) ? rules.sellRarities : [];
  return {
    sellRarities: RARITIES.map((rarity) => rarity.id).filter((id) => chosen.includes(id)),
    replaceInferior: rules?.replaceInferior === true,
  };
}

export function newLootReport(since: number): LootReport {
  return { since, sold: 0, gold: 0, replaced: 0, lost: 0, rarities: { sold: {}, replaced: {}, lost: {} }, entries: [] };
}

export function normalizeLootReport(report: Partial<LootReport> | undefined, now: number): LootReport {
  const count = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  const perRarity = (action: LootAction) => Object.fromEntries(
    RARITIES.map(({ id }) => [id, count(report?.rarities?.[action]?.[id])] as const).filter(([, total]) => total > 0));
  return {
    since: count(report?.since) || now,
    sold: count(report?.sold),
    gold: count(report?.gold),
    replaced: count(report?.replaced),
    lost: count(report?.lost),
    rarities: { sold: perRarity('sold'), replaced: perRarity('replaced'), lost: perRarity('lost') },
    entries: Array.isArray(report?.entries) ? report.entries.filter((entry) => RANK.has(entry?.rarity)).slice(-LOOT_REPORT_LIMIT) : [],
  };
}

export function recordLoot(report: LootReport, action: LootAction, item: ItemInstance, gold?: number) {
  report[action]++;
  report.rarities[action][item.rarity] = (report.rarities[action][item.rarity] ?? 0) + 1;
  report.gold += gold ?? 0;
  const entry: LootReportEntry = { action, name: item.name, rarity: item.rarity, level: item.level, base: item.base };
  if (gold !== undefined) entry.gold = gold;
  report.entries.push(entry);
  if (report.entries.length > LOOT_REPORT_LIMIT) report.entries.splice(0, report.entries.length - LOOT_REPORT_LIMIT);
}

/** Preço pela raridade, +5% por nível do item, mais o bônus de venda do personagem. */
export function sellPrice(item: Pick<ItemInstance, 'rarity' | 'level'>, sellValue = 0): number {
  const base = RARITIES[rank(item.rarity)].sell;
  return Math.max(1, Math.round(base * (1 + 0.05 * (item.level - 1)) * (1 + sellValue)));
}

/** Builds salvas apontam para itens reais: perder um deles inutilizaria o preset. */
export function protectedUids(builds: Build[]): Set<string> {
  return new Set(builds.flatMap((build) => Object.values(build.equipment ?? {})).filter((uid) => uid != null));
}

/** Raridade vem sempre primeiro; depois, servir para a classe; por último, o nível. */
function compareWorth(classId: ClassId | null, a: ItemInstance, b: ItemInstance): number {
  const usable = (item: ItemInstance) => Number(!classId || !equipRestriction(classId, MAX_LEVEL, item));
  return rank(a.rarity) - rank(b.rarity) || usable(a) - usable(b) || a.level - b.level;
}

export interface LootDecision {
  action: LootAction;
  /** Item que sai. Pode ser o próprio achado. */
  removed: ItemInstance;
}

/**
 * Remove um item por achado, sempre o de menor valor:
 * 1. vende entre as raridades escolhidas, incluindo o achado;
 * 2. se permitido, descarta um item inferior ao achado;
 * 3. senão, o achado é perdido.
 * Um item nunca dá lugar a outro de menor valor.
 */
export function resolveFullBag(
  classId: ClassId | null,
  inventory: ItemInstance[],
  found: ItemInstance,
  rules: LootRules,
  reserved: ReadonlySet<string> = new Set(),
): LootDecision {
  // em empate sai o mais antigo, que vem antes na mochila
  const weakest = (items: ItemInstance[]) => items.reduce<ItemInstance | undefined>(
    (worst, item) => (!worst || compareWorth(classId, item, worst) < 0 ? item : worst), undefined);
  const free = inventory.filter((item) => !item.favorite && !reserved.has(item.uid));

  const forSale = weakest([...free, found].filter((item) => rules.sellRarities.includes(item.rarity)));
  if (forSale && compareWorth(classId, forSale, found) <= 0) return { action: 'sold', removed: forSale };

  const inferior = rules.replaceInferior ? weakest(free) : undefined;
  if (inferior && compareWorth(classId, inferior, found) < 0) return { action: 'replaced', removed: inferior };
  return { action: 'lost', removed: found };
}
