// Árvore de habilidades da classe + árvore individual de aprimoramentos.
import { SKILLS } from '../data';
import type { ActionSkillDef, EffectiveSkill, SkillDef } from '../types';
import { bounded } from './stats';

export interface SkillProgress {
  rank: number;
  upgrades: Record<string, number>;
  masteryXp: number;
}

export function effectiveSkill(
  def: ActionSkillDef | SkillDef,
  prog?: SkillProgress,
  gear: readonly { field: string; op: 'add' | 'mul'; value: number }[] = [],
): EffectiveSkill {
  const s: EffectiveSkill = { ...def, dot: 0, secondary: 0, reflect: 0, vsUndead: 0, behaviors: [], rank: Math.floor(bounded(prog?.rank ?? 1, 1, 20)) };
  // nível da habilidade: +8% de potência por rank acima do 1
  s.power *= 1 + 0.08 * Math.max(0, s.rank - 1);
  const rec = s as unknown as Record<string, number>;
  const upgrades = 'upgrades' in def ? def.upgrades : [];
  for (const up of upgrades) {
    const r = Math.floor(bounded(prog?.upgrades[up.id] ?? 0, 0, up.maxRank));
    if (r <= 0) continue;
    for (const m of up.mods) {
      const cur = typeof rec[m.field] === 'number' ? rec[m.field] : 0;
      rec[m.field] = m.op === 'add' ? cur + m.value * r : cur * (1 + m.value * r);
    }
    if (up.behavior) s.behaviors.push(up.behavior);
  }
  for (const mod of gear) {
    if (!['power', 'cooldown', 'mpCost', 'range'].includes(mod.field) || !Number.isFinite(mod.value)) continue;
    rec[mod.field] = mod.op === 'add' ? rec[mod.field] + mod.value : rec[mod.field] * (1 + mod.value);
  }
  s.cooldown = bounded(s.cooldown, 0.5, 300, def.cooldown);
  s.mpCost = bounded(s.mpCost, 0, 500, def.mpCost);
  s.power = bounded(s.power, 0, 10, def.power);
  s.range = bounded(s.range, 0, 570, def.range);
  if (s.aoe !== undefined) s.aoe = bounded(s.aoe, 0, 570);
  if (s.duration !== undefined) s.duration = bounded(s.duration, 0.1, 60);
  if (s.maxTargets !== undefined) s.maxTargets = Math.floor(bounded(s.maxTargets, 1, 12));
  return s;
}

export function canUpgrade(def: SkillDef, prog: SkillProgress, upgradeId: string, points: number): { ok: boolean; reason?: string } {
  const up = def.upgrades.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'Aprimoramento inexistente' };
  if (points < 1) return { ok: false, reason: 'Pontos de habilidade insuficientes' };
  if ((prog.upgrades[upgradeId] ?? 0) >= up.maxRank) return { ok: false, reason: 'Nível máximo' };
  for (const req of up.requires ?? []) if ((prog.upgrades[req] ?? 0) < 1) return { ok: false, reason: 'Requer aprimoramento anterior' };
  return { ok: true };
}

export function classSkills(classId: string): SkillDef[] {
  return Object.values(SKILLS).filter((s) => s.classId === classId);
}
