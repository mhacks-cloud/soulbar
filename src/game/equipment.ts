import { AFFIXES, CLASSES, ITEM_BASES, SLOTS } from './data';
import type { BasicAttackDef, ClassId, EquipmentMap, EquipmentPreset, ItemInstance, SkillEffectMod, SlotId, StatKey, Stats } from './types';

export const INVENTORY_CAPACITY = 60;
const bases = new Map(ITEM_BASES.map((base) => [base.id, base]));
const affixNames = new Map(AFFIXES.map((affix) => [affix.id, affix.name]));

function isRing(slot: SlotId) {
  return slot === 'ring1' || slot === 'ring2';
}

export function slotsFor(item: ItemInstance): SlotId[] {
  const slot = bases.get(item.base)?.slot ?? item.slot;
  return isRing(slot) ? ['ring1', 'ring2'] : [slot];
}

export function describeItem(item: ItemInstance): string {
  const base = bases.get(item.base);
  const affixes = (item.affixes ?? []).map((id) => affixNames.get(id)).filter(Boolean);
  const classes = base?.classes?.map((id) => CLASSES[id].name).join(', ');
  return [base?.description ?? item.name, classes && `Classes: ${classes}.`, affixes.length && `Afixos: ${affixes.join(', ')}.`].filter(Boolean).join(' ');
}

function equippedBase(classId: ClassId, item?: ItemInstance | null) {
  const base = item && bases.get(item.base);
  return base && (!base.classes || base.classes.includes(classId)) ? base : undefined;
}

export function equippedWeapon(classId: ClassId, equipment: EquipmentMap): string {
  const main = equippedBase(classId, equipment.mainHand)?.weapon?.id;
  const off = equippedBase(classId, equipment.offHand)?.weapon?.id;
  if (main === 'one_hand_sword' && off === 'sword_shield') return off;
  return main ?? CLASSES[classId].weapons[0];
}

export function equippedAttack(classId: ClassId, equipment: EquipmentMap): BasicAttackDef {
  return { ...CLASSES[classId].basicAttack, ...equippedBase(classId, equipment.mainHand)?.weapon?.attack };
}

export function equippedSkillMods(equipment: EquipmentMap, skillId: string): SkillEffectMod[] {
  return equippedItems(equipment).flatMap((item) =>
    (bases.get(item.base)?.skillMods ?? []).filter((effect) => effect.skill === skillId).map((effect) => effect.mod),
  );
}

export function equippedItems(equipment: EquipmentMap): ItemInstance[] {
  return SLOTS.flatMap(({ id }) => equipment[id] ? [equipment[id]!] : []);
}

export function equipmentPreset(equipment: EquipmentMap): EquipmentPreset {
  return Object.fromEntries(SLOTS.map(({ id }) => [id, equipment[id]?.uid ?? null]));
}

export function equipRestriction(classId: ClassId, level: number, item: ItemInstance, slot: SlotId = item.slot): string | undefined {
  if (!slotsFor(item).includes(slot)) return 'Item incompatível com este slot.';
  const base = bases.get(item.base);
  if (!base) return 'A base deste item está indisponível.';
  if (base.classes && !base.classes.includes(classId)) return `Sua classe não pode usar ${item.name}.`;
  if (!Number.isSafeInteger(item.level) || item.level < 1) return 'O nível deste item é inválido.';
  const required = Math.max(item.level, base.minLevel ?? 1);
  if (required > level) return `${item.name} requer nível ${required}.`;
}

type EquipmentPlan =
  | { ok: true; equipment: EquipmentMap; inventory: ItemInstance[] }
  | { ok: false; reason: string };

/** Resolve as referências sobre os itens existentes. Só a sessão aplica o plano concluído. */
export function planEquipment(
  classId: ClassId,
  level: number,
  current: EquipmentMap,
  inventory: ItemInstance[],
  requested: EquipmentPreset,
): EquipmentPlan {
  const owned = [...inventory, ...equippedItems(current)];
  const byUid = new Map(owned.map((item) => [item.uid, item]));
  const chosen = new Set<string>();
  const equipment: EquipmentMap = { ...current };
  for (const { id } of SLOTS) {
    const previous = current[id];
    const uid = Object.hasOwn(requested, id) ? requested[id] : previous?.uid;
    const item = uid == null ? null : byUid.get(uid);
    if (uid != null && !item) return { ok: false, reason: 'Um item da configuração já não está disponível.' };
    if (uid !== previous?.uid && previous?.favorite) {
      return { ok: false, reason: `Remova a proteção de ${previous.name} para trocá-lo.` };
    }
    if (item) {
      if (chosen.has(item.uid)) return { ok: false, reason: 'O mesmo item foi solicitado em dois slots.' };
      const restriction = item.uid !== previous?.uid ? equipRestriction(classId, level, item, id) : undefined;
      if (restriction) return { ok: false, reason: restriction };
      chosen.add(item.uid);
    }
    if (Object.hasOwn(requested, id)) equipment[id] = item ?? null;
  }
  const remaining = owned.filter((item) => !chosen.has(item.uid));
  if (remaining.length > Math.max(INVENTORY_CAPACITY, inventory.length)) return { ok: false, reason: 'A mochila está cheia.' };
  return { ok: true, equipment, inventory: remaining };
}

export interface EquipmentComparison {
  item: ItemInstance;
  previous: ItemInstance | null;
  slot: SlotId;
  changes: Partial<Record<StatKey, number>>;
  reason?: string;
}

const PHYSICAL: Partial<Record<StatKey, number>> = { atk: 2.2, matk: 0.4, def: 0.9, res: 0.7, accuracy: 55, haste: 70 };
const MAGICAL: Partial<Record<StatKey, number>> = { atk: 0.4, matk: 2.2, def: 0.75, res: 0.85, accuracy: 35, haste: 30 };
const SHARED: Partial<Record<StatKey, number>> = {
  maxHp: 0.14, maxMp: 0.12, crit: 55, critDmg: 8, dodge: 55, block: 42, hpRegen: 5, mpRegen: 8,
  moveSpeed: 0.12, penetration: 70, cdr: 80, xpGain: 18, goldGain: 12, masteryGain: 14, offlineGain: 8,
  resFire: 12, resFrost: 12, resEarth: 12, resWind: 12, resStorm: 12, resArcane: 12, resHoly: 12,
};

export function statChanges(before: Stats, after: Stats): Partial<Record<StatKey, number>> {
  const changes: Partial<Record<StatKey, number>> = {};
  for (const key of Object.keys(before) as StatKey[]) {
    const delta = after[key] - before[key];
    if (Math.abs(delta) > 1e-8) changes[key] = delta;
  }
  return changes;
}

function abilityScore(item: ItemInstance | null) {
  return item ? (bases.get(item.base)?.skillMods ?? []).reduce((total, { mod }) => total + Math.abs(mod.value) * 18, 0) : 0;
}

export function comparisonScore(classId: ClassId, comparison: EquipmentComparison): number {
  const role = classId === 'warrior' || classId === 'archer' ? PHYSICAL : MAGICAL;
  const stats = Object.entries(comparison.changes) as [StatKey, number][];
  return stats.reduce((score, [stat, delta]) => score + delta * (role[stat] ?? SHARED[stat] ?? 1), 0)
    + abilityScore(comparison.item) - abilityScore(comparison.previous);
}
