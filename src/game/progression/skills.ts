// Árvore de habilidades da classe + árvore individual de aprimoramentos.
import { SKILLS } from '../data';
import type { EffectiveSkill, SkillDef } from '../types';

export interface SkillProgress {
  rank: number;
  upgrades: Record<string, number>;
  masteryXp: number;
}

export function effectiveSkill(def: SkillDef, prog?: SkillProgress): EffectiveSkill {
  const s: EffectiveSkill = { ...def, dot: 0, secondary: 0, reflect: 0, vsUndead: 0, behaviors: [], rank: prog?.rank ?? 1 };
  // nível da habilidade: +8% de potência por rank acima do 1
  s.power *= 1 + 0.08 * Math.max(0, s.rank - 1);
  if (!prog) return s;
  const rec = s as unknown as Record<string, number>;
  for (const up of def.upgrades) {
    const r = prog.upgrades[up.id] ?? 0;
    if (r <= 0) continue;
    for (const m of up.mods) {
      const cur = typeof rec[m.field] === 'number' ? rec[m.field] : 0;
      rec[m.field] = m.op === 'add' ? cur + m.value * r : cur * (1 + m.value * r);
    }
    if (up.behavior) s.behaviors.push(up.behavior);
  }
  s.cooldown = Math.max(0.5, s.cooldown);
  s.mpCost = Math.max(0, s.mpCost);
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
