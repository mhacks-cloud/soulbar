// Constrói combatentes a partir do estado do jogador e das definições de monstros.
import { CLASSES, MONSTERS, SKILLS } from '../data';
import { applyMods, baseStatsFor, equipmentMods, makeStats } from '../progression/stats';
import { talentMods } from '../progression/talents';
import { effectiveSkill } from '../progression/skills';
import type { GameState } from '../state/state';
import type { CombatSim, Combatant } from './engine';
import type { Stats } from '../types';

export const ROW_HOME: Record<string, number> = { front: 210, mid: 175, back: 140 };

export function heroStats(s: GameState): Stats {
  if (!s.classId) throw new Error('sem classe');
  const cls = CLASSES[s.classId];
  const base = baseStatsFor(cls, s.character.level, s.character.attributes);
  return applyMods(base, [...talentMods(s.character.talents), ...equipmentMods(s.character.equipment)]);
}

export function addHero(sim: CombatSim, s: GameState, ownerId = 'local'): Combatant {
  const cls = CLASSES[s.classId!];
  const stats = heroStats(s);
  const skills = Object.entries(s.character.skills)
    .filter(([id]) => SKILLS[id])
    .map(([id, prog]) => effectiveSkill(SKILLS[id], prog));
  return sim.add({
    side: 'hero', name: s.name, sprite: `hero_${cls.id}`, classId: cls.id, ownerId, tags: [],
    x: ROW_HOME[cls.row] - 60, homeX: ROW_HOME[cls.row], fly: 0, width: 16, row: cls.row,
    stats, hp: stats.maxHp, mp: stats.maxMp, basic: cls.basicAttack, skills,
    priorities: s.character.priorities, facing: 1, isBoss: false, isElite: false, xp: 0, gold: 0,
  });
}

export function addMonster(sim: CombatSim, id: string, x: number, difficulty: number, opts: { boss?: boolean; elite?: boolean } = {}): Combatant {
  const m = MONSTERS[id];
  if (!m) throw new Error(`monstro desconhecido: ${id}`);
  const st = makeStats({ accuracy: 0.9, critDmg: 1.5, ...m.stats });
  const mult = opts.boss ? 1 : opts.elite ? 2.5 : 1;
  st.maxHp *= difficulty * mult;
  st.atk *= Math.pow(difficulty, 0.85) * (opts.elite ? 1.3 : 1);
  st.matk = st.atk;
  st.def *= Math.pow(difficulty, 0.7);
  return sim.add({
    side: 'enemy', name: m.name, sprite: `mon_${m.sprite}`, monsterId: id, tags: m.tags,
    x, homeX: x, fly: m.flying ?? 0, width: m.width, row: 'front',
    stats: st, hp: st.maxHp, mp: 0, basic: m.attack, skills: [], priorities: [], facing: -1,
    isBoss: !!opts.boss || m.tags.includes('boss'), isElite: !!opts.elite,
    xp: Math.round(m.xp * difficulty * (opts.elite ? 3 : 1)), gold: Math.round(m.gold * difficulty * (opts.elite ? 3 : 1)),
  });
}
