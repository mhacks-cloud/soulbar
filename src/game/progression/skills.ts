// Árvore de habilidades da classe + árvore individual de aprimoramentos.
import { SKILLS } from '../data';
import type { ActionSkillDef, EffectiveSkill, SkillDef, SkillEffect, SkillFieldMod } from '../types';
import { masteryLevel } from './leveling';
import { bounded } from './stats';

export interface SkillProgress {
  rank: number;
  upgrades: Record<string, number>;
  masteryXp: number;
}

/** Efeito de cada nível de maestria da habilidade (até 50). */
export const SKILL_MASTERY = { cooldown: 0.005, mpCost: 0.005, power: 0.005, max: 50 } as const;

export function skillMasteryLevel(prog?: SkillProgress): number {
  return Math.min(SKILL_MASTERY.max, masteryLevel(prog?.masteryXp ?? 0).level);
}

const TREE_FIELDS = new Set(['power', 'cooldown', 'mpCost', 'range', 'aoe', 'duration', 'maxTargets', 'dot', 'reflect', 'effectPower', 'effectDuration',
  'execute', 'lifesteal', 'critBonus', 'bossBonus', 'extraHit', 'chain', 'shieldSelf', 'healSelf']);

export function effectiveSkill(
  def: ActionSkillDef | SkillDef,
  prog?: SkillProgress,
  gear: readonly { field: string; op: 'add' | 'mul'; value: number }[] = [],
  tree: readonly SkillFieldMod[] = [],
): EffectiveSkill {
  const s: EffectiveSkill = {
    ...def, dot: 0, secondary: 0, reflect: 0, vsUndead: 0, execute: 0, lifesteal: 0, manaRefund: 0, chain: 0, shieldSelf: 0, healSelf: 0,
    healShield: 0, bossBonus: 0, critBonus: 0, extraHit: 0, cdOnKill: 0, effectDuration: 0, effectPower: 0,
    behaviors: [], rank: Math.floor(bounded(prog?.rank ?? 1, 1, 20)), mastery: skillMasteryLevel(prog),
  };
  // nível da habilidade: +8% de potência por rank acima do 1
  s.power *= 1 + 0.08 * Math.max(0, s.rank - 1);
  const rec = s as unknown as Record<string, number>;
  const apply = (field: string, op: 'add' | 'mul', value: number) => {
    if (!Number.isFinite(value)) return;
    const cur = typeof rec[field] === 'number' ? rec[field] : 0;
    rec[field] = op === 'add' ? cur + value : cur * (1 + value);
  };
  const upgrades = 'upgrades' in def ? def.upgrades : [];
  const extra: SkillEffect[] = [];
  for (const up of upgrades) {
    const r = Math.floor(bounded(prog?.upgrades[up.id] ?? 0, 0, up.maxRank));
    if (r <= 0) continue;
    for (const m of up.mods) apply(m.field, m.op, m.value * r);
    if (up.behavior && !s.behaviors.includes(up.behavior)) s.behaviors.push(up.behavior);
    if (up.addEffects) extra.push(...up.addEffects);
  }
  for (const m of tree) {
    if (m.skill !== def.id || !TREE_FIELDS.has(m.field)) continue;
    apply(m.field, m.op, m.value);
    if (m.behavior && !s.behaviors.includes(m.behavior)) s.behaviors.push(m.behavior);
  }
  for (const mod of gear) {
    if (!['power', 'cooldown', 'mpCost', 'range'].includes(mod.field) || !Number.isFinite(mod.value)) continue;
    rec[mod.field] = mod.op === 'add' ? rec[mod.field] + mod.value : rec[mod.field] * (1 + mod.value);
  }
  if (extra.length) s.effects = [...(def.effects ?? []), ...extra];
  // maestria: recarga e custo menores, potência maior
  s.cooldown *= 1 - SKILL_MASTERY.cooldown * s.mastery;
  s.mpCost *= 1 - SKILL_MASTERY.mpCost * s.mastery;
  s.power *= 1 + SKILL_MASTERY.power * s.mastery;
  s.cooldown = bounded(s.cooldown, 0.5, 300, def.cooldown);
  s.mpCost = bounded(s.mpCost, 0, 500, def.mpCost);
  s.power = bounded(s.power, 0, 10, def.power);
  s.range = bounded(s.range, 0, 570, def.range);
  if (s.aoe !== undefined) s.aoe = bounded(s.aoe, 0, 570);
  if (s.duration !== undefined) s.duration = bounded(s.duration, 0.1, 60);
  if (s.maxTargets !== undefined) s.maxTargets = Math.floor(bounded(s.maxTargets, 1, 12));
  // limites dos campos novos: nada de roubo de vida infinito, recarga negativa ou saltos sem fim
  s.execute = bounded(s.execute, 0, 1);
  s.lifesteal = bounded(s.lifesteal, 0, 0.25);
  s.manaRefund = bounded(s.manaRefund, 0, 1);
  s.chain = Math.floor(bounded(s.chain, 0, 4));
  s.shieldSelf = bounded(s.shieldSelf, 0, 3);
  s.healSelf = bounded(s.healSelf, 0, 0.25);
  s.healShield = bounded(s.healShield, 0, 0.5);
  s.bossBonus = bounded(s.bossBonus, 0, 1);
  s.critBonus = bounded(s.critBonus, 0, 0.5);
  s.extraHit = bounded(s.extraHit, 0, 1);
  s.cdOnKill = bounded(s.cdOnKill, 0, 5);
  s.effectDuration = bounded(s.effectDuration, 0, 1.5);
  s.effectPower = bounded(s.effectPower, 0, 1);
  s.secondary = Math.floor(bounded(s.secondary, 0, 4));
  s.reflect = bounded(s.reflect, 0, 1);
  return s;
}

