// Árvore de habilidades da classe: seis ramificações (uma por especialização),
// independentes da árvore geral de talentos. Os pontos vêm do mesmo saldo dos
// aprimoramentos de habilidade, então as duas coisas competem entre si.
import { CLASS_TREE, SKILLS } from '../data';
import type { ClassId, ClassTreeNode, SkillFieldMod, StatConvert, StatMod } from '../types';
import type { BonusMod } from './bonuses';
import { masteryLevel } from './leveling';
import type { SkillProgress } from './skills';

export type TreeAlloc = Record<string, number>;
interface Check { ok: boolean; reason?: string }

const byId = new Map(CLASS_TREE.map((n) => [n.id, n]));
const rankOf = (alloc: TreeAlloc, id: string) => {
  const r = alloc[id];
  return Number.isInteger(r) && r > 0 ? r : 0;
};

export function classTreeNode(id: string): ClassTreeNode | undefined {
  return byId.get(id);
}

export function classTreeFor(classId: ClassId): ClassTreeNode[] {
  return CLASS_TREE.filter((n) => n.classId === classId);
}

/** Pontos de habilidade ganhos até o nível: 1 no início e 2 por nível. */
export function skillPointsTotal(level: number): number {
  const lv = Math.max(1, Math.min(100, Math.floor(Number.isFinite(level) ? level : 1)));
  return 1 + (lv - 1) * 2;
}

export function proficiencyLevel(xp: number): number {
  return masteryLevel(xp).level;
}

export function spentTreePoints(alloc: TreeAlloc): number {
  let sum = 0;
  for (const id of Object.keys(alloc)) sum += (byId.get(id)?.cost ?? 0) * rankOf(alloc, id);
  return sum;
}

/** Pontos de habilidade gastos em aprimoramentos (cada nível custa 1). */
export function spentUpgradePoints(skills: Record<string, SkillProgress>): number {
  let sum = 0;
  for (const [id, prog] of Object.entries(skills)) {
    const def = SKILLS[id];
    if (!def) continue;
    for (const up of def.upgrades) sum += Math.max(0, Math.min(up.maxRank, Math.floor(prog.upgrades[up.id] ?? 0)));
  }
  return sum;
}

export function branchPoints(alloc: TreeAlloc, classId: ClassId, spec: string): number {
  let sum = 0;
  for (const n of CLASS_TREE) if (n.classId === classId && n.spec === spec) sum += n.cost * rankOf(alloc, n.id);
  return sum;
}

export function canAllocateNode(alloc: TreeAlloc, classId: ClassId, id: string, points: number, proficiencyXp: number): Check {
  const n = byId.get(id);
  if (!n || n.classId !== classId) return { ok: false, reason: 'Nó inexistente para a sua classe' };
  if (rankOf(alloc, id) >= n.maxRank) return { ok: false, reason: 'Nível máximo' };
  if (points < n.cost) return { ok: false, reason: 'Pontos de habilidade insuficientes' };
  if (n.requires.node && rankOf(alloc, n.requires.node) < 1) return { ok: false, reason: `Requer ${byId.get(n.requires.node)?.name ?? 'o degrau anterior'}` };
  if (n.requires.proficiency && proficiencyLevel(proficiencyXp) < n.requires.proficiency) {
    return { ok: false, reason: `Requer proficiência de classe ${n.requires.proficiency}` };
  }
  return { ok: true };
}

/** Só remove o último nível de um degrau que não sustenta o próximo. */
export function canRemoveNode(alloc: TreeAlloc, id: string): Check {
  const n = byId.get(id);
  const r = rankOf(alloc, id);
  if (!n || r <= 0) return { ok: false, reason: 'Nada investido' };
  if (r === 1 && CLASS_TREE.some((o) => o.requires.node === id && rankOf(alloc, o.id) > 0)) {
    return { ok: false, reason: 'Remova antes o degrau seguinte' };
  }
  return { ok: true };
}

/** Remove nós de outra classe, níveis inválidos e degraus sem o anterior. */
export function sanitizeTree(alloc: unknown, classId: ClassId | null): TreeAlloc {
  const out: TreeAlloc = {};
  if (!alloc || typeof alloc !== 'object' || !classId) return out;
  const raw = alloc as Record<string, unknown>;
  for (const n of CLASS_TREE) {
    if (n.classId !== classId) continue;
    const r = raw[n.id];
    if (typeof r !== 'number' || !Number.isFinite(r) || r < 1) continue;
    if (n.requires.node && !out[n.requires.node]) continue;
    out[n.id] = Math.min(n.maxRank, Math.floor(r));
  }
  return out;
}

export interface TreeEffects {
  mods: StatMod[];
  bonuses: BonusMod[];
  converts: StatConvert[];
  skillMods: SkillFieldMod[];
}

/** Efeitos ativos; nós com condição de arma só valem com a arma equipada. */
export function classTreeEffects(alloc: TreeAlloc, weapon: string): TreeEffects {
  const out: TreeEffects = { mods: [], bonuses: [], converts: [], skillMods: [] };
  for (const id of Object.keys(alloc)) {
    const n = byId.get(id);
    const r = rankOf(alloc, id);
    if (!n || !r || (n.weapons && !n.weapons.includes(weapon))) continue;
    for (const m of n.mods) out.mods.push({ ...m, value: m.value * r });
    for (const b of n.bonuses ?? []) out.bonuses.push({ key: b.key, value: b.value * r });
    for (const c of n.converts ?? []) out.converts.push({ ...c, ratio: c.ratio * r });
    for (const s of n.skillMods ?? []) out.skillMods.push({ ...s, value: s.value * r });
  }
  return out;
}
