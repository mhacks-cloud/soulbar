// Constrói combatentes a partir do estado do jogador e das definições de monstros.
import { CLASSES, MONSTERS, SKILLS } from '../data';
import { applyMods, bounded, makeStats } from '../progression/stats';
import { effectiveSkill } from '../progression/skills';
import { heroBuild, type HeroBuild } from '../progression/build';
import type { Bonuses } from '../progression/bonuses';
import type { SkillProgress } from '../progression/skills';
import { equippedAttack, equippedSkillMods, equippedWeapon } from '../equipment';
import type { GameState } from '../state/state';
import type { CombatSim, Combatant } from './engine';
import type { EffectiveSkill, Row, Stats } from '../types';

export const ROW_HOME: Record<Row, number> = { front: 210, mid: 175, back: 140 };

export function heroStats(s: GameState): Stats {
  return heroBuild(s).stats;
}

export function heroWeapon(s: GameState): string {
  return s.classId ? equippedWeapon(s.classId, s.character.equipment) : '';
}

/** Bônus gerais aplicados a todas as habilidades (custo, área, alvos, alcance). */
function applyGeneralBonuses(sk: EffectiveSkill, bonus: Bonuses): EffectiveSkill {
  sk.mpCost = Math.max(0, sk.mpCost * (1 - bonus.manaCost));
  if (sk.aoe) sk.aoe = Math.min(570, sk.aoe * (1 + bonus.aoeRadius));
  if (sk.maxTargets && sk.target === 'enemies') sk.maxTargets = Math.min(12, sk.maxTargets + bonus.extraTargets);
  if (sk.target === 'enemy' || sk.target === 'enemies') sk.range = Math.min(570, sk.range + bonus.rangeBonus);
  return sk;
}

/** A habilidade como o combate vai usá-la (para os menus). `prog` permite simular um aprimoramento. */
export function heroSkillView(s: GameState, id: string, prog?: SkillProgress, build: HeroBuild = heroBuild(s)): EffectiveSkill {
  const p = prog ?? s.character.skills[id];
  return applyGeneralBonuses(effectiveSkill(SKILLS[id], p, equippedSkillMods(s.character.equipment, id), build.skillMods), build.bonus);
}

function heroLoadout(s: GameState) {
  const cls = CLASSES[s.classId!];
  const { equipment, activeSkills, skills, priorities, combatSettings } = s.character;
  const build = heroBuild(s);
  const { bonus, weapon } = build;
  const usable = Object.keys(skills).filter((id) => {
    const sk = SKILLS[id];
    return sk?.classId === cls.id && sk.unlockLevel <= s.character.level
      && (!activeSkills || activeSkills.includes(id)) && (!sk.weapons?.length || sk.weapons.includes(weapon));
  }).map((id) => applyGeneralBonuses(effectiveSkill(SKILLS[id], skills[id], equippedSkillMods(equipment, id), build.skillMods), bonus));
  const attack = equippedAttack(cls.id, equipment);
  const basic = { ...attack, range: Math.min(570, attack.range + bonus.rangeBonus), ...(attack.aoe ? { aoe: attack.aoe * (1 + bonus.aoeRadius) } : {}) };
  return { stats: build.stats, bonus, skills: usable, basic, priorities, combatSettings };
}

/** Mantém recursos em valores absolutos, alvo, efeitos e recargas ao trocar o equipamento. */
export function refreshHeroLoadout(hero: Combatant, s: GameState) {
  Object.assign(hero, heroLoadout(s));
  hero.hp = hero.state === 'dead' ? 0 : bounded(hero.hp, 0, hero.stats.maxHp);
  hero.mp = bounded(hero.mp, 0, hero.stats.maxMp);
}

export function addHero(sim: CombatSim, s: GameState, ownerId = 'local'): Combatant {
  const cls = CLASSES[s.classId!];
  const loadout = heroLoadout(s);
  return sim.add({
    side: 'hero', name: s.name, sprite: `hero_${cls.id}`, classId: cls.id, ownerId, tags: [],
    x: ROW_HOME[cls.row] - 60, homeX: ROW_HOME[cls.row], fly: 0, width: 16, row: cls.row,
    ...loadout, hp: loadout.stats.maxHp, mp: loadout.stats.maxMp,
    facing: 1, isBoss: false, isElite: false, xp: 0, gold: 0,
  });
}

export function addMonster(sim: CombatSim, id: string, x: number, difficulty: number, opts: { boss?: boolean; elite?: boolean } = {}): Combatant {
  const m = MONSTERS[id];
  if (!m) throw new Error(`monstro desconhecido: ${id}`);
  const boss = !!opts.boss || m.tags.includes('boss');
  const isElite = !boss && !!opts.elite;
  const elite = isElite && m.elites?.length ? sim.rng.pick(m.elites) : undefined;
  const scale = bounded(difficulty, 0.1, 100, 1);
  const st = makeStats({
    accuracy: 0.9, critDmg: 1.5, ...m.stats,
    maxHp: (m.stats.maxHp ?? 1) * scale * (isElite ? 2.2 : 1),
    atk: (m.stats.atk ?? 0) * Math.pow(scale, 0.85) * (isElite ? 1.25 : 1),
    matk: (m.stats.matk ?? m.stats.atk ?? 0) * Math.pow(scale, 0.85) * (isElite ? 1.25 : 1),
    def: (m.stats.def ?? 0) * Math.pow(scale, 0.7),
    res: (m.stats.res ?? 0) * Math.pow(scale, 0.7),
  });
  const stats = applyMods(st, elite?.stats ?? []);
  const skills = (boss ? m.skills ?? [] : elite?.skills ?? []).map((sk) => effectiveSkill(sk));
  const cds = Object.fromEntries(skills.map((sk, i) => [sk.id, 2 + i * 2]));
  const rewards = isElite ? 3 : 1;
  return sim.add({
    side: 'enemy', name: m.name, sprite: `mon_${m.sprite}`, monsterId: id, tags: m.tags,
    x, homeX: x, fly: m.flying ?? 0, width: m.width, row: 'front',
    stats, hp: stats.maxHp, mp: stats.maxMp, basic: m.attack, skills, cds, priorities: [], facing: -1,
    isBoss: boss, isElite, eliteName: elite?.name,
    xp: Math.round(m.xp * scale * rewards), gold: Math.round(m.gold * scale * rewards),
  });
}