export interface UpgradeCheck { ok: boolean; reason?: string }

export function canUpgrade(def: SkillDef, prog: SkillProgress, upgradeId: string, points: number): UpgradeCheck {
  const up = def.upgrades.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'Aprimoramento inexistente' };
  if ((prog.upgrades[upgradeId] ?? 0) >= up.maxRank) return { ok: false, reason: 'Nível máximo' };
  for (const req of up.requires ?? []) if ((prog.upgrades[req] ?? 0) < 1) return { ok: false, reason: `Requer ${def.upgrades.find((u) => u.id === req)?.name ?? 'o degrau anterior'}` };
  if (up.mastery && skillMasteryLevel(prog) < up.mastery) return { ok: false, reason: `Requer maestria ${up.mastery} desta habilidade` };
  for (const other of up.exclusive ?? []) {
    if ((prog.upgrades[other] ?? 0) > 0) return { ok: false, reason: `Ápice bloqueado por ${def.upgrades.find((u) => u.id === other)?.name ?? other}` };
  }
  if (points < 1) return { ok: false, reason: 'Pontos de habilidade insuficientes' };
  return { ok: true };
}

/** Só remove o último nível de um degrau que não sustenta o seguinte. */
export function canDowngrade(def: SkillDef, prog: SkillProgress, upgradeId: string): UpgradeCheck {
  const r = prog.upgrades[upgradeId] ?? 0;
  if (r <= 0) return { ok: false, reason: 'Nada investido' };
  if (r === 1 && def.upgrades.some((u) => u.requires?.includes(upgradeId) && (prog.upgrades[u.id] ?? 0) > 0)) {
    return { ok: false, reason: 'Remova antes o degrau seguinte' };
  }
  return { ok: true };
}

/** Descarta aprimoramentos inexistentes, acima do máximo, sem o anterior ou ápices em conflito. */
export function sanitizeUpgrades(def: SkillDef | undefined, upgrades: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!def || !upgrades) return out;
  for (const up of def.upgrades) {
    const r = upgrades[up.id];
    if (typeof r !== 'number' || !Number.isFinite(r) || r < 1) continue;
    if (up.requires?.some((req) => !out[req])) continue;
    if (up.exclusive?.some((other) => out[other])) continue;
    out[up.id] = Math.min(up.maxRank, Math.floor(r));
  }
  return out;
}

export function classSkills(classId: string): SkillDef[] {
  return Object.values(SKILLS).filter((s) => s.classId === classId);
}
